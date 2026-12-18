"""
Original score + sound design for "Glim & Mote" -- everything synthesised from scratch with numpy/scipy.
No samples, no libraries of finished sounds.  Output: glim_mix.wav (48 kHz, 16-bit, stereo)
Hop / glow timings mirror the animation script (scene.py) so sound is frame-locked.
"""
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
DUR = 40.2
N = int(SR * DUR)
rng = np.random.default_rng(5)

def tvec(d):
    return np.arange(int(SR * d)) / SR

def env_adsr(n, a, d, s, r, sr=SR):
    e = np.ones(n) * s
    na, nd, nr = int(a * sr), int(d * sr), int(r * sr)
    na = min(na, n)
    if na > 0:
        e[:na] = np.linspace(0, 1, na) ** 1.5
    nd = min(nd, n - na)
    if nd > 0:
        e[na:na + nd] = np.linspace(1, s, nd)
    nr = min(nr, n)
    if nr > 0:
        e[n - nr:] *= np.linspace(1, 0, nr) ** 1.5
    return e

def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)

NOTE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
def n(name):
    # e.g. "A3", "Bb4", "F#5"
    base = NOTE[name[0]]
    i = 1
    acc = 0
    if len(name) > 2 and name[1] in "#b":
        acc = 1 if name[1] == "#" else -1
        i = 2
    octv = int(name[i:])
    return 12 * (octv + 1) + base + acc

L = np.zeros(N); R = np.zeros(N)       # dry bus
ML = np.zeros(N); MR = np.zeros(N)      # music bus (goes to reverb)
SL = np.zeros(N); SR_ = np.zeros(N)     # sfx bus

def put(bufL, bufR, t0, x, pan=0.0, gain=1.0):
    i0 = int(t0 * SR)
    if i0 >= N or i0 < 0:
        return
    m = min(len(x), N - i0)
    gl = np.cos((pan + 1) * np.pi / 4) * gain
    gr = np.sin((pan + 1) * np.pi / 4) * gain
    bufL[i0:i0 + m] += x[:m] * gl
    bufR[i0:i0 + m] += x[:m] * gr

def lp(x, fc, order=2):
    b, a = signal.butter(order, fc / (SR / 2), 'low')
    return signal.lfilter(b, a, x)

def hp(x, fc, order=2):
    b, a = signal.butter(order, fc / (SR / 2), 'high')
    return signal.lfilter(b, a, x)

def bp(x, f0, f1, order=2):
    b, a = signal.butter(order, [f0 / (SR / 2), f1 / (SR / 2)], 'band')
    return signal.lfilter(b, a, x)

# ------------------------------------------------------------------ instruments
def pluck(freq, d=1.4, bright=0.6):
    t = tvec(d)
    x = np.zeros_like(t)
    for k in range(1, 14):
        amp = (1.0 / k) * (bright ** (k - 1))
        dec = np.exp(-t * (2.2 + 1.6 * k))
        x += amp * np.sin(2 * np.pi * freq * k * (1 + 0.0004 * k * k) * t) * dec
    x *= np.minimum(1, t * 800)
    return x * 0.5

def bell(freq, d=2.5):
    t = tvec(d)
    x = np.zeros_like(t)
    ratios = [1.0, 2.0, 2.76, 5.4, 8.93]
    amps = [1.0, 0.5, 0.35, 0.14, 0.06]
    decs = [1.6, 2.4, 3.4, 5.0, 7.0]
    for r, a, dc in zip(ratios, amps, decs):
        x += a * np.sin(2 * np.pi * freq * r * t + 0.3 * np.sin(2 * np.pi * 5.0 * t)) * np.exp(-t * dc)
    x *= np.minimum(1, t * 1500)
    return x * 0.35

def musicbox(freq, d=2.2):
    t = tvec(d)
    x = np.sin(2 * np.pi * freq * t) * np.exp(-t * 2.2) + 0.45 * np.sin(2 * np.pi * freq * 3.01 * t) * np.exp(-t * 6) \
        + 0.2 * np.sin(2 * np.pi * freq * 5.99 * t) * np.exp(-t * 11)
    x *= np.minimum(1, t * 2000)
    return x * 0.5

def pad(freqs, d, a=1.5, r=1.5, bright=2200, detune=0.003, level=0.2, wob=0.15):
    t = tvec(d)
    x = np.zeros_like(t)
    for f in freqs:
        for dt_ in (-detune, 0.0, detune):
            ph = rng.uniform(0, 6.28)
            x += signal.sawtooth(2 * np.pi * f * (1 + dt_) * t + ph) * 0.5 + np.sin(2 * np.pi * f * (1 + dt_) * t + ph) * 0.5
    x = lp(x, bright, 2)
    x *= (1 + wob * np.sin(2 * np.pi * 0.23 * t + rng.uniform(0, 6)))
    return x * env_adsr(len(x), a, 0.1, 1.0, r) * level / max(1, len(freqs)) ** 0.6

def strings_trem(freqs, d, rate=9.0, level=0.15, a=1.0, r=1.0):
    t = tvec(d)
    x = np.zeros_like(t)
    for f in freqs:
        ph = rng.uniform(0, 6.28)
        x += signal.sawtooth(2 * np.pi * f * t + ph)
        x += 0.7 * signal.sawtooth(2 * np.pi * f * 1.004 * t + ph * 2)
    x = lp(x, 1800, 2)
    x *= 0.55 + 0.45 * (0.5 + 0.5 * np.sin(2 * np.pi * rate * t))
    return x * env_adsr(len(x), a, 0.1, 1.0, r) * level / max(1, len(freqs)) ** 0.5

# ------------------------------------------------------------------ timings (match scene.py)
glim_hops = [(0.45, 0.70), (1.35, 0.70), (2.65, 0.68), (3.30, 0.60), (3.85, 0.58), (4.55, 0.62),
             (13.35, 0.50), (16.10, 0.66), (16.90, 0.62), (17.65, 0.60)]
mote_hops = [(12.35, 0.50), (12.95, 0.48), (13.50, 0.48), (14.00, 0.48), (14.50, 0.52),
             (16.15, 0.60), (16.95, 0.58), (17.75, 0.56)]
for _i in range(7):
    glim_hops.append((21.0 + 0.8 * _i, 0.60)); mote_hops.append((21.15 + 0.8 * _i, 0.52))
glim_hops.append((27.4, 0.62)); mote_hops.append((27.5, 0.55))
for _i in range(7):
    glim_hops.append((33.3 + 0.8 * _i, 0.62)); mote_hops.append((33.45 + 0.8 * _i, 0.56))
D_TR = {"d1": 29.6, "d2": 31.0, "d3": 32.4}
dim_hops = {}
for _nm, _sc in (("d1", 0.86), ("d2", 0.72), ("d3", 0.58)):
    h_ = [(D_TR[_nm] + 0.7, 0.55)]
    for _i in range(7):
        h_.append((33.55 + 0.8 * _i + (0.07 * 2 if _nm == "d2" else 0) + (0.1 if _nm == "d3" else 0), 0.55))
    dim_hops[_nm] = (h_, _sc)
T_GLOW_OUT = 8.8
T_SPARK, T_RELIGHT = 15.0, 15.55

# ------------------------------------------------------------------ ambience : night wind + crickets + deep drone
wind = rng.standard_normal(N)
wind = bp(wind, 120, 900, 2)
lfo = 0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * tvec(DUR) + 1.0) * np.sin(2 * np.pi * 0.047 * tvec(DUR))
wind *= (0.25 + 0.75 * lfo)
amb_gain = np.interp(tvec(DUR), [0, 6, 9, 11, 15, 20, 26, 32, 40.2], [0.05, 0.06, 0.09, 0.05, 0.03, 0.02, 0.035, 0.02, 0.015])
wind *= amb_gain
put(SL, SR_, 0, wind, -0.2)
wind2 = bp(rng.standard_normal(N), 200, 1400, 2) * (0.2 + 0.8 * np.roll(lfo, 20000)) * amb_gain * 0.8
put(SL, SR_, 0, wind2, 0.25)

def cricket(t0, f, pulses=3, gap=0.045, gain=0.02, pan=0.0):
    t = tvec(0.03)
    c = np.sin(2 * np.pi * f * t) * np.sin(np.pi * np.linspace(0, 1, len(t))) ** 2
    for k in range(pulses):
        put(SL, SR_, t0 + k * gap, c, pan, gain)
cr_rng = np.random.default_rng(9)
tcur = 0.2
while tcur < DUR - 0.2:
    # crickets quiet down as tension peaks, return warmly
    act = np.interp(tcur, [0, 5, 8.5, 11, 14, 17, 20, 26, 29, 32, 40.2], [0.7, 0.5, 0.15, 0.3, 0.8, 1.0, 0.9, 0.9, 0.5, 1.0, 1.0])
    if cr_rng.random() < act:
        cricket(tcur, cr_rng.choice([4300, 4650, 5100, 3900]), int(cr_rng.integers(2, 5)), 0.05,
                0.012 * act, cr_rng.uniform(-0.8, 0.8))
    tcur += cr_rng.uniform(0.18, 0.5)

# ------------------------------------------------------------------ score
# ---- 0..6  timid pizzicato over a low drone (A minor)
put(ML, MR, 0.0, pad([n("A1") and midi(n("A1")), midi(n("E2"))], 6.6, 2.0, 1.5, 700, level=0.28), 0)
timid = ["A3", "C4", "E4", "C4", "A3", "G3"]
for i, (t0, D) in enumerate(glim_hops[:6]):
    land = t0 + 0.84 * D
    put(ML, MR, land, pluck(midi(n(timid[i])), 1.2, 0.55), -0.1 + 0.04 * i, 0.55)
    if i % 2 == 0:
        put(ML, MR, land, pluck(midi(n(timid[i]) - 12), 1.6, 0.35), 0.0, 0.45)
# questioning glance (high bell) ~2.05
put(ML, MR, 1.95, bell(midi(n("E5")), 2.2), 0.3, 0.12)

# ---- 6..11 tremolo strings climb, heartbeat, sputter, then silence & music-box sadness
put(ML, MR, 5.4, strings_trem([midi(n("A2")), midi(n("E3")), midi(n("A3"))], 3.5, 8.0, 0.22, 2.0, 0.15), 0)
put(ML, MR, 6.4, strings_trem([midi(n("Bb3")), midi(n("F4"))], 2.6, 9.5, 0.14, 1.6, 0.1), 0.2)
def thump(t0, f0=70, d=0.35, gain=0.9, pan=0.0):
    t = tvec(d)
    x = np.sin(2 * np.pi * (f0 * np.exp(-t * 14) + 38) * t * 1.0) * np.exp(-t * 9)
    put(SL, SR_, t0, x, pan, gain)
for k in range(8):                       # heartbeat 6.6 .. 8.8 speeding up
    tb = 6.6 + k * (0.62 - 0.02 * k)
    if tb < T_GLOW_OUT - 0.2:
        thump(tb, 62, 0.4, 0.7)
        thump(tb + 0.17, 55, 0.35, 0.5)
# electric sputter synchronised with the glow pattern
pat = [(0.0, 0.35), (0.15, 0.08), (0.28, 0.3), (0.42, 0.0), (0.55, 0.22), (0.7, 0.0), (0.8, 0.12), (0.92, 0.0)]
t_start = T_GLOW_OUT - 1.1
for (tt, vv) in pat:
    d = 0.09 + 0.1 * vv
    z = bp(rng.standard_normal(int(SR * d)), 1800, 7500, 2) * np.hanning(int(SR * d))
    z += 0.6 * np.sin(2 * np.pi * (900 + 3500 * vv) * tvec(d)) * np.hanning(int(SR * d))
    put(SL, SR_, t_start + tt, z, 0.0, 0.05 + 0.25 * vv)
# the light dies: falling glide + low thud, then everything drops out
t = tvec(1.4)
fall = np.sin(2 * np.pi * np.cumsum(900 * np.exp(-t * 3.2) + 60) / SR) * np.exp(-t * 3.0)
put(SL, SR_, T_GLOW_OUT - 0.05, fall, 0.0, 0.35)
thump(T_GLOW_OUT, 55, 0.8, 1.1)
# drone drops
put(ML, MR, 8.7, pad([midi(n("F2")), midi(n("C3"))], 3.2, 0.6, 1.8, 500, level=0.28), 0)
# music-box lullaby (minor, falling)
box = [("E5", 9.55), ("D5", 10.05), ("C5", 10.55), ("B4", 11.0)]
for nm, t0 in box:
    put(ML, MR, t0, musicbox(midi(n(nm)), 2.0), 0.0, 0.5)

# ---- 11..15 tiny glimmer of hope (Mote)
put(ML, MR, 11.5, bell(midi(n("E6")), 2.5), -0.5, 0.2)
put(ML, MR, 11.75, bell(midi(n("B5")), 2.0), -0.45, 0.14)
put(ML, MR, 12.1, bell(midi(n("G#5")), 2.0), -0.3, 0.11)
put(ML, MR, 11.9, musicbox(midi(n("A4")), 2.0), 0.0, 0.35)       # Glim notices (music box resolves up)
mote_notes = ["A4", "C5", "E5", "A5", "G5"]
for i, (t0, D) in enumerate(mote_hops[:5]):
    land = t0 + 0.84 * D
    pan = np.interp(land, [12.3, 15.0], [-0.7, -0.15])
    put(ML, MR, land, pluck(midi(n(mote_notes[i])), 1.2, 0.65), pan, 0.55)
# warm pad blooms slowly from 13.2 (F major hope)
put(ML, MR, 13.0, pad([midi(n("F3")), midi(n("A3")), midi(n("C4"))], 3.2, 2.0, 0.7, 1500, level=0.28), 0)
# shy step
put(ML, MR, 13.35 + 0.84 * 0.5, pluck(midi(n("D4")), 1.0, 0.5), 0.2, 0.4)

# spark : rising shimmering glide into the relight
t = tvec(T_RELIGHT - T_SPARK + 0.1)
fr = 600 * 2 ** (t / (T_RELIGHT - T_SPARK) * 2.4)
ph = 2 * np.pi * np.cumsum(fr) / SR
sp = (np.sin(ph) + 0.4 * np.sin(2 * ph)) * np.sin(np.pi * np.minimum(1, t / (T_RELIGHT - T_SPARK + 0.1))) ** 0.7
put(SL, SR_, T_SPARK, sp, -0.2, 0.17)
put(SL, SR_, T_SPARK, bp(rng.standard_normal(len(t)), 3000, 9000) * np.linspace(0, 1, len(t)) ** 2, 0, 0.1)

# ---- 15.55.. : warm bloom -- C major add9 swell, harp run, lullaby melody on the joy hops
rel = T_RELIGHT
put(ML, MR, rel - 0.02, pad([midi(n("C3")), midi(n("G3")), midi(n("E4")), midi(n("C4")), midi(n("D5"))], 5.2, 0.12, 2.0, 3200, level=0.5, wob=0.06), 0)
put(ML, MR, rel - 0.02, pad([midi(n("C2")), midi(n("G2"))], 5.2, 0.12, 2.0, 600, level=0.35, wob=0.0), 0)
for i, nm in enumerate(["C4", "E4", "G4", "C5", "E5", "G5", "C6"]):
    put(ML, MR, rel + 0.05 + i * 0.075, pluck(midi(n(nm)), 2.2, 0.75), -0.4 + i * 0.12, 0.5)
put(ML, MR, rel, bell(midi(n("C6")), 3.2), 0.0, 0.35)
put(ML, MR, rel + 0.02, bell(midi(n("G6")), 3.0), 0.25, 0.2)
# the chord moves F -> G -> C  while they hop
put(ML, MR, 17.0, pad([midi(n("F3")), midi(n("A3")), midi(n("C4")), midi(n("F4"))], 1.9, 0.3, 0.8, 2800, level=0.3, wob=0.05), 0)
put(ML, MR, 18.0, pad([midi(n("C3")), midi(n("G3")), midi(n("E4")), midi(n("G4")), midi(n("C5"))], 2.4, 0.4, 1.6, 3000, level=0.45, wob=0.05), 0)
put(ML, MR, 18.0, pad([midi(n("C2")), midi(n("G2"))], 2.4, 0.4, 1.6, 500, level=0.3, wob=0), 0)
melody = [("G5", 16.15), ("E5", 16.5), ("G5", 16.95), ("A5", 17.3), ("G5", 17.75), ("E5", 18.15), ("D5", 18.55), ("C5", 18.95),
          ("E5", 19.3)]
for nm, t0 in melody:
    pan = np.interp(t0, [16, 19], [-0.2, 0.2])
    put(ML, MR, t0, musicbox(midi(n(nm)), 1.8), pan, 0.5)
    put(ML, MR, t0, pluck(midi(n(nm)) - 0 if False else midi(n(nm) - 12), 1.2, 0.5), pan, 0.25)
# fireflies twinkle in
tw = np.random.default_rng(21)
for k in range(26):
    tt = 15.7 + k * 0.16 + tw.uniform(0, 0.1)
    if tt < 19.3:
        nm = ["C6", "E6", "G6", "A6", "D6", "B5"][int(tw.integers(0, 6))]
        put(ML, MR, tt, bell(midi(n(nm)), 1.6), tw.uniform(-0.9, 0.9), 0.05 + 0.03 * tw.random())

# (part 2 scoring is inserted after the foley helpers)
# ------------------------------------------------------------------ foley : hops (take-off 'pup', landing 'pat') + arm rustle
def hop_sfx(t0, D, scale=1.0, pitch=1.0, pan=0.0, gain=1.0):
    # take-off boing
    d = 0.22
    t = tvec(d)
    f = (260 * pitch) * (1 + 1.6 * (t / d)) * scale
    ph = 2 * np.pi * np.cumsum(f) / SR
    boing = (np.sin(ph) + 0.25 * np.sin(2 * ph)) * np.exp(-t * 11) * np.minimum(1, t * 600)
    put(SL, SR_, t0 + 0.30 * D, boing, pan, 0.18 * gain)
    # landing: soft squishy thud + tiny leaf-litter rustle
    d = 0.3
    t = tvec(d)
    th = np.sin(2 * np.pi * (115 * pitch * np.exp(-t * 24) + 55 * pitch) * t) * np.exp(-t * 17)
    sq = lp(rng.standard_normal(len(t)), 1800 * pitch, 2) * np.exp(-t * 30)
    put(SL, SR_, t0 + 0.83 * D, th * 0.9 + sq * 0.25, pan, 0.65 * gain * scale)
    # anticipation squish (crouch) just before take-off
    d = 0.12
    t = tvec(d)
    cr = lp(rng.standard_normal(len(t)), 900, 2) * np.hanning(len(t))
    put(SL, SR_, t0 + 0.08 * D, cr, pan, 0.12 * gain)

for (t0, D) in glim_hops:
    pan = np.interp(t0, [0, 5, 6, 20], [-0.35, 0.1, 0.0, 0.2])
    hop_sfx(t0, D, 1.0, 1.0, pan, 1.0)
for (t0, D) in mote_hops:
    pan = np.interp(t0, [12, 15, 20], [-0.6, -0.2, -0.2])
    hop_sfx(t0, D, 0.6, 1.9, pan, 0.9)

# misc foley: leaf rustle behind Glim (tension), little gasp at glow-out, joyful squeak
def rustle(t0, d, gain, lo=2500, hi=9000, pan=0.0):
    z = bp(rng.standard_normal(int(SR * d)), lo, hi, 2)
    z *= (np.hanning(len(z)) ** 1.5) * (0.6 + 0.4 * rng.random(len(z)))
    put(SL, SR_, t0, z, pan, gain)
rustle(2.2, 0.5, 0.05, 2000, 7000, 0.6)
rustle(3.0, 0.35, 0.04, 2500, 8000, 0.7)
rustle(11.2, 0.6, 0.06, 1500, 6000, -0.6)       # something stirring behind the mushroom
def squeak(t0, f0, f1, d=0.18, gain=0.2, pan=0.0):
    t = tvec(d)
    f = f0 + (f1 - f0) * (t / d)
    ph = 2 * np.pi * np.cumsum(f * (1 + 0.02 * np.sin(2 * np.pi * 28 * t))) / SR
    x = (np.sin(ph) + 0.3 * np.sin(2 * ph)) * np.hanning(len(t)) ** 0.5
    put(SL, SR_, t0, x, pan, gain)
squeak(T_GLOW_OUT - 0.35, 700, 1100, 0.2, 0.15)     # gulp / gasp as glow sputters
squeak(11.95, 520, 760, 0.15, 0.12, 0.0)            # Glim peeps (curious)
squeak(12.5, 1400, 1900, 0.14, 0.10, -0.5)          # Mote chirps
squeak(14.9, 1500, 2100, 0.2, 0.12, -0.2)
squeak(rel + 0.35, 700, 1500, 0.35, 0.22, 0.2)      # Glim's happy squeal
squeak(rel + 0.55, 1700, 2500, 0.3, 0.14, -0.2)     # Mote giggle
squeak(16.1, 800, 1300, 0.2, 0.12, 0.2)
squeak(16.9, 850, 1400, 0.2, 0.12, 0.2)
squeak(17.65, 900, 1500, 0.2, 0.12, 0.2)


# ================================================================== PART 2 (20 .. 40 s)
# ---- 20..26 walking together: warm, bouncy C-major pentatonic over soft bass
put(ML, MR, 19.6, pad([midi(n("C3")), midi(n("G3")), midi(n("E4")), midi(n("C4"))], 6.8, 1.2, 1.5, 2600, level=0.34, wob=0.05), 0)
walkL = ["C3", "G3", "A3", "G3", "C3", "G3", "A3"]
walkM = ["E5", "G5", "A5", "G5", "E5", "D5", "G5"]
for i in range(7):
    put(ML, MR, 21.0 + 0.8 * i + 0.84 * 0.6, pluck(midi(n(walkL[i])), 1.0, 0.5), -0.2, 0.5)
    put(ML, MR, 21.15 + 0.8 * i + 0.84 * 0.52, musicbox(midi(n(walkM[i])), 1.4), 0.25 - 0.05 * i, 0.38)
squeak(20.55, 900, 1500, 0.18, 0.1, 0.2)
squeak(20.75, 1700, 2300, 0.15, 0.08, -0.2)
# ---- 26..29.6 the dim ones : minor, hushed, the sad lullaby returns
put(ML, MR, 25.8, pad([midi(n("A2")), midi(n("E3")), midi(n("C4"))], 4.4, 1.0, 1.2, 1100, level=0.3, wob=0.1), 0)
put(ML, MR, 26.2, strings_trem([midi(n("A3")), midi(n("E4"))], 3.2, 6.5, 0.1, 1.2, 0.8), 0)
for nm, t0 in (("E5", 26.55), ("D5", 27.05), ("C5", 27.55), ("B4", 28.05), ("A4", 28.6)):
    put(ML, MR, t0, musicbox(midi(n(nm)), 2.0), 0.1, 0.45)
squeak(26.5, 600, 950, 0.2, 0.14, 0.0)         # Glim's small gasp
squeak(28.2, 500, 650, 0.3, 0.07, 0.5)          # a dim one whimpers
rustle(27.0, 0.5, 0.03, 2000, 6000, 0.5)
# ---- the spark chain
def spark_fx(ta, tb, f0, pan):
    t = tvec(tb - ta + 0.05)
    fr = f0 * 2 ** (t / (tb - ta) * 2.0)
    ph = 2 * np.pi * np.cumsum(fr) / SR
    x = (np.sin(ph) + 0.35 * np.sin(2 * ph)) * np.sin(np.pi * np.minimum(1, t / (tb - ta + 0.05))) ** 0.7
    put(SL, SR_, ta, x, pan, 0.15)
def relight_fx(tr, chord, pan, extra=()):
    for i, nm in enumerate(chord):
        put(ML, MR, tr + 0.04 + i * 0.07, pluck(midi(n(nm)), 2.0, 0.75), pan - 0.2 + 0.1 * i, 0.5)
    put(ML, MR, tr, bell(midi(n(chord[-1])), 3.0), pan, 0.32)
    squeak(tr + 0.3, 800, 1500, 0.3, 0.17, pan)
spark_fx(29.0, 29.6, 650, 0.1)
put(ML, MR, 29.55, pad([midi(n("F3")), midi(n("A3")), midi(n("C4")), midi(n("E4"))], 3.0, 0.15, 1.2, 3000, level=0.4, wob=0.05), 0)
relight_fx(29.6, ["F4", "A4", "C5", "F5", "A5"], 0.2)
spark_fx(30.4, 31.0, 750, 0.3)
relight_fx(31.0, ["G4", "B4", "D5", "G5", "B5"], 0.4)
put(ML, MR, 31.0, pad([midi(n("G3")), midi(n("B3")), midi(n("D4")), midi(n("G4"))], 2.0, 0.1, 0.8, 3200, level=0.35, wob=0.05), 0)
spark_fx(31.8, 32.4, 850, 0.5)
relight_fx(32.4, ["C5", "E5", "G5", "C6", "E6"], 0.6)
# dim ones hop awake
for nm, (hl, sc_) in dim_hops.items():
    pan = {"d1": 0.35, "d2": 0.5, "d3": 0.65}[nm]
    for (t0, D) in hl:
        hop_sfx(t0, D, 0.7 * sc_ + 0.2, 1.0 + (1 - sc_) * 1.6, pan, 0.8)
# ---- 32.4..40 finale: everything blooms
put(ML, MR, 32.4, pad([midi(n("C3")), midi(n("G3")), midi(n("E4")), midi(n("G4")), midi(n("D5"))], 5.0, 0.4, 1.2, 3600, level=0.55, wob=0.06), 0)
put(ML, MR, 32.4, pad([midi(n("C2")), midi(n("G2"))], 5.0, 0.4, 1.2, 600, level=0.35, wob=0), 0)
put(ML, MR, 37.2, pad([midi(n("F3")), midi(n("A3")), midi(n("C4")), midi(n("F4")), midi(n("A4"))], 1.5, 0.3, 0.5, 3000, level=0.4, wob=0.04), 0)
put(ML, MR, 38.4, pad([midi(n("C3")), midi(n("G3")), midi(n("E4")), midi(n("G4")), midi(n("C5")), midi(n("E5"))], 3.8, 0.35, 2.2, 3400, level=0.6, wob=0.05), 0)
put(ML, MR, 38.4, pad([midi(n("C2")), midi(n("G2"))], 3.8, 0.35, 2.2, 600, level=0.38, wob=0), 0)
harp = ["C4", "G4", "C5", "E5", "G5", "C6", "E6"]
for k in range(3):
    for i, nm in enumerate(harp):
        put(ML, MR, 32.6 + 1.7 * k + i * 0.08, pluck(midi(n(nm)), 2.0, 0.75), -0.4 + i * 0.12, 0.34)
theme = [("G5", 33.3), ("E5", 33.7), ("G5", 34.1), ("A5", 34.5), ("G5", 34.9), ("E5", 35.3), ("D5", 35.7), ("C5", 36.1),
         ("G5", 36.5), ("A5", 36.9), ("C6", 37.3), ("B5", 37.7), ("G5", 38.1), ("E5", 38.5), ("C5", 39.0)]
for nm, t0 in theme:
    pan = np.interp(t0, [33, 39], [-0.3, 0.3])
    put(ML, MR, t0, musicbox(midi(n(nm)), 1.8), pan, 0.5)
    put(ML, MR, t0, pluck(midi(n(nm) - 12), 1.4, 0.5), pan, 0.24)
put(ML, MR, 38.4, bell(midi(n("C6")), 3.2), 0.0, 0.32)
put(ML, MR, 38.45, bell(midi(n("G6")), 3.0), 0.2, 0.2)
for k in range(70):
    tt = 32.6 + k * 0.1 + tw.uniform(0, 0.08)
    if tt < 39.4:
        nm = ["C6", "E6", "G6", "A6", "D6", "B5"][int(tw.integers(0, 6))]
        put(ML, MR, tt, bell(midi(n(nm)), 1.6), tw.uniform(-0.9, 0.9), 0.04 + 0.025 * tw.random())
for t0 in (33.2, 35.0, 36.7, 38.0):
    squeak(t0, 800, 1500, 0.22, 0.12, tw.uniform(-0.3, 0.3))
    squeak(t0 + 0.12, 1500, 2200, 0.18, 0.09, tw.uniform(-0.5, 0.5))

# ------------------------------------------------------------------ reverb + mix
def make_ir(d=2.4, decay=0.55, seed=3):
    r_ = np.random.default_rng(seed)
    t = tvec(d)
    ir = r_.standard_normal(len(t)) * np.exp(-t / decay)
    ir = lp(ir, 5500, 2)
    ir[:int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
    return ir / np.sqrt(np.sum(ir ** 2)) * 0.9
irL = make_ir(seed=3); irR = make_ir(seed=4)
wetL = signal.fftconvolve(ML, irL)[:N]
wetR = signal.fftconvolve(MR, irR)[:N]
swetL = signal.fftconvolve(SL, irL * 0.6)[:N] * 0.14
swetR = signal.fftconvolve(SR_, irR * 0.6)[:N] * 0.14
musicL = ML * 0.75 + wetL * 0.55
musicR = MR * 0.75 + wetR * 0.55
mixL = musicL * 0.8 + SL * 1.0 + swetL
mixR = musicR * 0.8 + SR_ * 1.0 + swetR
# gentle bus: HP at 30Hz, soft saturation limiter
mixL = hp(mixL, 30, 2); mixR = hp(mixR, 30, 2)
# duck music slightly during the dramatic dark beat (silence is part of the score)
duck = np.interp(tvec(DUR), [0, 8.7, 8.82, 9.4, 11.4, 15.4, 15.5, 20, 40.2], [1, 1, 0.55, 0.85, 1, 1, 1.15, 1.0, 1.0])
mixL *= duck; mixR *= duck
# fade in/out
fade = np.ones(N)
fi = int(0.3 * SR); fo = int(1.8 * SR)
fade[:fi] = np.linspace(0, 1, fi); fade[-fo:] = np.linspace(1, 0, fo) ** 1.4
mixL *= fade; mixR *= fade
peak = max(np.abs(mixL).max(), np.abs(mixR).max())
target = 0.89
g = target / peak
mixL *= g; mixR *= g
# soft limiter (tanh) for any residual transients, then re-normalise
mixL = np.tanh(mixL * 1.15) / np.tanh(1.15); mixR = np.tanh(mixR * 1.15) / np.tanh(1.15)
peak2 = max(np.abs(mixL).max(), np.abs(mixR).max())
mixL *= 0.89 / peak2; mixR *= 0.89 / peak2
out = np.stack([mixL, mixR], axis=1)
cut_a = int(20.0 * SR); cut_b = int((20.0 + 2.0 / 24) * SR); xf = int(0.012 * SR)
seg1 = out[:cut_a]; seg2 = out[cut_b:cut_b + int(20.0 * SR)]
w_ = np.linspace(0, 1, xf)[:, None]
seg1 = seg1.copy(); seg1[-xf:] = seg1[-xf:] * (1 - w_) + out[cut_a:cut_a + xf] * 0 + out[cut_b - xf:cut_b] * w_ * 0
seg1[-xf:] = out[cut_a - xf:cut_a] * (1 - w_) + out[cut_b - xf:cut_b] * w_
out = np.concatenate([seg1, seg2], axis=0)
wavfile.write("/home/user/Rayray-Productions/glim_short/glim_mix.wav", SR, (out * 32767).astype(np.int16))
rms = 20 * np.log10(np.sqrt(np.mean(out ** 2)) + 1e-9)
print("peak %.3f  rms %.1f dBFS  len %.2fs" % (np.abs(out).max(), rms, len(out) / SR))
