---
name: procedural-animated-short
description: Build a short Pixar-style animated film entirely from scratch (procedural Blender/Cycles scene via pip bpy, synthesized score + SFX in numpy, ffmpeg assembly with captions) inside a strict CPU-only render-time budget. Use when asked to make an animated short, cartoon, or "Pixar-level" film with all assets generated from nothing, especially with a render time cap and no GPU.
---

# Procedural animated short (Glim & Mote recipe)

Proven pipeline from a 40 s film ("Glim & Mote": a fading glow-bug is relit by a tiny friend, then passes the spark on). Reference code is in `scripts/` (scene.py, audio.py, render_all.sh, render_part2.sh, assemble.sh). Read `scene.py` before writing a new scene; adapt rather than rewrite.

## Environment facts (cloud container, 4 CPU cores, no GPU, no Blender)
- `pip install bpy` works (Blender 5.3 as a Python module, ~430 MB). Also `pip install scipy` (audio filters/reverb). ffmpeg exists with drawtext + minterpolate.
- Blender 5 API gotchas: Principled inputs are `Subsurface Weight`, `Coat Weight`, `Sheen Weight`, `Emission Color/Strength`; hair settings `child_percent`/`child_roundness`; actions are layered (fcurves via `layers[].strips[].channelbags[]`); `Material.use_nodes` is deprecated but works.
- Run with env vars (RES_X, RES_Y, SAMPLES, THREADS, SHUTTER, FUZZ, FSTART, TOTAL, OUT); `python3 scene.py first last step`.

## Render budget (the hard part)
Measured on 4 cores: ~0.8 s fixed cost per frame + ~0.1-0.3 s per spp at 480x270. A 6-minute cap therefore allows ~240 frames at ~416x234, 3 spp + OIDN denoise. What worked:
1. Render **12 unique fps** (odd frames only, 240 frames per 20 s), motion-blur shutter 1.0, then `minterpolate` (mci) to 24 fps. Looked clean on hops.
2. Cycles settings: adaptive sampling OFF, light tree OFF, volume_bounces 0, bounces 4/2/2, `use_persistent_data`, sample clamp indirect 2.5, denoise RGB+albedo+normal.
3. Animate glow/fog/firefly brightness through **Object Info > Color** (object.color keyframes), never node values or world settings: shader/world keyframes force a rebuild every frame.
4. `material.cycles.emission_sampling='NONE'` on all small emissive meshes; light the scene with real point lights instead.
5. Subsurface only on characters (Burley); zero it on environment materials. Fur/hair was too slow, so skipped.
6. Parallel processes do NOT help (CPU bound); one process, 4 threads.
7. Camera cuts: start each shot on an EVEN frame and render odd frames, so a 1-frame shutter never straddles a cut (otherwise a smear frame appears at the cut).
8. Long films: render in parts (FSTART env, separate scripts) and splice; each 20 s part ~5 min incl. scene build. Be upfront if total exceeds a cap.

## Character recipe (reads as lovable with no dialogue)
Pear-shaped subdivided body, huge glossy eyes (procedural pupil/iris shader, 2 catchlights), eyelid caps on pivots (close amount + worry tilt), shape-keyed mouth tube projected onto the body by ray_cast (smile/frown/small/open + an "O" sphere), stub arms on shoulder pivots, feet slightly sunk for contact shadows, 3-segment antennae driven by a damped-spring sim from root acceleration (follow-through), glowing belly patch + bulbs. Hop animation is analytic: anticipation squash, takeoff stretch, parabola, landing squash with damped oscillation, volume-preserving scale at the ground pivot. Emotion curves per character as functions of time (lids, tilt, mouth weights, antenna perk, arms, glow).

## Sound (all synthesized)
numpy additive pluck/bell/music-box, detuned saw pads, tremolo strings, noise-band wind/crickets, hop foley (takeoff boing + landing thud) locked to the same hop schedule as the animation, glow-sputter noise bursts matched to the glow pattern, spark glide, fftconvolve reverb from synthetic noise IR, tanh limiter normalised to -1 dBFS (peak 0.89, check zero clipped samples). Silence after the "light dies" beat is part of the score. If video parts are offset by a frame, splice audio with a short crossfade.

## Assembly
`scripts/assemble.sh`: interpolate each part, concat, lanczos upscale to 1080p, mild unsharp + vignette, drawtext captions (textfile per caption, alpha fade expression), title card, mux AAC. Check frames from the final mp4 with a contact sheet before delivering.

## Process that worked
1. Probe env (bpy install, cores) and time a 1-frame test first. 2. Build scene, render a 10-frame contact sheet, fix composition (camera offsets, collisions, occluding foreground) before any full render. 3. Synthesize audio while idle (not during the timed render). 4. Run the timed render in background, wait with an until-loop. 5. Assemble, inspect, then commit/push.
Pitfalls hit: double-adding start offsets to tracks (characters drifted off-screen); lathe trunks looked like blue banners against the sky (darken the world, add depth); belly patch hid the mouth; characters overlapping because hop distances didn't sum to the intended gap; eyelid tilt sign makes "angry" vs "worried".

## Honest reporting
Output is stylized and soft (low-res upscaled, 12 unique fps, no fur, faint haze), not feature-film quality. State the render time actually measured and which quality bars were not met.
