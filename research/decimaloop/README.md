# DECIMALOOP · Research series

**ChatGPT + MASATO**  
*Human–AI Collaborative Research* · 2026-12-17 · v1.0

## 論文と総合研究報告書 / Papers and technical report

| 文書 / Document | 日本語 PDF | English PDF |
|---|---|---|
| I · 基本漸化式と十進奇偶列 / Recurrence and digit parity | [第1論文](series/Paper-I-JA.pdf) | [Paper I](series/Paper-I-EN.pdf) |
| II · 有限精度とWASM / Arithmetic and performance | [第2論文](series/Paper-II-JA.pdf) | [Paper II](series/Paper-II-EN.pdf) |
| III · 状態の合流と可逆性 / State merging and reversibility | [第3論文](v1/DECIMALOOP-JA.pdf) | [Paper III](v1/DECIMALOOP-EN.pdf) |
| S01–S94 · X001–X005 | [総合研究報告書](series/Technical-Report-JA.pdf) | [Technical report](series/Technical-Report-EN.pdf) |

[研究一覧・105項目 / Research index (Japanese)](series/index.csv) · [Editable manuscripts](series/README.md) · [Paper III and experiments](v1)

**研究用・査読前。** 合成データのみを用いた数値実験。実用暗号の安全性や新規性は未証明です。機密データには使わないでください。

**Preprints for research only.** Synthetic numerical experiments. Neither security nor novelty has been established. Do not use these prototypes for confidential data.

## 再現 / Replication

Linux x86-64, Node.js 24.24.0 and Python 3.12. Run from this directory. No package installation required.

```sh
python3 series/analyze.py
node series/check.mjs > repeat.csv
python3 series/analyze.py "$PWD/repeat.csv"
```

第2論文の表1は新規測定。実行時間は環境で変わります。表2と第1論文の数値は過去資料の抜粋です。S01〜46は統合記録、S63・72・73は後続資料に基づきます。非公開の研究資料一式は含みません。

Paper II Table 1 is a new measurement. Timings vary. Paper II Table 2 and Paper I summarize archived experiments. The index uses a consolidated record for S01–46 and later references for S63, S72 and S73. The complete private archive is excluded.

| Evidence | Files under series/data |
|---|---|
| S88 · conditional predecessors and small models | conditional.log, summary.txt |
| S91–92 · group counts | groups.csv |
| S93–94 · repeatability and coefficient checks | repeat.csv, precision.csv |
| Paper II · paired runs and historical results | run.csv, check.log, benchmarks.csv |

研究構想 / Research concept — 那須 雅人 (Masato Nasu). ChatGPT assisted with implementation, analysis, writing and translation.
