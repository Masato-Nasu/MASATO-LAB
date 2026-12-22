"""SANA VISIONの認識モデルと語彙の埋め込みを作り直す。

  pip install torch open_clip_torch onnx onnxruntime
  python scripts/sana-vision/build.py TinyCLIP-auto-ViT-45M-32-Text-18M-LAIONYFCC400M.pt [出力先]

重み: https://github.com/wkcn/TinyCLIP-model-zoo/releases/tag/checkpoints (MIT)
"""
import hashlib, json, subprocess, sys, tempfile
from pathlib import Path
import numpy as np, torch, open_clip
from onnxruntime.quantization import QuantType, quantize_dynamic
from clipgen import Text, Vision, load_sd
HERE = Path(__file__).parent
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else HERE.parents[1] / 'apps/sana-vision'
TEMPLATES = ['a photo of a {}.', 'a close-up photo of a {}.', 'a photo of the {}, a type of object.', '{}']
NOTHING = ['a blurry photo', 'an out of focus image', 'a blank image', 'a plain solid color background', 'a dark black image',
           'a photo taken in darkness', 'random noise', 'static noise texture', 'a blank wall with nothing on it',
           'an empty scene with nothing in it', 'abstract blurred colors', 'a gradient']
(OUT / 'model').mkdir(parents=True, exist_ok=True)
rows = json.loads(subprocess.check_output(['node', str(HERE / 'words.cjs')]))
state = load_sd(sys.argv[1])
vision, text, tokenize = Vision(state, False).eval(), Text(state, False).eval(), open_clip.get_tokenizer('ViT-B-32')
owner = [i for i, row in enumerate(rows) for _ in row['prompts']]
prompts = [t.format(p) for row in rows for p in row['prompts'] for t in TEMPLATES]
with torch.inference_mode():
    words = torch.cat([text(tokenize(prompts[i:i + 256])) for i in range(0, len(prompts), 256)]).view(len(owner), len(TEMPLATES), -1).mean(1)
    words = torch.cat([words / words.norm(dim=-1, keepdim=True), text(tokenize(NOTHING))]).numpy()
scale = np.abs(words).max(1) / 127
(OUT / 'model/words.bin').write_bytes(scale.astype('<f4').tobytes() + np.round(words / scale[:, None]).astype(np.int8).tobytes())
(OUT / 'model/words.json').write_text(json.dumps(dict(dim=512, owner=owner + [-1] * len(NOTHING), words=[row['word'] for row in rows]), ensure_ascii=False, separators=(',', ':')))
with tempfile.TemporaryDirectory() as tmp:
    torch.onnx.export(vision, (torch.zeros(1, 3, 224, 224),), f'{tmp}/a.onnx', input_names=['x'], output_names=['y'], opset_version=17, dynamo=False)
    quantize_dynamic(f'{tmp}/a.onnx', f'{tmp}/b.onnx', per_channel=True, weight_type=QuantType.QInt8, op_types_to_quantize=['MatMul', 'Gemm'], extra_options=dict(MatMulConstBOnly=True))
    model = Path(f'{tmp}/b.onnx').read_bytes()
def entry(path, data): return dict(path=path, bytes=len(data), sha256=hashlib.sha256(data).hexdigest())
part, files = -(-len(model) // 3), []  # Cloudflare Pagesの1ファイル上限(25MiB)に収める
for i in range(3):
    data = model[i * part:(i + 1) * part]
    (OUT / f'model/vision-{i}.bin').write_bytes(data)
    files.append(entry(f'model/vision-{i}.bin', data))
wasm = HERE.parents[1] / 'apps/sana-vision/ort/ort-wasm-simd-threaded.wasm'
(OUT / 'model/manifest.json').write_text(json.dumps(dict(version='tinyclip-45m-int8-1', vision=files, runtime=entry('ort/' + wasm.name, wasm.read_bytes())), indent=1))
print(len(rows), 'words /', sum(1 for row in rows if row['word']['sana']), 'in the SANA dictionary /', len(model), 'bytes')
