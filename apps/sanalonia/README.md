# サナロニア
SANA百科事典の世界にある石の街を、実物大で散歩する3D作品。サーバーもAPIキーも使わない。

**[PLAY](https://masato-lab.com/apps/sanalonia/)**

## 作り
- 街は半径230mの放射状。20の環が塔「サーニュ」へ向かって約99m登る。高さの決め方は `city.js` の `RS`。
- 家は1,956棟で、うち1,798軒に「青い鳥の家」のような名前がある。名前の「どんな」と「何の」の両方が部屋に出る(`homes.js`)。
- 看板・本・宣託は `sana.json` のSANA語とSANA文字。塔の宣託は、用意した文から選ぶ。
- `ob/` は家の主役になる66種の立体。`o` が近く用、`m` が遠く・小物用。近づいた分だけ読み込む。
- `people-data.json` などの `*-data.json` は、バイナリをbase64で入れたもの。

## 素材
- three.js r160 (MIT, `THREE-LICENSE.txt`)
- 石・木・布などの写真材質、空、葉、人の肌、人体の形、魚の形は、すべてCC0の素材を加工したもの(ambientCG、Poly Haven、MakeHuman、Khronos glTF Sample Assets)
- 図版とSANA語は SANA ENCYCLOPAEDIA から

更新するときは、`index.html` の `?v=` を上げる。
