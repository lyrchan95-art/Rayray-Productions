"""
Original score + sound design for "Kept (a rose in a jar)" -- everything synthesised from scratch with numpy/scipy.
No samples, no libraries of finished sounds.  Output: kitten_mix.wav (48 kHz, 16-bit, stereo)
Hop / glow timings mirror the animation script (scene.py) so sound is frame-locked.
"""
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
DUR = 20.2
N = int(SR * DUR)
rng = np.random.default_rng(9)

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


# ------------------------------------------------------------------ cues (match rose_body.py)
T_LID_START, T_LID_HIT = 3.0, 3.95
FALL_T = [7.4, 9.5, 11.4, 12.9, 14.5, 16.0]
DAYS = [4.4 + k * 2.733 for k in range(1, 4)]    # dawn sweeps (time-lapse)

def rustle(t0, d, gain, lo=2500, hi=9000, pan=0.0, bus='s'):
    z = bp(rng.standard_normal(int(SR * d)), lo, hi, 2)
    z *= (np.hanning(len(z)) ** 1.5) * (0.6 + 0.4 * rng.random(len(z)))
    put(SL, SR_, t0, z, pan, gain)

def chirp(t0, f0, f1, d=0.09, gain=0.12, pan=0.0, muff=False):
    t = tvec(d)
    f = np.linspace(f0, f1, len(t))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.hanning(len(t)) ** 0.7
    x += 0.3 * np.sin(2 * np.pi * np.cumsum(f * 2) / SR) * np.hanning(len(t))
    if muff: x = lp(x, 600, 2)
    put(L, R, t0, x, pan, gain)

def birdsong(t0, t1, gain, muff=False, density=3.0):
    t = t0
    while t < t1:
        base = rng.uniform(2600, 4200)
        for k in range(rng.integers(2, 6)):
            chirp(t + k * 0.11, base * rng.uniform(0.9, 1.15), base * rng.uniform(1.0, 1.4), 0.08, gain * rng.uniform(0.6, 1.0), rng.uniform(-0.7, 0.7), muff)
        t += rng.uniform(0.5, 1.6) / density * 2

# --- the world outside: bright birds before the lid, muffled after
birdsong(0.2, 3.8, 0.13, False, 1.6)
birdsong(4.3, 20.0, 0.12, True, 0.7)
for dt_ in DAYS: birdsong(dt_, dt_ + 0.9, 0.12, True, 1.2)

# --- lid: air rush, brass clink, hollow 'sealed' thoom
sweep_n = int(SR * 0.95)
ns = bp(rng.standard_normal(sweep_n), 400, 3500, 2)
ns *= (np.linspace(0, 1, sweep_n) ** 2) * 0.3
put(SL, SR_, T_LID_START, ns, 0.0, 0.5)
cl = np.zeros(int(SR * 2.4)); tcl = tvec(2.4)
for fr, am, dc in [(2210, 1.0, 5), (3380, 0.6, 7), (5410, 0.35, 11), (880, 0.5, 4)]:
    cl += am * np.sin(2 * np.pi * fr * tcl) * np.exp(-tcl * dc)
cl *= np.minimum(1, tcl * 4000)
put(SL, SR_, T_LID_HIT, cl, 0.15, 0.45)
put(SL, SR_, T_LID_HIT, rng.standard_normal(int(SR * 0.04)) * np.hanning(int(SR * 0.04)) * 0.4, 0.1, 0.5)
th = np.sin(2 * np.pi * 52 * tvec(1.6) * (1 + 0.4 * np.exp(-tvec(1.6) * 8))) * np.exp(-tvec(1.6) * 2.6)
put(SL, SR_, T_LID_HIT, th, 0.0, 0.9)
# jar resonance: a closed hollow hum that appears after the lid and stays
tr = tvec(DUR); hum = (np.sin(2 * np.pi * 98 * tr) + 0.5 * np.sin(2 * np.pi * 147.2 * tr + 1)) * 0.5
hum *= np.interp(tr, [0, T_LID_HIT, T_LID_HIT + 0.6, 14, 16.5, 20.2], [0, 0, 1, 1.0, 0.4, 0.2])
hum *= 0.5 + 0.5 * np.sin(2 * np.pi * 0.17 * tr)
put(SL, SR_, 0, hum, 0.0, 0.07)
# room tone gets muffled/closer
rn = lp(rng.standard_normal(N), 300, 2) * np.interp(tr, [0, 3.9, 4.4, 20.2], [0.02, 0.02, 0.07, 0.05])
put(SL, SR_, 0, rn, 0.0, 1.0)

# --- heartbeat (the rose's pulse): from the sealing until the last beat, slowing
t = T_LID_HIT + 0.9; per = 0.95
while t < 16.0:
    for off, g in ((0.0, 1.0), (0.26, 0.6)):
        x = np.sin(2 * np.pi * 58 * tvec(0.28) * (1 + 0.5 * np.exp(-tvec(0.28) * 18))) * np.exp(-tvec(0.28) * 10)
        put(SL, SR_, t + off, x, 0.0, 0.4 * g * np.interp(t, [4.8, 10, 16.0], [0.8, 1.0, 0.5]))
    per = np.interp(t, [4.8, 10, 16.0], [0.9, 0.78, 1.25]); t += per

# --- time-lapse: dawn swooshes and a ticking clock
for dt_ in DAYS:
    n_ = int(SR * 1.3); z = bp(rng.standard_normal(n_), 300, 5000, 2) * (np.hanning(n_) ** 2) * 0.22
    put(SL, SR_, dt_ - 0.5, z, rng.uniform(-0.3, 0.3), 0.55)
tt = 5.2
while tt < 12.6:
    x = bp(rng.standard_normal(int(SR * 0.03)), 1400, 3400, 2) * np.hanning(int(SR * 0.03)) * 0.35
    put(SL, SR_, tt, x, 0.35, 0.28 * np.interp(tt, [5, 8, 12.6], [0.4, 1.0, 0.5]))
    tt += 0.5

# --- crickets at night (through glass)
for (a, b) in ((4.4 + 2.733 * 0.62, 4.4 + 2.733 * 1.0), (4.4 + 2.733 * 1.62, 4.4 + 2.733 * 2.0), (4.4 + 2.733 * 2.62, 15.2)):
    m = int(SR * (b - a)); t_ = tvec(b - a)
    c = bp(rng.standard_normal(m), 3800, 4600, 2) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 26 * t_))) * (0.5 + 0.5 * np.sin(2 * np.pi * 3.4 * t_) > 0.4)
    c = lp(c, 1800, 2) * np.hanning(m) ** 0.5
    put(SL, SR_, a, c, 0.5, 0.09)

# --- petal falls: sad descending music-box note at release, silk tap when it lands
fall_notes = ["E5", "D5", "C5", "B4", "A4", "A4"]
for tf, nm in zip(FALL_T, fall_notes):
    put(ML, MR, tf, musicbox(midi(n(nm)), 2.4), -0.1, 0.5)
    put(ML, MR, tf, bell(midi(n(nm) + 12), 2.0), 0.1, 0.11)
    land = tf + 2.4
    x = bp(rng.standard_normal(int(SR * 0.09)), 500, 2500, 2) * np.hanning(int(SR * 0.09)) * 0.7
    put(SL, SR_, land, x, rng.uniform(-0.3, 0.3), 0.35)
    put(SL, SR_, land, pluck(midi(n("A6") if nm != "A4" else n("E6")), 0.5, 0.2), 0.0, 0.05)
    rustle(tf, 0.8, 0.09, 1200, 5000)

# --- the score: warm and hopeful -> minor loneliness -> major release
Am = ["A3", "C4", "E4"]; F = ["F3", "A3", "C4"]; C = ["C4", "E4", "G4"]; G = ["G3", "B3", "D4"]; Dm = ["D4", "F4", "A4"]
def chord(t0, names, d, kind='pad', level=0.2, **kw):
    fr = [midi(n(x)) for x in names]
    if kind == 'pad': x = pad(fr, d, level=level, **kw)
    else: x = strings_trem(fr, d, level=level, **kw)
    put(ML, MR, t0, x, 0.0, 1.0)
# bright morning (C)
chord(0.0, C + ["C3"], 4.3, 'pad', 0.30, a=1.2, r=0.4, bright=2400)
for tk, nm in [(0.45, "E5"), (0.9, "G5"), (1.35, "C6"), (1.9, "G5"), (2.35, "E5"), (2.8, "G5"), (3.25, "D5")]:
    put(ML, MR, tk, musicbox(midi(n(nm)), 2.0), 0.15, 0.55)
# the lid closes: tension, then minor
chord(3.0, ["F3", "A3", "B3"], 1.2, 'str', 0.12, a=0.8, r=0.3)
chord(4.1, Am, 3.6, 'pad', 0.30, a=1.4, r=1.3, bright=1500)
chord(7.4, F, 3.4, 'pad', 0.30, a=1.4, r=1.2, bright=1500)
chord(10.6, Am + ["A2"], 3.2, 'pad', 0.30, a=1.4, r=1.2, bright=1300)
chord(4.4, ["A2"], 9.0, 'pad', 0.3, a=2.0, r=2.0, bright=500)
chord(5.5, Am, 8.5, 'str', 0.10, a=2.5, r=2.0, rate=6.0)
# slow lonely arpeggio through the days
arp = ["A4", "C5", "E5", "C5", "A4", "E4", "G4", "B4", "D5", "B4"]
for i, nm in enumerate(arp * 2):
    tk = 5.2 + i * 0.62
    if tk > 14.2: break
    put(ML, MR, tk, musicbox(midi(n(nm)) , 1.8), (-1) ** i * 0.25, 0.28 * np.interp(tk, [5, 9, 14.2], [0.8, 1.0, 0.5]))
# acceptance: sun returns, F -> C
chord(14.2, Dm, 2.2, 'pad', 0.30, a=1.0, r=0.6, bright=1900)
chord(16.1, F + ["F2"], 2.0, 'pad', 0.3, a=0.7, r=0.5, bright=2200)
chord(17.4, C + ["C3", "G5"], 3.0, 'pad', 0.36, a=0.9, r=1.5, bright=2900)
chord(17.4, C, 3.0, 'str', 0.12, a=1.2, r=1.6, rate=5.5)
for tk, nm in [(16.2, "A5"), (16.75, "C6"), (17.4, "E6"), (17.95, "G5"), (18.4, "C6"), (19.0, "E6")]:
    put(ML, MR, tk, bell(midi(n(nm)), 3.0), 0.15, 0.17)
    put(ML, MR, tk + 0.02, musicbox(midi(n(nm) - 12), 2.4), -0.15, 0.4)
# final shimmer
for k, nm in enumerate(["G6", "C7", "E6", "G6", "C7"]):
    put(ML, MR, 18.2 + k * 0.28, pluck(midi(n(nm)), 1.5, 0.3), (-1) ** k * 0.4, 0.05)

# ------------------------------------------------------------------ reverb + mix
def make_ir(d=2.8, decay=0.7, seed=3):
    r_ = np.random.default_rng(seed)
    t = tvec(d)
    ir = r_.standard_normal(len(t)) * np.exp(-t / decay)
    ir = lp(ir, 5500, 2)
    ir[:int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
    return ir / np.sqrt(np.sum(ir ** 2)) * 0.9
irL = make_ir(seed=3); irR = make_ir(seed=4)
wetL = signal.fftconvolve(ML, irL)[:N]; wetR = signal.fftconvolve(MR, irR)[:N]
swetL = signal.fftconvolve(SL, irL * 0.6)[:N] * 0.16; swetR = signal.fftconvolve(SR_, irR * 0.6)[:N] * 0.16
mixL = (ML * 0.75 + wetL * 0.6) * 0.85 + SL * 1.0 + swetL + L
mixR = (MR * 0.75 + wetR * 0.6) * 0.85 + SR_ * 1.0 + swetR + R
mixL = hp(mixL, 28, 2); mixR = hp(mixR, 28, 2)
fade = np.ones(N); fi = int(0.4 * SR); fo = int(1.8 * SR)
fade[:fi] = np.linspace(0, 1, fi); fade[-fo:] = np.linspace(1, 0, fo) ** 1.4
mixL *= fade; mixR *= fade
peak = max(np.abs(mixL).max(), np.abs(mixR).max()); g = 0.89 / peak
mixL *= g; mixR *= g
mixL = np.tanh(mixL * 1.15) / np.tanh(1.15); mixR = np.tanh(mixR * 1.15) / np.tanh(1.15)
peak2 = max(np.abs(mixL).max(), np.abs(mixR).max()); mixL *= 0.89 / peak2; mixR *= 0.89 / peak2
out = np.stack([mixL, mixR], axis=1)[:int(20.0 * SR)]
wavfile.write("/home/user/Rayray-Productions/rose_short/rose_mix.wav", SR, (out * 32767).astype(np.int16))
rms = 20 * np.log10(np.sqrt(np.mean(out ** 2)) + 1e-9)
print("peak %.3f  rms %.1f dBFS  len %.2fs clipped %d" % (np.abs(out).max(), rms, len(out) / SR, int((np.abs(out) >= 0.999).sum())))
