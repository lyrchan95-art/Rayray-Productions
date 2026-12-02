"""
Original score + sound design for "Kitten: Waiting at the Door" -- everything synthesised from scratch with numpy/scipy.
No samples, no libraries of finished sounds.  Output: kitten_mix.wav (48 kHz, 16-bit, stereo)
Hop / glow timings mirror the animation script (scene.py) so sound is frame-locked.
"""
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
DUR = 20.2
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


# ------------------------------------------------------------------ cues (match scene_kitten.py)
kit_hops = [(2.95, 0.55), (4.3, 0.5), (13.05, 0.5), (15.35, 0.5)]
mama_hops = [(14.35, 0.55), (14.95, 0.55), (15.55, 0.55)]
papa_hops = [(14.75, 0.6), (15.35, 0.6), (15.95, 0.6)]
T_KEYS, T_OPEN, T_FULL, T_SWITCH, T_HUG = 12.3, 13.55, 14.45, 15.65, 16.5
tvv = tvec(DUR)

def rustle(t0, d, gain, lo=2500, hi=9000, pan=0.0):
    z = bp(rng.standard_normal(int(SR * d)), lo, hi, 2)
    z *= (np.hanning(len(z)) ** 1.5) * (0.6 + 0.4 * rng.random(len(z)))
    put(SL, SR_, t0, z, pan, gain)

def meow(t0, f0=700, d=0.7, shape='mew', gain=0.25, pan=0.0, bright=1.0):
    t = tvec(d); u = t / d
    if shape == 'mew':          # rise then fall (classic "mrow")
        f = f0 * (0.8 + 0.55 * np.sin(np.pi * u ** 0.7) + 0.1 * u)
    elif shape == 'sad':        # plaintive, falling
        f = f0 * (1.15 - 0.45 * u) * (1 + 0.02 * np.sin(2 * np.pi * 7 * t))
    else:                       # chirp / trill (happy)
        f = f0 * (0.9 + 0.5 * u) * (1 + 0.04 * np.sin(2 * np.pi * 22 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    src = signal.sawtooth(ph) * 0.7 + np.sin(ph) * 0.3
    # vowel formants slide a-> e-> ow
    x = bp(src, 650 * bright, 1000 * bright, 2) * 1.0 + bp(src, 1800, 2800, 2) * 0.8 * (0.4 + 0.6 * u)
    x += 0.04 * bp(rng.standard_normal(len(t)), 3000, 7000, 2)
    env = np.minimum(1, t * 40) * np.exp(-(u ** 2) * 1.2) * (1 - u) ** 0.3 * np.minimum(1, (d - t) * 25)
    put(SL, SR_, t0, x * env, pan, gain)

def purr(t0, d, gain=0.2):
    t = tvec(d)
    n_ = lp(rng.standard_normal(len(t)), 420, 2) + 0.4 * lp(rng.standard_normal(len(t)), 150, 2)
    am = 0.5 + 0.5 * np.sin(2 * np.pi * 26 * t) ** 2
    x = n_ * am * np.minimum(1, t / 1.0) * np.minimum(1, (d - t) / 0.6)
    put(SL, SR_, t0, x, 0.1, gain)

def thump(t0, f0=70, d=0.35, gain=0.9, pan=0.0):
    t = tvec(d)
    x = np.sin(2 * np.pi * (f0 * np.exp(-t * 14) + 38) * t) * np.exp(-t * 9)
    put(SL, SR_, t0, x, pan, gain)

def step(t0, size=1.0, pan=0.0, gain=0.5):
    t = tvec(0.22)
    th = np.sin(2 * np.pi * (140 / size * np.exp(-t * 26) + 60 / size) * t) * np.exp(-t * 22)
    tick = bp(rng.standard_normal(len(t)), 800, 3500, 2) * np.exp(-t * 60) * 0.5
    put(SL, SR_, t0, (th + tick) * gain * min(1.4, size), pan)

# ---- ambience: steady rain on the window and roof, thunder, clock
rain_n = hp(rng.standard_normal(N), 700, 2)
rain_n = lp(rain_n, 9000, 2) * 0.05
rain_gain = np.interp(tvv, [0, 12, 13.5, 14.5, 16, 20], [0.9, 1.0, 1.2, 1.7, 0.7, 0.4])
put(SL, SR_, 0, rain_n * rain_gain, -0.3); put(SL, SR_, 0, np.roll(rain_n, 9999) * rain_gain, 0.3)
roof = bp(rng.standard_normal(N), 150, 600, 2) * 0.05 * rain_gain
put(SL, SR_, 0, roof, 0)
for k in range(60):                       # individual drops on the glass
    tt = rng.uniform(0.2, 19.5); f = rng.uniform(1800, 4200)
    t = tvec(0.04); put(SL, SR_, tt, np.sin(2 * np.pi * f * t) * np.exp(-t * 120), rng.uniform(0.2, 0.9), 0.015)
def thunder(t0, d=3.0, gain=0.4):
    t = tvec(d)
    x = lp(rng.standard_normal(len(t)), 110, 2) * np.exp(-t / 1.1) * (1 + 0.5 * np.sin(2 * np.pi * 3.0 * t) * np.exp(-t / 1.5))
    x *= np.minimum(1, t * 3)
    put(SL, SR_, t0, x, 0, gain)
thunder(8.1, 3.2, 0.5); thunder(11.0, 2.4, 0.25)
def tick(t0, hi, gain):
    t = tvec(0.05)
    x = (np.sin(2 * np.pi * (2400 if hi else 1900) * t) + 0.5 * bp(rng.standard_normal(len(t)), 1500, 5000, 2)) * np.exp(-t * 110)
    put(SL, SR_, t0, x, -0.55, gain)
for k in range(1, 20):
    g = np.interp(k, [0, 6, 9, 12, 14, 20], [0.05, 0.07, 0.11, 0.09, 0.03, 0.0])
    if g > 0.001: tick(k + 0.0, k % 2 == 0, g)

# ---- score: lonely music box + soft piano in A minor, then warm strings in major
put(ML, MR, 0.0, pad([midi(n("A1")), midi(n("E2"))], 12.5, 2.0, 2.5, 500, level=0.22, wob=0.1), 0)
lonely = [("A4", 0.8), ("C5", 1.7), ("E5", 2.7), ("D5", 3.9), ("C5", 4.8), ("B4", 5.9), ("A4", 7.0), ("C5", 8.2), ("B4", 9.6),
          ("A4", 10.6), ("E4", 11.6)]
for nm, t0 in lonely:
    put(ML, MR, t0, musicbox(midi(n(nm)), 2.4), 0.0, 0.42)
for nm, t0 in (("A3", 1.7), ("F3", 4.8), ("D3", 7.0), ("E3", 9.6)):
    put(ML, MR, t0, pluck(midi(n(nm)), 2.4, 0.4), -0.1, 0.35)
put(ML, MR, 8.4, strings_trem([midi(n("A2")), midi(n("E3"))], 3.6, 5.5, 0.1, 2.0, 1.2), 0)
# the door sequence: expectation builds
put(ML, MR, 12.2, strings_trem([midi(n("E3")), midi(n("B3")), midi(n("E4"))], 2.4, 7.5, 0.16, 1.5, 0.3), 0)
# 15.65 the light comes on: C major bloom
rel = T_SWITCH
put(ML, MR, rel - 0.02, pad([midi(n("C3")), midi(n("G3")), midi(n("E4")), midi(n("C4")), midi(n("D5"))], 5.0, 0.15, 2.0, 3200, level=0.55, wob=0.05), 0)
put(ML, MR, rel - 0.02, pad([midi(n("C2")), midi(n("G2"))], 5.0, 0.15, 2.0, 600, level=0.35, wob=0), 0)
for i, nm in enumerate(["C4", "E4", "G4", "C5", "E5", "G5", "C6"]):
    put(ML, MR, rel + 0.05 + i * 0.075, pluck(midi(n(nm)), 2.2, 0.75), -0.4 + i * 0.12, 0.5)
put(ML, MR, rel, bell(midi(n("C6")), 3.2), 0.0, 0.32)
melody = [("G5", 16.1), ("E5", 16.5), ("G5", 16.95), ("A5", 17.4), ("G5", 17.85), ("E5", 18.3), ("D5", 18.75), ("C5", 19.2)]
for nm, t0 in melody:
    put(ML, MR, t0, musicbox(midi(n(nm)), 1.9), 0.0, 0.5); put(ML, MR, t0, pluck(midi(n(nm)) - 12, 1.3, 0.5), 0.0, 0.22)
put(ML, MR, 17.2, pad([midi(n("F3")), midi(n("A3")), midi(n("C4")), midi(n("F4"))], 1.6, 0.3, 0.6, 2800, level=0.3, wob=0.04), 0)
put(ML, MR, 18.4, pad([midi(n("C3")), midi(n("G3")), midi(n("E4")), midi(n("G4")), midi(n("C5"))], 2.0, 0.4, 1.6, 3000, level=0.5, wob=0.04), 0)

# ---- foley and creature sounds
# soft pads of the kitten's hops
for (t0, D) in kit_hops: step(t0 + 0.84 * D, 0.6, 0.0, 0.35)
# nervous glance: gentle rustle of fur
rustle(2.2, 0.4, 0.03, 2000, 6000, 0.1); rustle(5.4, 0.6, 0.03, 2000, 6000, -0.2)
meow(5.0, 800, 0.55, 'sad', 0.09, 0.0)                   # a tiny, quiet call to nobody
# yawn (7.0-7.9)
t = tvec(0.95); yaw_env = np.sin(np.pi * (t / 0.95)) ** 1.5
yw = bp(rng.standard_normal(len(t)), 300, 1800, 2) * yaw_env * 0.5
yf = 500 + 380 * np.sin(np.pi * np.minimum(1, t / 0.7)); yph = 2 * np.pi * np.cumsum(yf) / SR
yw += bp(signal.sawtooth(yph), 600, 1400, 2) * yaw_env * 0.25 * (t / 0.95 > 0.2)
put(SL, SR_, 7.0, yw, 0.0, 0.5)
# settling sigh (8.4) and breathing while she waits
t = tvec(1.1); sg_ = bp(rng.standard_normal(len(t)), 250, 1500, 2) * np.exp(-t * 3.2) * np.minimum(1, t * 10)
put(SL, SR_, 8.45, sg_, 0.0, 0.3)
for k, tb in enumerate(np.arange(9.0, 12.0, 1.35)):
    t = tvec(0.7); b_ = bp(rng.standard_normal(len(t)), 300, 1200, 2) * np.hanning(len(t)) ** 2
    put(SL, SR_, tb, b_, 0.0, 0.07)
rustle(10.35, 0.2, 0.05, 3000, 8000, 0.2)              # ear flick
meow(11.3, 760, 0.8, 'sad', 0.16, 0.0)                  # plaintive mew
# keys jingle (12.3 - 13.1), knob, lock, door
for k in range(26):
    tt = T_KEYS + k * 0.03 + rng.uniform(0, 0.025) + (0.0 if k < 14 else 0.25)
    f = rng.choice([3100, 4200, 5300, 6200, 7400])
    t = tvec(0.22)
    x = (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * 22)
    put(SL, SR_, tt, x, 0.35, 0.05 + 0.04 * rng.random())
def click(t0, f=900, gain=0.4, pan=0.2):
    t = tvec(0.06); x = (bp(rng.standard_normal(len(t)), 1200, 6000, 2) + np.sin(2 * np.pi * f * t)) * np.exp(-t * 90)
    put(SL, SR_, t0, x, pan, gain)
click(13.2, 800, 0.35); click(13.3, 500, 0.5); click(13.46, 1500, 0.3)    # key in lock, bolt, knob
t = tvec(0.95); u = t / 0.95
f = 190 + 150 * np.sin(np.pi * u * 0.9) + 20 * np.sin(2 * np.pi * 9 * t)
ph = 2 * np.pi * np.cumsum(f) / SR
cr_ = lp(signal.sawtooth(ph), 1100, 2) * np.hanning(len(t)) ** 0.7 * 0.35
cr_ += bp(rng.standard_normal(len(t)), 400, 1800, 2) * np.hanning(len(t)) * 0.06
put(SL, SR_, T_OPEN, cr_, 0.1, 0.55)
# parents' arrival: heavier steps, wet shoes, coat rustle, hello mews
for (t0, D) in mama_hops: step(t0 + 0.84 * D, 1.8, 0.15, 0.55)
for (t0, D) in papa_hops: step(t0 + 0.84 * D, 2.2, 0.3, 0.6)
rustle(14.5, 1.0, 0.07, 1500, 7000, 0.0); rustle(15.0, 0.9, 0.06, 1500, 7000, 0.3)
meow(14.85, 420, 0.7, 'mew', 0.14, 0.2)                 # mama's low "mrrow"
meow(15.4, 330, 0.6, 'mew', 0.12, 0.35)                 # papa's deeper one
# light switch
click(T_SWITCH - 0.02, 1100, 0.55, -0.6); click(T_SWITCH + 0.03, 700, 0.3, -0.6)
hum = np.sin(2 * np.pi * 100 * tvec(2.0)) * np.exp(-tvec(2.0) * 1.8) * 0.05
put(SL, SR_, T_SWITCH, hum, 0.0)
# the kitten's joy: excited mews and chirps
meow(14.6, 1000, 0.35, 'chirp', 0.14, 0.0); meow(15.05, 1150, 0.4, 'chirp', 0.16, 0.0)
meow(15.7, 950, 0.7, 'mew', 0.22, 0.0); meow(16.35, 1100, 0.5, 'chirp', 0.2, 0.0)
# leap whoosh and the hug
t = tvec(0.35); wsh = bp(rng.standard_normal(len(t)), 500, 2500, 2) * np.hanning(len(t)) * 0.2
put(SL, SR_, 15.35, wsh, 0.0, 0.5)
thump(T_HUG - 0.1, 90, 0.5, 0.35); rustle(T_HUG - 0.2, 0.8, 0.09, 1200, 6000, 0.0)
meow(16.9, 900, 0.8, 'mew', 0.18, 0.0); meow(18.2, 780, 0.9, 'mew', 0.14, 0.0)
meow(17.2, 460, 0.6, 'mew', 0.11, 0.2); meow(18.6, 350, 0.7, 'mew', 0.1, 0.3)
purr(T_HUG + 0.3, 3.6, 0.28)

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
duck = np.interp(tvec(DUR), [0, 15.5, 15.7, 20.2], [1, 1, 1.12, 1.0])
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
out = out[:int(20.0 * SR)]
wavfile.write("/home/user/Rayray-Productions/kitten_short/kitten_mix.wav", SR, (out * 32767).astype(np.int16))
rms = 20 * np.log10(np.sqrt(np.mean(out ** 2)) + 1e-9)
print("peak %.3f  rms %.1f dBFS  len %.2fs" % (np.abs(out).max(), rms, len(out) / SR))
