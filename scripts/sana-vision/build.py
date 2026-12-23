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
KIND = ['a photo of a {}, a type of {}.', 'a close-up photo of a {}, a type of {}.']  # 拡張語彙は種類を添えて意味を絞る
NOTHING = ['a blurry photo', 'an out of focus image', 'a blank image', 'a plain solid color background', 'a dark black image',
           'a photo taken in darkness', 'random noise', 'static noise texture', 'a blank wall with nothing on it',
           'an empty scene with nothing in it', 'abstract blurred colors', 'a gradient']
(OUT / 'model').mkdir(parents=True, exist_ok=True)
made = json.loads(subprocess.check_output(['node', str(HERE / 'words.cjs')]))
rows, core = made['rows'], made['core']
state = load_sd(sys.argv[1])
vision, text, tokenize = Vision(state, False).eval(), Text(state, False).eval(), open_clip.get_tokenizer('ViT-B-32')
owner = [i for i, row in enumerate(rows) for _ in row['prompts']]
def encode(prompts):  # 文は短いので、77枠すべてではなく必要な長さだけ計算する(結果は同じ)
    tokens = tokenize(prompts); length = tokens.argmax(-1) + 1; out = torch.zeros(len(prompts), 512); order = length.argsort()
    for i in range(0, len(prompts), 256):
        j = order[i:i + 256]; m = int(length[j].max()); x = text.e(tokens[j, :m]) + text.pos[:m]
        for block in text.b: x = block(x, text.m[:m, :m])
        x = text.ln(x)[torch.arange(len(j)), length[j] - 1] @ text.p
        out[j] = x / x.norm(dim=-1, keepdim=True)
    return out
def mean(prompts, each):
    x = encode(prompts).view(-1, each, 512).mean(1); return x / x.norm(dim=-1, keepdim=True)
with torch.inference_mode():
    words = torch.cat([
        mean([t.format(p) for row in rows[:core] for p in row['prompts'] for t in TEMPLATES], len(TEMPLATES)),
        mean([t.format(row['prompts'][0], row['kind']) for row in rows[core:] for t in KIND], len(KIND)),
        encode(NOTHING)]).numpy()
scale = np.abs(words).max(1) / 127
(OUT / 'model/words.bin').write_bytes(scale.astype('<f4').tobytes() + np.round(words / scale[:, None]).astype(np.int8).tobytes())
(OUT / 'model/words.json').write_text(json.dumps(dict(dim=512, core=core, owner=owner + [-1] * len(NOTHING), words=[row['word'] for row in rows]), ensure_ascii=False, separators=(',', ':')))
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
print(len(rows), 'words /', sum(1 for row in rows if not row['word'].get('made')), 'in the SANA dictionary /', len(model), 'bytes')
