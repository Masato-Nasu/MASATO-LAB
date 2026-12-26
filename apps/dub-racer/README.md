# DUB RACER — V9
Original arcade racing game for MASATO LAB. Three.js r160 (MIT), no backend or API key.

- Three selectable closed courses: Coastal Massive, Tokyo Express (elevated urban highway), Jungle Pressure (dense forest, ravines and waterfalls). Hong Kong and Bristol are removed from the selector and old links fall back to Coastal Massive. The course picker reloads the selected course only.
- Three-second red-light countdown, then green GO and a short signal tone. All cars are held on the grid and the clock only begins at GO.
- Progressive steering with a 1.25° tilt dead zone, speed-aware slew limits, bounded yaw acceleration and straight-road heading damping. Default tilt range 20°; adjustable 12–40°. Stronger low-angle response, quicker steering/yaw filtering, shallow visual steering cue, faster camera follow and mobile adaptive resolution. Calculated curvature is cached and rival transforms only update once per rendered frame., independent orientation/motion calibration, 4-second freshness, active source fallback and a visible tilt reading. Touch arrows remain available. Fast pedal edges are captured even between simulation frames; drift starts immediately after a valid lift/reapply, while actual turning torque ramps smoothly.
- Heading-based arcade handling: steering controls the heading instead of continuously following the spline; high speeds exceed normal grip turning capacity. Driver-initiated drift increases the arcade turning envelope; braking and slower grip lines remain viable. Guardrail impacts cost speed and rivals slow for upcoming bends.
- Three laps, five rivals with competitive speed and separate cornering targets.
- Drift requires a deliberate throttle lift/reapply at speed while turning. Holding acceleration never initiates a drift; unwinding or countersteering returns grip progressively, with no arbitrary timeout. Yaw-aware vehicle bounds and substepped collision resolution prevent overlap between player and rivals, including rival-rival contacts and the lap seam.
- After crossing the finish, the vehicle coasts for 3.6 seconds and a result panel displays position, total time and fastest lap. Restart and return to menu are available.
- Physical landscape tilt steering, with opposite canvas rotation for a level environmental horizon and fixed HUD/pedals; touch and keyboard also supported. If native lock fails, the player must physically rotate the phone. Portrait menus stay upright and racing pauses if the device enters portrait.
- Three active original instrumental dub-jungle soundtracks, one for each course. Crossfade at loop boundaries and finish fade; synthesized engine sound.
- Original generated photographic texture atlases, themed directional signs, architecture and landmark-inspired geometry. All assets are local.

## MAZZ MIDSHIP
Designer-supplied car2.STL (505,538 triangles), not redistributed. Player geometry is decimated to 51,332 triangles (24,403 vertices); opponents use the previous 21,998-triangle mesh. The STL contains no colors. Materials use coordinate-based masks following the portfolio CG reference, including one continuous red rear band, amber ends, dark glass, white roof and brake response. These masks approximate the reference rather than reproduce its exact surface boundaries.

## Checks
Run `node apps/dub-racer/race-physics-test.mjs` from the repository root for drift gesture, collision separation, rival pace and finish motion. Run `node apps/dub-racer/race-lap-test.mjs` to compare a simulated grip-only lap against a drift-capable controller on each actual track. Browser tests use simulated inputs and WebGL. Physical phone testing remains necessary for sensor direction, frame rate and comfort.
