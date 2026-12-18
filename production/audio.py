"""Garden Line score + SFX, synthesized from nothing (numpy/scipy).

Reads production/cues.json (exported from garden-line.html at 4x) so every
cue lands on the same frame the picture uses. Writes production/out/score.wav.
"""
import json, os
import numpy as np
from scipy.signal import butter, sosfilt, sosfilt_zi, fftconvolve

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True)
cues = json.load(open(os.path.join(HERE, 'cues.json')))
FR = {f['id']: f for f in cues['frames']}
DUR = FR[32]['start'] + FR[32]['dur']
N = int(DUR * SR) + SR
rng = np.random.default_rng(11)
t_all = np.arange(N) / SR

def at(fid, p=0.0):                      # real time of frame fid at progress p
    f = FR[fid]; return f['start'] + f['dur'] * p
S2, S3, S4, S5 = at(7), at(14), at(21), at(27)
BEAT = 60 / 72

music = np.zeros((N, 2)); amb = np.zeros((N, 2)); sfx = np.zeros((N, 2))

def mtof(m): return 440 * 2 ** ((m - 69) / 12)
def pan(x, p):                            # p -1..1, equal power
    a = (p + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1)
def put(bus, t, x, p=0.0):
    i = int(t * SR)
    if i >= N or i + len(x) <= 0: return
    x = pan(x, p) if x.ndim == 1 else x
    j = min(N, i + len(x)); bus[max(i, 0):j] += x[max(0, -i):j - i]
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x, axis=0)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x, axis=0)
def env_ad(n, a, d):
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / d)
def ramp(times, vals):                    # piecewise-linear automation over the whole timeline
    return np.interp(t_all, times, vals)
def ss(a, b, x):
    k = np.clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)

# ---------------------------------------------------------------- instruments
def musicbox(m, v, d=2.6):
    f = mtof(m); n = int(d * SR); t = np.arange(n) / SR
    x = (np.sin(2*np.pi*f*t) * np.exp(-t/(d*.42)) + .30*np.sin(2*np.pi*2*f*t)*np.exp(-t/(d*.2))
         + .10*np.sin(2*np.pi*2.76*f*t)*np.exp(-t/(d*.08)) + .05*np.sin(2*np.pi*5.4*f*t)*np.exp(-t/.05))
    return v * x * np.minimum(1, t / .004)
def celesta(m, v, d=1.8):
    f = mtof(m); n = int(d * SR); t = np.arange(n) / SR
    x = np.sin(2*np.pi*f*t) + .4*np.sin(2*np.pi*4*f*t)*np.exp(-t/.12)
    return v * x * env_ad(n, .003, d * .35)
def saw(f, n, detune=0.0):
    ph = np.cumsum(np.full(n, f * 2 ** (detune / 1200) / SR)); return 2 * (ph % 1) - 1
def pad(ms, d, v, bright=1400):
    n = int(d * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for m in ms:
        for dt in (-7, 0, 7): x += saw(mtof(m), n, dt + rng.uniform(-2, 2))
    x = lp(x, bright, 2) / (len(ms) * 3)
    e = np.minimum(1, t / (d * .35)) * np.minimum(1, (d - t) / (d * .35)); return v * x * e
def strings(ms, d, v, trem=0.0):
    n = int(d * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for m in ms:
        vib = 1 + .004 * np.sin(2*np.pi*5.2*t + rng.uniform(0, 6))
        ph = np.cumsum(mtof(m) * vib / SR); x += lp(2*(ph % 1) - 1, 2200, 2) + .6 * lp(2*((ph*1.003) % 1) - 1, 2200, 2)
    x /= len(ms) * 1.6
    if trem: x *= 1 - trem * (.5 + .5 * np.sin(2*np.pi*7.5*t))
    e = np.minimum(1, t / (d * .3)) * np.minimum(1, (d - t) / (d * .25)); return v * x * e
def bass(m, d, v):
    n = int(d * SR); t = np.arange(n) / SR; f = mtof(m)
    return v * (np.sin(2*np.pi*f*t) + .25*np.sin(2*np.pi*2*f*t)) * env_ad(n, .04, d * .6)
def noise(n): return rng.standard_normal(n)
def harp_gliss(t0, notes, v, step=.06):
    for k, m in enumerate(notes): put(music, t0 + k * step, celesta(m, v * (1 - k / len(notes) * .4), 2.2), -.4 + .8 * k / len(notes))

# ---------------------------------------------------------------- score
MEL = {0:(64,1),1:(67,1),2:(69,2),4:(67,1),5:(64,1),6:(62,2),8:(60,1),9:(62,1),10:(64,1),11:(67,1),12:(64,3),
       16:(69,1),17:(72,1),18:(74,2),20:(72,1),21:(69,1),22:(67,2),24:(64,1),25:(67,1),26:(62,1),27:(64,1),28:(60,4)}
CH = {'C':[48,55,60,64],'Am':[45,52,57,60],'F':[41,48,53,57],'G':[43,50,55,59],'Em':[40,47,52,55],'Dm':[38,45,50,53]}
MAJ = ['C','Am','F','C','Am','F','G','C']; MIN = ['Am','F','C','G','Am','F','Em','Am']

# the single note after the black beat (frame 6 at 80%) — the whole film turns on it
NOTE = at(6, .8)
put(music, NOTE, musicbox(72, .34, 5.0), 0)
put(music, NOTE, celesta(84, .05, 3.0), .2)

b = 0
while True:
    tb = S2 + b * BEAT
    if tb > DUR - 8: break
    lb = b % 32; bar = lb // 4
    sc = 2 if tb < S3 else 3 if tb < S4 else 4 if tb < S5 else 5
    fid = max(f for f in FR if FR[f]['start'] <= tb)
    minor = sc == 4 and fid <= 24
    prog = MIN if minor else MAJ
    mv = {2: .15, 3: .12, 4: .15, 5: .17}[sc]
    if fid == 7: mv = .09
    if fid == 17: mv = .10                      # the hands: melody alone, intimate
    if fid == 29: mv = .07
    if fid == 32 and tb > at(32) + 2: mv = 0
    nt = MEL.get(lb)
    sparse = (fid == 7 and lb % 2) or (minor and lb % 4 == 3)
    if nt and mv and not sparse:
        m = nt[0] + (12 if sc == 5 and fid <= 28 else 0) - (12 if sc == 3 and fid in (15, 16) else 0)
        put(music, tb, musicbox(m, mv, 2.2 + nt[1] * .5), -.15)
        if sc >= 3: put(music, tb + .01, celesta(m + 12, mv * .18), .35)
    if lb % 4 == 0:
        chd = CH[prog[bar]]; d = BEAT * 4 * 1.12
        if fid >= 8 and fid != 17: put(music, tb, pad(chd, d, .05 if sc == 2 else .06), 0)
        if sc >= 3 and fid not in (17, 32): put(music, tb, bass(chd[0] - 12, d, .16), 0)
        if sc >= 3 and fid not in (17,): put(music, tb, strings([m + 12 for m in chd[1:]], d, .045, trem=.35 if sc == 4 else 0), .25)
    b += 1

# swells on the video beats
put(music, at(13, .1), strings([60, 64, 67, 72], FR[13]['dur'] * .95, .09), 0)          # full garden reveal
harp_gliss(at(15, .05), [60, 62, 64, 67, 69, 72, 74, 76, 79, 81], .07)                   # fox hero
harp_gliss(at(20, .3), [81, 79, 76, 74, 72, 69, 67], .05, .08)                           # look back
put(music, at(24, .05), strings([57, 60, 64, 69, 72], FR[24]['dur'] * 1.1, .11), 0)      # doors open
put(music, at(26, 0), strings([60, 64, 67, 72], FR[26]['dur'] * 1.0, .07), 0)            # she steps out, major again
for k, m in enumerate([72, 76, 79, 84, 88]):                                              # final cadence
    put(music, DUR - 7.5 + k * .45, musicbox(m, .14, 4.0), -.3 + k * .15)
put(music, DUR - 7.5, pad(CH['C'] + [74], 6.5, .06, 1100), 0)

# ---------------------------------------------------------------- ambience
def loop_noise(lo, hi, gain_curve, p=0.0, kind='band'):
    x = noise(N)
    x = lp(x, hi, 2) if kind == 'low' else hp(x, lo, 2) if kind == 'high' else bp(x, lo, hi, 2)
    x = x / (np.abs(x).max() + 1e-9) * gain_curve
    return pan(x, p)

e6 = at(6)  # hard cut into silence
rumble_g = ramp([0, .6, e6 - .01, e6, S2, at(8), at(9)], [0, .55, .55, 0, 0, .0, 0])
rumble_g += ramp([0, S2 - .01, S2, at(8, .5), at(9)], [0, 0, .22, .05, 0])
rumble_g *= 1 + .25 * np.sin(2 * np.pi * .23 * t_all)
amb += loop_noise(0, 140, rumble_g, 0, 'low') * .7
# rail clacks during the ordinary ride
for k in range(40):
    tc = .8 + k * 1.15
    if tc > e6 - .2: break
    for dt in (0, .13):
        n = int(.06 * SR); put(sfx, tc + dt, lp(noise(n), 900) * env_ad(n, .001, .015) * .25, -.2)
rain_g = ramp([0, at(22) - .5, at(22, .3), at(24, .4), at(25), DUR], [0, 0, .09, .09, 0, 0])
amb += loop_noise(3000, 0, rain_g, .2, 'high') + loop_noise(600, 2400, rain_g * .4, -.2)
city_g = ramp([0, at(29, .35), at(29, .85), at(31), at(32, .6), DUR], [0, 0, .16, .12, .1, 0])
amb += loop_noise(300, 1400, city_g, -.1)
for k in range(10):                                                                       # distant voices / gulls
    tc = at(29, .55) + k * .9 + rng.uniform(0, .5)
    if tc > DUR - 3: break
    n = int(.25 * SR); tt = np.arange(n) / SR; f0 = rng.uniform(1400, 2200)
    put(sfx, tc, .02 * np.sin(2*np.pi*(f0 - 600*tt/.25)*tt) * env_ad(n, .02, .08), rng.uniform(-.7, .7))

# ---------------------------------------------------------------- foley locked to picture
def chime(t0, notes, v=.12):
    for k, m in enumerate(notes): put(sfx, t0 + k * .42, celesta(m, v, 1.6) + .5 * musicbox(m, v * .5, 1.6), 0)
chime(at(1, .08), [76, 72])                                   # station chime before the doors
def doors(t0, close=True, v=.35):
    n = int(.9 * SR); hiss = hp(noise(n), 2500) * env_ad(n, .05, .35) * .18
    put(sfx, t0, hiss * v * 2, 0)
    if close:
        m = int(.25 * SR); thud = lp(noise(m), 220, 3) * env_ad(m, .002, .06) * 2.2
        put(sfx, t0 + .75, thud * v, 0)
doors(at(1, .45))
n = int(.05 * SR); put(sfx, at(5, .43), hp(noise(n), 1800) * env_ad(n, .001, .008) * .25, .1)   # thumb tap
for k in range(14):                                           # sprout / growth sparkles
    put(sfx, at(7, .15) + k * .17 + rng.uniform(0, .05), celesta(84 + [0, 2, 4, 7, 9][k % 5] + 12 * (k // 7), .025, .8), rng.uniform(-.6, .6))
for fid in (8, 9, 13):
    for k in range(8):
        put(sfx, at(fid, rng.uniform(.1, .9)), celesta(rng.choice([84, 86, 88, 91, 93]), .018, .9), rng.uniform(-.8, .8))
chime(at(21, .15), [75, 71], .09)                             # station chime, minor
for k in range(8):                                            # heartbeat under the trembling hand
    tb = at(22, .05) + k * .62
    for dt, g in ((0, 1), (.16, .6)):
        m = int(.18 * SR); tt = np.arange(m) / SR
        put(sfx, tb + dt, .22 * g * np.sin(2*np.pi*52*tt) * env_ad(m, .005, .06), 0)
doors(at(24, .05), close=False, v=.6)
m = int(3.2 * SR); sw = bp(noise(m), 400, 3500) * ss(0, 2.4, np.arange(m) / SR) * np.exp(-np.maximum(0, np.arange(m) / SR - 2.4) / .4)
put(sfx, at(24, .1), sw * .06, 0)                             # the garden pours out
def horn(t0):
    m = int(3.2 * SR); tt = np.arange(m) / SR; x = lp(saw(98, m) + .7 * saw(147, m), 500, 3)
    put(sfx, t0, .07 * x * np.minimum(1, tt / .4) * np.minimum(1, (3.2 - tt) / .8), -.4)
horn(at(29, .7))
m = int(6 * SR); tt = np.arange(m) / SR
wh = bp(noise(m), 200, 1800) * ss(0, 2.5, tt) * np.exp(-np.maximum(0, tt - 2.5) / 1.2)
put(sfx, at(32, .05), np.stack([wh * .1 * np.clip(1 - tt / 6, 0, 1), wh * .1 * np.clip(tt / 6, 0, 1)], 1) * 3.2, 0)

# ---------------------------------------------------------------- headphones-off: music goes "outside" (F29)
cut = ramp([0, at(29, .3), at(29, .8), at(30, .2), at(30, .95), DUR], [9000, 9000, 320, 320, 9000, 9000])
gain = ramp([0, at(29, .3), at(29, .8), at(30, .1), at(30, .9), DUR], [1, 1, .4, .4, .9, .9])
blk = 2048; zi = None; out = np.zeros_like(music)
for i in range(0, N, blk):
    sos = butter(2, cut[i], 'low', fs=SR, output='sos')
    if zi is None: zi = np.stack([sosfilt_zi(sos)] * 2, -1) * 0
    out[i:i+blk], zi = sosfilt(sos, music[i:i+blk], axis=0, zi=zi)
music = out * gain[:, None]

# ---------------------------------------------------------------- reverb, mix, limiter
def ir(sec, seed):
    r = np.random.default_rng(seed); m = int(sec * SR); tt = np.arange(m) / SR
    return lp(r.standard_normal(m), 6000) * np.exp(-tt / (sec / 6.9)) * .02
wet = np.stack([fftconvolve(music[:, 0] + .3 * sfx[:, 0], ir(2.8, 1))[:N], fftconvolve(music[:, 1] + .3 * sfx[:, 1], ir(2.8, 2))[:N]], 1)
mix = music + .55 * wet + amb + sfx
mix *= ramp([0, DUR - 3, DUR], [1, 1, 0])[:, None]                  # matches the picture fade
mix[int(e6 * SR):int(NOTE * SR) - 50] = 0                            # the silence is part of the score
mix = mix[:int(DUR * SR)]
mix = np.tanh(mix * 1.4) / np.tanh(1.4)
mix *= .89 / np.abs(mix).max()                                       # -1 dBFS
pcm = (np.clip(mix, -1, 1) * 32767).astype('<i2')
clipped = int((np.abs(mix) >= .999).sum())
import wave
with wave.open(os.path.join(OUT, 'score.wav'), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
rms = 20 * np.log10(np.sqrt((mix ** 2).mean()) + 1e-12)
print(f'score.wav {DUR:.2f}s peak {np.abs(mix).max():.3f} rms {rms:.1f} dBFS clipped {clipped}; silence {e6:.2f}-{NOTE:.2f}s')
