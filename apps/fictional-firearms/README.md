# FICTIONAL FIREARMS
自分で設計した架空の拳銃3丁（百十四年式 / HYPENYX / G2026）を、拾い、引き、撃つ。サーバーもAPIキーも使わない。端末に残すのは照準の向きの設定だけ。

**[PLAY](https://masato-lab.com/apps/fictional-firearms/)**

## 作り
- `main.js` の先頭 `GUNS` に銃ごとの値がある（装弾数 `mag`、照準 `rear` `front`、目の距離 `eye`、傾き `tilt` など）。口径の性格は `CAL`。撃った時のスライドの往復と反動もここで決まる。
- `mesh-*.js` は表示用に書き出した形。3丁とも、+z が銃口、+y が上、薬室の入口が z=-37、銃身の中心が y=9.5 に揃えてある。
- `s` で始まる部品名はスライドと一緒に下がる。`barrel` `bcomp` は銃身と一緒に動く。`mag` は弾倉。
- HYPENYX の `hammer` は、下がるスライドに押されて起き、撃つと落ちる。回転軸は `GUNS` の `ham`、止まる角度は `COCK`。
- 点数は `RING`。的に描いた輪で 10・8・6・4、外れは 0。弾の縁が線に触れていれば内側の点。
- 薬室の弾は `carry` でスライドと一緒に下がり、`OUT` まで引くと飛び出して地面に残る。
- 撃ち切ると `finish` が合計と平均を出し、もう一度押すまで止まる。
- 薬室、弾、弾倉の胴、スプリングガイドの軸は、見える所だけを作った表示用の形。
- 発砲、的、薬莢の音は計算で作っている。引く音、閉まる音は録音。

## 素材
- `rack.wav`: BigSoundBank "Pistol, cocking #2"（CC0）を音量だけ変更
- `helvetica-like.woff2`: TeX Gyre Heros Bold から必要な字だけ抜き出したもの（`FONT-LICENSE.txt`）
- `three.min.js`: three.js r160（MIT、`THREE-LICENSE.txt`）

更新するときは、`index.html` の `?v=` と `sw.js` の `version` を同じ番号に上げる。
