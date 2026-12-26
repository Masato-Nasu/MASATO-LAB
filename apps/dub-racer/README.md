# DUB RACER
Original browser-based arcade racer for MASATO LAB.

- Course: Coastal Massive, closed Catmull–Rom spline with elevated roads, hills and coastal scenery.
- 3 laps, 5 computer-controlled opponents, maximum 302 km/h; road-relative arcade physics, release/reapply throttle while cornering for drift; brake also initiates drift at speed.
- Tilt mode: projected screen-plane gravity, neutral-angle calibration, low-pass smoothing and opposite canvas rotation. The rendered square covers the entire rotating display; HUD and pedals remain fixed to device. Touch arrows and keyboard are always available.
- Audio: original procedural 168 BPM dub/jungle breakbeat and bass, synthesized without third-party samples. Music can be muted; engine audio is synthesized.
- Three.js r160, vendored with its MIT notice. No API key, CDN, or backend required. HTTPS needed for device sensors where browsers require secure context.

## MAZZ MIDSHIP
Source supplied by the designer: car2.STL (505,538 triangles). Blender removed duplicate facets and merged coincident vertices, then decimated to 21,998 triangles / 9,736 vertices. The game mesh has 190,412 bytes. The original STL is not included in this repository. Mesh preserves existing shape to the extent supported by decimation; materials are assigned from connected component dimensions because the STL has no colour data. No external vehicle models.

## Tests
Serve this directory over HTTP for PC or HTTPS for real-device sensors. The browser regression checked WebGL loading, start, PC acceleration/braking, pause/resume, and simulated +25-degree device tilt producing approximately -25-degree CSS rotation. Physical-phone sensor direction, frame rate and comfort require device testing.
