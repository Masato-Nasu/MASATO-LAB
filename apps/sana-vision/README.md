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
| `voice.js` | サナ語の読み上げ(端末の日本語音声を使用) |
| `model/words.json`, `words.bin` | 9,243語(基本768語+拡張8,475語)の3言語名称と、事前計算した語彙の埋め込み |
| `model/vision-*.bin` | TinyCLIP ViT-45M/32 の画像側(INT8)。Cloudflare Pagesの1ファイル25MiB制限に合わせて3分割 |

## 語彙

- **基本語** `scripts/sana-vision/vocabulary.txt`: 手で選んだ768語。言い換えも含めて照合します。
- **拡張語彙** `scripts/sana-vision/extended.txt`: WordNet・日本語WordNet・JMdict から、写真に写る物だけを選んだ8,475語。基本語より `RULE.rare` だけ余計に似ていないと採りません。上位にあたる基本語も記録してあり、細かい名前で割れても合計が十分なら基本語(例: 犬)で確定します。

サナ語は、SANA LANGUAGE の辞書にある語はそのまま使います。ない語は本体の `addRootGuarded()` に読みを渡して作り、`made: 1` を付けて画面でも区別します。SANA LANGUAGE の辞書は変更しません。`node --test tests/sana-vision.test.mjs` が、辞書にある語と字形を現在の SANA LANGUAGE と照合します。

語彙を変えたら `scripts/sana-vision/build.py` で埋め込みを作り直します。

## リアルタイム認識への拡張

`worker.js` は `{type:'look', id, inputs}` を受けて結果を返します。映像のコマを順に送り、結果が返ってから次を送れば連続認識になります。

## ライセンス

TinyCLIP(MIT, Microsoft)、ONNX Runtime Web(MIT, Microsoft)。全文は `about.html` にあります。名称リスト(`extended.txt`, `model/words.json`)は WordNet、日本語WordNet、JMdict (EDRDG) から作成した CC BY-SA 4.0 のデータです。
