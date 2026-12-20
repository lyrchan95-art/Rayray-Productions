# The Wandering Hearth

A first-person exploration game in vanilla Three.js. You wake in the kitchen of a patched-iron
cottage that strides across the land on four brass strider legs, and across *time*. No combat,
no objectives: wander the rooms, watch the legs work outside the windows, and feel the floor
heave under every footfall.

- **Wick**, the house's one-eyed hearth spirit, burns in the kitchen fireplace. Its eye follows you,
  it blinks, flares when you come close, and gives a start at each heavy footstep. Press **E** at
  the hearth to offer it a log.
- **The Era Dial**, the brass astrolabe above the mantel, sends the house striding through a
  shimmering time-mist into the next age: *Standing Stones (3000 BC) → Banners (1240) →
  Sails and Mills (1650) → Steam (1888) → Lanterns (2140)*. Each age has its own sky, sun, fog,
  land palette and landmarks: stone circles, keeps with pennants, turning windmills, factories and
  viaducts, floating lanterns under an aurora.

## Run

No build step. Serve the folder over HTTP (ES modules need it) and open it:

```bash
cd wandering-hearth && python3 -m http.server 8000
```

Then visit http://localhost:8000 and click to step inside.
Controls: WASD walk, Shift hurry, Space hop, E use, M mute, F frame stats, Esc release the mouse.

Three.js r187 is vendored in `vendor/three/` and wired up with an import map, so the game runs offline.
`index.html` shows how to swap in a CDN instead.

## Architecture (build order)

| # | Module | What it does |
|---|--------|--------------|
| 1 | `modules/renderer.js` | WebGL2 renderer, sRGB output, ACES tone mapping, FogExp2, resize, **5.2 MP render-target cap** |
| 2 | `modules/player.js` | PointerLockControls, WASD + sprint, 1.7 m capsule, gravity, ground clamp, head bob, partial horizon stabilisation |
| 3 | `modules/nav.js` | Walkable space = union of AABBs (inset by capsule radius) + ramps for stairs + furniture blockers; wall sliding |
| 4 | `modules/gait.js` | `CastleRig`: sine-phased lateral-sequence walk; body heave/pitch/roll derived from which legs are unsupported, plus footfall impulses through a spring-damper; drives `castleRig.tilt`, the parent of all interior geometry |
| 5 | `modules/interior.js`, `architecture.js` | Kitchen, corridor, stairwell, bedroom from extruded wall shapes with rect/arch/round openings, metre-scaled UVs, PBR materials |
| 6 | `modules/hearth.js` | Wick: GLSL flame (fbm turbulence, three-tongue crown, a single tracking eye), flickering point light, spark sprites |
| 7 | `modules/legs.js` | Four legs with analytic two-bone IK, joints, cogs, telescoping pistons, cables, foot pads |
| 8 | `modules/exterior.js`, `eras.js`, `atmosphere.js` | Recycling low-poly terrain chunks scrolling at walking speed, sky-dome shader, mountain ring, clouds, valley mist, per-era instanced landmarks, light/fog/era blending |
| 9 | `modules/props.js` | Pendulum pots and herbs, pipes with pulsing bands, instanced jars and books, Era Dial, live wall clock, lanterns, dust motes, tea that stays level |
| 10 | `modules/audio.js` | Fully synthesised WebAudio: leg thuds, steam hiss, creaks, hearth crackle by proximity, wind bed, era chime |
| – | `modules/bake.js` | Static batching: merges every non-animated interior mesh by material (591 → ~180 draw calls) |
| – | `modules/particles.js` | One-draw-call point-sprite systems sized in world units (steam, sparks, dust, clouds) |

### Design notes

- **The world moves, not the castle.** The house stays parked over the origin and the landscape
  scrolls past at `GAIT.speed` (+Z). Float precision stays perfect, the sun's shadow frustum
  stays fixed on the house, and feet are planted in a frame where the ground is simply moving.
- **No foot slide by construction.** Speed is derived: `speed = stride / (duty × period)`. The
  same phase integrator drives both feet and scroll, so an era-jump sprint (`speedScale`) keeps them locked.
- **Tilt comes from support, not keyframes.** A corner whose leg is in swing sinks toward it, and
  each touchdown kicks the body down. A critically under-damped spring then gives the
  overshoot-and-settle that makes it feel heavy.
- **The player rides the rig.** The camera is a child of `castleRig.body`, so you get carried
  through every heave. The head counter-rotates 35 % of the tilt (`PLAYER.headStabilize`): you
  feel the deck move, but the horizon isn't sickening.
- **Pendulums use gravity in the body frame.** The rig's inverse rotation turns world-down into
  body-down, and each pot swings toward it, so the pots hang plumb while the room tilts around them.
- **Shader stability.** The light set is fixed (1 hemi, 1 directional, Wick's point light, 2 fills). Era
  changes and transitions only change colours and intensities, never visibility, so nothing recompiles mid-play.

## Textures (`/tex/`)

Drop PNGs in `tex/{exterior,mech,interior,props,vfx}/` named `<name>_albedo.png`,
`<name>_normal.png` and `<name>_roughness.png`, and list them in `tex/manifest.json`
(`{"files": ["interior/worn_plaster_albedo.png", ...]}`). Without a manifest every file is probed,
which is noisier in the console. Any missing map falls back to a procedural canvas texture
(patched riveted iron, plank grain, cracked plaster, stone blocks and so on), then to flat colour.

| Folder | Names used |
|--------|-----------|
| exterior | `patchwork_metal`, `sooted_chimney` |
| mech | `joint_metal`, `piston_cable`, `foot_pad_grime` |
| interior | `worn_plaster`, `wood_plank`, `timber_floor`, `hearth_stone`, `cast_iron`, `painted_cabinet`, `painted_door` |
| props | `brass`, `rug`, `quilt` |
| vfx | `steam_albedo.png`, `spark_albedo.png`, `spirit_face_albedo.png` (RGBA, painted over Wick's flame) |

Tuning lives in `modules/config.js` (gait period, stride, body height, tilt gains, leg lengths,
player speeds), and era looks live in `modules/eras.js`.
