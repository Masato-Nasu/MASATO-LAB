# DUB RACER — V16
Original 90s-inspired 3D arcade racing game for MASATO LAB, starring the designer’s MAZZ MIDSHIP. Built with Three.js r160 (MIT), no backend or API key.

**[PLAY DUB RACER](https://masato-lab.pages.dev/apps/dub-racer/)** · [MASATO LAB project page](https://masato-lab.pages.dev/tools/dub-racer)

90年代のアーケードレースの疾走感を現代のブラウザで楽しむオリジナルゲーム。横画面での傾き操舵、ドリフト、3コース、オリジナルのダブ・ラガジャングルBGM。PCではキーボードでもプレイできます。

- Three selectable closed courses: Coastal Massive, Tokyo Express (elevated urban highway), Jungle Pressure (dense forest, ravines and waterfalls). Hong Kong and Bristol are removed from the selector and old links fall back to Coastal Massive. The course picker reloads the selected course only.
- Three-second red-light countdown, then green GO and a short signal tone. All cars are held on the grid and the clock only begins at GO.
- Classic road-relative handling restored from the verified V2 commit 46c2e4ac; optional `?handling=original` restores the V1 grip formula (1f50d8ba). Calibrated tilt input, original 25° default, no added steering curve, dead zone, angle gate or heading integrator. The OS-fused orientation is used first and raw acceleration only as a fallback; an adaptive low-pass removes hand tremor while following real steering. Original lateral velocity smoothing and V2 lane-centering apply. Current drift gesture and collision constraints remain, so the whole build is not a byte-for-byte rollback.
- Classic grip steering remains identical below the arcade lateral-load limit. Demand scales with speed squared and curvature; excess demand progressively reduces steering authority and pushes outward. Drift raises the threshold, so high-speed bends need drift or braking. The V1 comparison remains unmodified by this rule.
- Three laps, five rivals with competitive speed and separate cornering targets.
- Drift requires a deliberate throttle lift/reapply at speed while turning. Holding acceleration never initiates a drift; unwinding or countersteering returns grip progressively, with no arbitrary timeout. Yaw-aware vehicle bounds and substepped collision resolution prevent overlap between player and rivals, including rival-rival contacts and the lap seam.
- After crossing the finish, the vehicle coasts for 3.6 seconds and a result panel displays position, total time and fastest lap. Restart and return to menu are available.
- Physical landscape tilt steering, with opposite canvas rotation for a level environmental horizon and fixed HUD/pedals; touch and keyboard also supported. If native lock fails, the player must physically rotate the phone. On mobile the title and results are landscape-only: portrait shows a dedicated orientation prompt and fullscreen/lock button, and racing pauses when entering portrait. Native orientation lock requires a user gesture; unsupported browsers use physical rotation. Desktop menus are unaffected.
- Three active original dub-jungle soundtracks, one for each course. All three (2026-12-30) are fully synthesized 64-bar dub-jungle pieces with no samples from other recordings: COASTAL MASSIVE (174 BPM, dark chords, glass tones, distant wordless voice), TOKYO EXPRESS (176 BPM, electric piano, strings, wordless voice) and JUNGLE PRESSURE (170 BPM, melodica, congas, organ skank). Crossfade at loop boundaries and finish fade; synthesized engine sound.
- Original generated photographic texture atlases, themed directional signs, architecture and landmark-inspired geometry. All assets are local.

## Rendering (V16)
`fx.js` holds all lighting and image work: per-course sky and sun, shadows, road surface, sea, foliage, wet-road reflections for Tokyo, tyre marks, sparks and the final HDR grade. It never writes back to the race state. The photographic atlases failed to appear before V16, because a larger image was assigned to an already allocated texture; `dispose()` is now called before replacement. Resolution is lowered automatically on slow devices, and the wet reflection is dropped first.

## MAZZ MIDSHIP
Designer-supplied car2.STL (505,538 triangles), not redistributed. Player geometry is decimated to 51,332 triangles (24,403 vertices); opponents use the previous 21,998-triangle mesh. The STL contains no colors. Materials use coordinate-based masks measured on the mesh and matched to the portfolio CG (https://masato-lab.com/portfolio/mazz-midship): satin white body, roof and pillars, black glass, one light bar with amber ends confined to the back face of the front recess, one red rear band narrowed at the centre with chamfered amber ends, black duct interiors behind the side scoops and dark disc wheels. Fine facets lost in decimation are approximated.

## Checks
Run `node apps/dub-racer/race-physics-test.mjs` from the repository root for drift gesture, collision separation, rival pace and finish motion. Run `node apps/dub-racer/race-lap-test.mjs` to compare a simulated grip-only lap against a drift-capable controller on each actual track. Browser tests use simulated inputs and WebGL. Physical phone testing remains necessary for sensor direction, frame rate and comfort.
