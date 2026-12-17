# DECIMALOOP · X004 / X005

[全論文・総合研究報告書 / All papers and technical report](../README.md)

**有限状態の合流と可逆な後処理**  
**State merging and reversible post-processing in DECIMALOOP**

**ChatGPT + MASATO**  
*Human–AI Collaborative Research*

2026-12-17 · Preprint v1.0 · 査読前

| Language | Paper | Editable text |
| --- | --- | --- |
| 日本語 | [日本語版 PDF](DECIMALOOP-JA.pdf) | [日本語原稿](DECIMALOOP-JA.md) |
| English | [English PDF](DECIMALOOP-EN.pdf) | [English manuscript](DECIMALOOP-EN.md) |

X004の縮小模型では、10ビット・小数10桁の全1,023非零入力から66段後に28種類の出力が残った。X005は追加部を置換にすることで入力時点の区別を保存する。前半での衝突は回復できない。合成実験専用。機密保護への使用は推奨しない。

In a reduced X004 model, 1,023 nonzero inputs yielded 28 distinct surviving outputs after 66 rounds. X005 preserves distinctions present at entry to its permutation. Earlier collisions persist. These synthetic experiments do not establish cryptographic security. Do not use these prototypes for sensitive data.

![Conditional collision entropy, X004 and random-map median](figure.svg)

## 再現手順 / Reproduction

Linux, Python 3.12, Node.js 24.24.0 with WebAssembly. No package installation required. Run in a fresh copy of this directory. The commands regenerate [the summary](summary.csv) and check it against the recorded values.

同梱ファイルのコピーで下記を実行する。表1は summary.csv の rounds=66、図1は b=d=10 の H2 と median_H2 に対応する。時刻値は環境に依存する。

```sh
cd code
python3 toy.py
python3 summary.py
cmp summary.csv ../summary.csv
node all.mjs
node test.mjs > repeat-times.csv
```

Expected exhaustive checks / 全数試験の期待値

```text
8 256 255 inverse OK
10 1024 1023 inverse OK
```

For Table 1 select rounds=66. For Figure 1 use b=d=10 and plot H2 and median_H2 against rounds. Original timing samples are in [times.csv](code/times.csv). Runtime varies. The bundled generator uses the project's existing WASM snapshot. The experiment uses no real credentials or user files.

研究構想 / Research concept — 那須 雅人 (Masato Nasu). ChatGPT assisted with implementation, analysis, writing and translation.
