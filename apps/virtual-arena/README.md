# VIRTUAL ARENA
携帯を傾けて操縦する、3Dのロボット対戦ゲーム。サーバーもAPIキーも使わず、設定だけを端末に保存する。

**[PLAY](https://masato-lab.com/apps/virtual-arena/)**

- 傾ける: 移動。鋭く傾けて保つとダッシュ。敵を通り越すと、向き直って後ろ向きに滑る。ハンドルのように回すと旋回。
- 左を押して離す: 突進してナイフ。左を上へ: 輪。右を押し続ける: 連射。右を上へ: 跳ぶ。両方同時に上へ: 大技。
- PC: WASD 移動 / QE 旋回 / Shift ダッシュ / Space 跳躍・急降下 / J ナイフ / K 連射 / L 輪 / U 大技。
- 機体: AILES、クロウ、グラウンドバスティオン、ルミナ。機体デザインは MASATO LAB / ADMIRAL INDUSTRIES の設定図による。
- 敵の強さは10段階。勝つと1つ上がり、同じ強さで続けて2回負けると1つ下がる。

`game.js` 本体 / `units.js` 機体モデル / `three.min.js` Three.js r128 (MIT, 変更なし)
