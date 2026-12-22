# SANA VISION

物を撮影すると、その名前をサナ語・日本語・英語で表示するPWAです。APIキー不要。認識はブラウザ内で完結し、写真は端末の外へ出ません。

## 構成

| ファイル | 役割 |
| --- | --- |
| `app.js` | 画面・カメラ・写真の選択 |
| `image.js` | 正方形の切り出しと、モデル入力への変換 |
| `worker.js` | モデルの取得・照合・保存と推論 |
| `core.js` | 確定・候補・認識不能の判定(基準値は `RULE`) |
| `glyphs.js` | 6SEG alphabet-v3 の表示 |
| `model/words.json`, `words.bin` | 768語の3言語名称と、事前計算した語彙の埋め込み |
| `model/vision-*.bin` | TinyCLIP ViT-45M/32 の画像側(INT8)。Cloudflare Pagesの1ファイル25MiB制限に合わせて3分割 |

## 語彙

`model/words.json` のサナ語は SANA LANGUAGE の辞書と `translate()` から取り出したものです。`sana` が `null` の語は辞書に未収録です。`node --test tests/sana-vision.test.mjs` が、SANA LANGUAGE本体の現在の辞書・字形と一致しているかを照合します。

語彙の追加には、英語の認識語から埋め込みを再計算する必要があります(手順は `scripts/sana-vision/build.py`)。

## リアルタイム認識への拡張

`worker.js` は `{type:'look', id, inputs}` を受けて結果を返します。映像のコマを順に送り、結果が返ってから次を送れば連続認識になります。

## ライセンス

TinyCLIP(MIT, Microsoft)、ONNX Runtime Web(MIT, Microsoft)。全文は `about.html` にあります。
