# DUB RACER — V4
Original arcade racing game for MASATO LAB. Three.js r160 (MIT), no backend or API key.

- Coastal Massive: closed, elevated coastal circuit with city, mountain, bridge and tunnel sections.
- Three laps, five rivals with competitive speed and separate cornering targets.
- Drift requires a deliberate throttle lift/reapply at speed while turning. Holding acceleration never initiates a drift; unwinding or countersteering returns grip progressively, with no arbitrary timeout. Yaw-aware vehicle bounds and substepped collision resolution prevent overlap between player and rivals, including rival-rival contacts and the lap seam.
- After crossing the finish, the vehicle coasts for 3.6 seconds and a result panel displays position, total time and fastest lap. Restart and return to menu are available.
- Landscape tilt steering, with opposite canvas rotation for a level environmental horizon and fixed HUD/pedals; touch and keyboard also supported. Native orientation lock depends on browser support.
- Original instrumental dub-jungle soundtrack from V2, now crossfaded at loop boundaries and faded when finishing. Synthesized engine sound.
- Original generated photographic texture atlas, directional signs, bridge and tunnel. All assets are local.

## MAZZ MIDSHIP
Designer-supplied car2.STL (505,538 triangles), not redistributed. Player geometry is decimated to 51,332 triangles (24,403 vertices); opponents use the previous 21,998-triangle mesh. The STL contains no colors. Materials use coordinate-based masks following the portfolio CG reference, including one continuous red rear band, amber ends, dark glass, white roof and brake response. These masks approximate the reference rather than reproduce its exact surface boundaries.

## Checks
Run `node apps/dub-racer/race-physics-test.mjs` from the repository root for drift gesture, collision separation, rival pace and finish motion. Browser tests use simulated inputs and WebGL. Physical phone testing remains necessary for sensor direction, frame rate and comfort.
