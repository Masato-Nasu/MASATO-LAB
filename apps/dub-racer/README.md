# DUB RACER
Original browser-based arcade racer for MASATO LAB.

- Course: Coastal Massive, closed Catmull–Rom spline with elevated roads, hills and coastal scenery.
- 3 laps, 5 computer-controlled opponents, maximum 302 km/h; road-relative arcade physics, automatic powerslide while steering sharply at speed, with throttle-release/reapply and brake initiation also supported. Visible yaw and tire smoke.
- Tilt mode: landscape fullscreen/orientation lock on compatible phones, with a rotated landscape layout fallback if the browser refuses native locking. Projected screen-plane gravity, neutral-angle calibration, low-pass smoothing and opposite canvas rotation. The rendered square covers the rotating display; HUD and pedals remain fixed to the handset. Touch arrows and keyboard are always available.
- Audio: original 45.7-second dub-jungle soundtrack (target 168 BPM), composed with Sound, distributed as MP3, decoded and played in a continuous Web Audio loop. Music can be muted; engine audio remains synthesized.
- Three.js r160, vendored with its MIT notice. No API key, CDN, or backend required. The sky, asphalt, terrain, foliage and facade textures are original procedural game assets. HTTPS needed for device sensors where browsers require secure context.

## MAZZ MIDSHIP
Source supplied by the designer: car2.STL (505,538 triangles). Blender removed duplicate facets and merged coincident vertices, then decimated to 21,998 triangles / 9,736 vertices. The game mesh has 190,412 bytes. The original STL is not included in this repository. Mesh preserves existing shape to the extent supported by decimation; materials are assigned from connected component dimensions because the STL has no colour data. Rear lamps follow the original CAD rear contour with red running lamps and brighter braking state. No external vehicle models.

## Tests
Serve this directory over HTTP for PC or HTTPS for real-device sensors. The browser regression checked WebGL loading, start, PC acceleration/braking, pause/resume, and simulated +25-degree device tilt producing approximately -25-degree CSS rotation. Landscape fallback and powerslide are also tested in mobile and desktop browser emulation. Physical-phone sensor direction, frame rate and comfort require device testing.
