# Garden Line: libraries and tools

*Garden Line* is a 2:30 animated short. A girl rides the train one last time before she emigrates. Her grandmother's humming makes the carriage grow into a garden, and a fox leads her to Tsim Sha Tsui.

Every picture and every sound is generated in code. There are no image, video, audio or 3D model files from outside, and no AI image or video generators were used.

## Summary

| Part | Library / tool | Version | Used for |
|---|---|---|---|
| Animation | **HTML5 Canvas 2D API** (built into the browser) | — | Drawing every frame: characters, carriage, garden, fox, subtitles |
| In-browser music | **Web Audio API** (built into the browser) | — | Playing the score in sync at 4×; a live synth at 1× review speed |
| Fonts | **Google Fonts**: Noto Sans, Noto Sans TC | — | English and Traditional Chinese subtitles, phone UI text |
| Score | **NumPy** | 2.5.3 | Generating every instrument, the ambience and the foley as sample arrays |
| Score | **SciPy** (`scipy.signal`) | 1.18.1 | Filters (`butter`, `sosfilt`) and reverb (`fftconvolve`) |
| Score | Python standard library `wave`, `json` | 3.x | Writing the WAV and reading shot timings |
| Frame capture | **Playwright** (headless Chromium) | 1.63.0 | Rendering 3,600 frames (24 fps × 150 s) at 1920×1080 |
| Runtime | **Node.js** | 22 | Running the Playwright render script |
| Encoding | **FFmpeg** (libx264, AAC, libmp3lame, mov_text) | 6.1.1 | Encoding the MP4, muxing audio, adding the subtitle tracks, making the MP3 |

## The film itself: `garden-line.html`

The film is one self-contained HTML file. It uses **no JavaScript framework or graphics library**: no React, Three.js, PixiJS, p5.js or GSAP, only the browser's built-in **Canvas 2D API**.

- **Why plain Canvas:** the look is flat 2D illustration (shapes, gradients, soft glows), so a 3D engine would only add weight. One dependency-free file runs anywhere: it opens offline, plays as an artifact and renders in a headless browser.
- **How it works:**
  - Each of the 32 key frames is a small drawing function. It receives the shot's progress `p` (0→1) and the time.
  - Characters are built from reusable functions: `girl()`, `profile()`, `foxFront()`, `foxSide()`, `granGhost()`, `scarfEnd()`.
  - `layered()` draws a character to an offscreen canvas and fades it as one image, so overlapping body parts never show through each other.
  - Palettes are blended over story time, so colour moves from cold blue-grey (G0) to warm garden gold (G5).
  - Shots are joined with 0.9 s crossfades.
- **Two clocks:**
  - Story time runs 0–600 s and drives the plot.
  - Real time runs story time ÷ speed (4× for the film, 1× for review) and drives blinks, petals and sway.
- **Subtitles:**
  - Drawn on the canvas: 繁中 (Noto Sans TC) on top, English (Noto Sans) below, on a soft gradient.
  - Each line stays up for at least 2 s and fades in and out over 0.25 s.
  - Because the page draws them itself, the browser player and the MP4 match exactly.
- **Audio in the browser (Web Audio API):**
  - At 4× it plays the pre-rendered `garden-line-score.mp3` and re-syncs if it drifts more than 0.15 s from the picture.
  - At 1× it plays a simplified synth generated live.

## The score: `production/audio.py`

The score is synthesised sample by sample with **NumPy**, with filtering and reverb from **SciPy**:

- **Instruments:** music box (the grandmother's melody), celesta, detuned sawtooth pads, strings, bass, harp glissandi.
- **Ambience and foley:**
  - train rumble and rail clacks
  - station chimes and door sounds
  - the thumb tap on the phone and the growth sparkles
  - a heartbeat under the trembling hand
  - gulls, voices and a ship's horn at the harbour

  Each one is placed at the time given in `production/cues.json`, which the HTML exports, so sound lands exactly on the cut. The two-second silence after F6 is cut into the mix on purpose.
- **Effects:**
  - a low-pass sweep (`butter` + `sosfilt`) at F29, when she takes the headphones off and the music moves "outside"
  - convolution reverb (`fftconvolve` with a synthetic impulse response)
  - a `tanh` soft limiter
  - normalisation to a −1 dBFS peak
- **Output:** `out/score.wav`, 150 s.

**Why NumPy:** generating audio as arrays keeps it deterministic, needs no sample libraries or licences, and makes it easy to lock every note to a shot's timecode.

## Rendering and assembly

1. **`production/render.js` (Playwright + Chromium):**
   - Opens `garden-line.html?render` at 1920×1080.
   - Waits for the fonts to load, then steps through all 3,600 frames.
   - Streams each frame as a JPEG straight into FFmpeg (x264, CRF 14).
2. **`production/audio.py`:** writes the score WAV.
3. **`production/assemble.sh` (FFmpeg):**
   - Applies a light `unsharp` filter.
   - Muxes in the score as AAC 192 kbps.
   - Adds two switchable subtitle tracks (繁體中文 and English, `mov_text`).
   - Encodes the final `garden-line.mp4` (x264 `-tune animation`, CRF 20, `+faststart`).
   - Also writes `garden-line-score.mp3` for the browser player.

```bash
cd production
```

```bash
node render.js out/video.mp4
```

```bash
python3 audio.py
```

```bash
bash assemble.sh
```

## Output files

| File | What it is |
|---|---|
| `garden-line.html` | The film as a playable page (speed selector: 4× film, 1× review, 10× scrub) |
| `garden-line.mp4` | Final cut, 1920×1080, 24 fps, 2:30, subtitles burned in plus two soft tracks |
| `garden-line-score.mp3` | The score, used by the HTML player |
| `garden-line.en.srt`, `garden-line.zh-Hant.srt` | Subtitle files |
| `production/script-v2.md` | Approved script: shots, timecodes, bilingual lines |
| `production/cues.json` | Shot and subtitle timings exported from the HTML, read by the audio script |

## Not used

The `procedural-animated-short` skill suggests **Blender (bpy / Cycles)** for 3D rendering. It wasn't used, for two reasons:

- The storyboard's flat 2D illustration style suits Canvas.
- A 3,600-frame Cycles render would far exceed that skill's own CPU render-time budget.

Everything else in the skill's pipeline was followed: NumPy audio locked to cues, and FFmpeg assembly.

---

# Found You (みつけた)

The second film, in `films/found-you/`, uses the **same toolchain** as Garden Line: Canvas 2D, NumPy/SciPy, Playwright and FFmpeg, still with no animation framework. What's new:

| Part | Library / technique | Used for |
|---|---|---|
| Crayon look (childhood memories, the poster) | **SVG filter on Canvas** (`feTurbulence` + `feDisplacementMap`, applied with `ctx.filter = 'url(#wob)'`), plus a procedurally drawn stroke-grain texture | Wobbly hand-drawn edges, crayon grain and paper-tooth gaps, with no image files |
| Kid's handwriting | **Yomogi** (Google Fonts) | さがしています and the poster text, drawn by an 8-year-old |
| Adult handwriting | **Zen Kurenaido** (Google Fonts) | みつけた, written on the poster in shot 29 |
| Japanese subtitles | **Noto Sans JP** (Google Fonts) | 日本語 over English. The owner's spoken lines are in amber. |
| Bells and tin taps | NumPy additive synthesis | Inharmonic bell partials (Ren's bell at 2350 Hz, Onigiri's at 2520 Hz) and a dry two-hit tin tap |
| Piano | NumPy additive synthesis | Slightly inharmonic partials plus hammer noise, for the adult half of the theme |

Files: `found-you.html` (player), `found-you.mp4`, `found-you-score.mp3`, `found-you.ja.srt`, `found-you.en.srt`, `script-v1.md`, and `production/` (`export_cues.js`, `audio.py`, `render.js`, `assemble.sh`).

```bash
cd films/found-you/production
```

```bash
node export_cues.js
```

```bash
python3 audio.py
```

```bash
node render.js out/video.mp4
```

```bash
bash assemble.sh
```

## One String (一條線): `films/one-string/`

A 20-second vertical (1080×1920) short about two sisters, told through the symbol of a paper-cup telephone string. It uses the same stack as above:
- **Canvas 2D:** procedural picture with a 900×1600 logical space (×1.2 in render mode). One camera moves through a single tall "column" world: the elder's high-rise, then clouds, rain and sea, then the younger's home.
- **Google Fonts:** Noto Sans TC (Cantonese subtitles), Noto Serif TC (title), Noto Sans (English).
- **NumPy/SciPy score:** music box, celesta and piano voices, pads and strings, Karplus-Strong plucks for the two tugs, filtered-noise whispers and rain.
- **Playwright → FFmpeg:** 480 frames, plus 繁中 and English soft subtitle tracks.

```
cd films/one-string/production
python3 audio.py && node render.js out/video.mp4 && ./assemble.sh
```

## Pair Programming with Mika: `films/pair-programming-with-mika/`

A 45-second, 1920×1080 comedy about two siblings, a collision bug and a calico QA cat. It uses the same stack as above:
- **Canvas 2D:** 20 shots using film language (over-the-shoulder rack focus, top-down inserts, Dutch angle, speed ramp, crash zoom, tail wipe, whip pan, slow motion, locked deadpan frame).
- **Google Fonts:** Noto Sans, Noto Sans TC, JetBrains Mono (editor), Press Start 2P (the pixel game).
- **NumPy/SciPy score and foley:** marimba, bass, drums and chiptune voices; synthesized meows, purr, key clicks and mug smashes.
- **Playwright → FFmpeg:** 1,080 frames, plus English and 繁中 soft subtitle tracks.

```bash
cd films/pair-programming-with-mika/production
python3 audio.py && node render.js out/video.mp4 && ./assemble.sh
```
