# INSECT WING
虫の羽根の動きのシミュレーション。自分で設計したからくりを指で回す。サーバーもAPIキーも使わない。

**[PLAY](https://masato-lab.com/apps/insect-wing/)**

## 作り
- `main.js` の先頭にある寸法は、設計データから読んだ値(mm)。クランク半径15、連結棒30。
- 羽根のひねりは、カムがプッシュロッドを持ち上げる高さと、腕が斜面に触れる角度から毎回計算する(`solve`)。決まった動きの再生ではない。
- `wing.js` は表示用に書き出した形と、カムの輪郭 `cam`(1度ごとの半径)。元の設計データは入っていない。

## 素材
- `helvetica-like.woff2`: TeX Gyre Heros Bold から必要な字だけ抜き出したもの(`FONT-LICENSE.txt`)
- `three.min.js`: three.js r160(MIT、`THREE-LICENSE.txt`)

更新するときは、`index.html` の `?v=` と `sw.js` の `version` を同じ番号に上げる。
