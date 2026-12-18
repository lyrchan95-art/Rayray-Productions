"""Found You (みつけた): score + sound design, synthesized from nothing (numpy/scipy).

Reads cues.json (exported from found-you.html at 4x) so every sound lands on the
frame the picture uses. Writes out/score.wav (150 s, stereo, 44.1 kHz).

Motifs (see script-v1.md):
  tin tap   two dry metallic hits, always with the room silent around them
  bells     two brass bells, Ren's (2350 Hz) and Onigiri's (2520 Hz): a beat apart in shot 25
  theme     music box in the childhood memories, piano now; both together from the reunion to the end
"""
import json, os, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True)
cues = json.load(open(os.path.join(HERE, 'cues.json')))
FR = {f['id']: f for f in cues['frames']}
DUR = FR[32]['start'] + FR[32]['dur']
N = int(DUR * SR) + SR
rng = np.random.default_rng(26)
t_all = np.arange(N) / SR

def at(fid, p=0.0):
    f = FR[fid]; return f['start'] + f['dur'] * p
BEAT = 60 / 66

music = np.zeros((N, 2)); amb = np.zeros((N, 2)); sfx = np.zeros((N, 2))

def mtof(m): return 440 * 2 ** ((m - 69) / 12)
def pan(x, p):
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
def ramp(times, vals): return np.interp(t_all, times, vals)
def noise(n): return rng.standard_normal(n)

# ---------------------------------------------------------------- instruments
def musicbox(m, v, d=2.4):
    f = mtof(m); n = int(d * SR); t = np.arange(n) / SR
    x = (np.sin(2*np.pi*f*t) * np.exp(-t/(d*.42)) + .30*np.sin(2*np.pi*2*f*t)*np.exp(-t/(d*.2))
         + .10*np.sin(2*np.pi*2.76*f*t)*np.exp(-t/(d*.08)) + .05*np.sin(2*np.pi*5.4*f*t)*np.exp(-t/.05))
    return v * x * np.minimum(1, t / .004)
def piano(m, v, d=3.2):
    f = mtof(m); n = int(d * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for h, a in ((1, 1), (2, .45), (3, .22), (4, .12), (5, .06), (6, .03)):
        fh = f * h * np.sqrt(1 + .0004 * h * h); x += a * np.sin(2*np.pi*fh*t) * np.exp(-t * (1.1 + .55 * h) * (330 / max(f, 110)) ** .25)
    x += .5 * np.sin(2*np.pi*f*1.002*t) * np.exp(-t * .9)                    # string beating
    ham = lp(noise(n), 3000) * np.exp(-t / .012) * .08
    return v * (x + ham) * np.minimum(1, t / .003) * np.minimum(1, (d - t) / .3)
def celesta(m, v, d=1.8):
    f = mtof(m); n = int(d * SR); t = np.arange(n) / SR
    return v * (np.sin(2*np.pi*f*t) + .4*np.sin(2*np.pi*4*f*t)*np.exp(-t/.12)) * env_ad(n, .003, d * .35)
def saw(f, n, detune=0.0):
    ph = np.cumsum(np.full(n, f * 2 ** (detune / 1200) / SR)); return 2 * (ph % 1) - 1
def pad(ms, d, v, bright=1300):
    n = int(d * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for m in ms:
        for dt in (-7, 0, 7): x += saw(mtof(m), n, dt + rng.uniform(-2, 2))
    x = lp(x, bright, 2) / (len(ms) * 3)
    return v * x * np.minimum(1, t / (d * .35)) * np.minimum(1, (d - t) / (d * .35))
def strings(ms, d, v, att=.3):
    n = int(d * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for m in ms:
        vib = 1 + .004 * np.sin(2*np.pi*5.2*t + rng.uniform(0, 6))
        ph = np.cumsum(mtof(m) * vib / SR); x += lp(2*(ph % 1) - 1, 2200, 2) + .6 * lp(2*((ph*1.003) % 1) - 1, 2200, 2)
    x /= len(ms) * 1.6
    return v * x * np.minimum(1, t / (d * att)) * np.minimum(1, (d - t) / (d * .25))
def bass(m, d, v):
    n = int(d * SR); t = np.arange(n) / SR; f = mtof(m)
    return v * (np.sin(2*np.pi*f*t) + .25*np.sin(2*np.pi*2*f*t)) * env_ad(n, .04, d * .6)

# ---------------------------------------------------------------- the two motifs
def bell_strike(f0, v, d=1.4):
    n = int(d * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for r, a, dec in ((1, 1, .55), (2.32, .5, .3), (4.25, .3, .16), (6.63, .16, .08)):
        x += a * np.sin(2*np.pi*f0*r*t + rng.uniform(0, 6)) * np.exp(-t / dec)
    return v * x * np.minimum(1, t / .0015)
def jingle(t0, f0, v, p=0.0, far=0.0, hits=3):
    """A small brass bell shaken once: a few quick strikes. far>0 = distant (darker, quieter)."""
    for k in range(hits):
        x = bell_strike(f0 * (1 + rng.uniform(-.004, .004)), v * (1 - k * .28) * rng.uniform(.8, 1))
        if far: x = lp(x, 5200 - 3400 * far, 2) * (1 - .6 * far)
        put(sfx, t0 + k * rng.uniform(.035, .06), x, p)
REN_BELL, CAT_BELL = 2350, 2520
def tap(t0, v=.5, p=0.0, soft=False):
    n = int(.22 * SR); t = np.arange(n) / SR
    click = hp(noise(n), 2500) * np.exp(-t / .004)
    ring = sum(a * np.sin(2*np.pi*f*t) * np.exp(-t / d) for f, a, d in ((1180, .5, .05), (2730, .3, .03), (4310, .2, .02)))
    body = lp(noise(n), 400) * np.exp(-t / .02) * .6
    x = (click * .5 + ring + body) * v
    put(sfx, t0, lp(x, 3500) * .7 if soft else x, p)
def double_tap(fid, ps, v=.5, p=0.0, soft=False):
    for q in ps: tap(at(fid, q), v, p, soft)

# ---------------------------------------------------------------- the theme
MEL = [(0,74,1),(1,76,1),(2,78,2),(4,76,1),(5,74,1),(6,71,2),(8,69,1),(9,71,1),(10,74,1),(11,76,1),(12,74,4),
       (16,78,1),(17,81,1),(18,83,2),(20,81,1),(21,78,1),(22,76,2),(24,74,1),(25,76,1),(26,71,1),(27,69,1),(28,74,4)]
CH = {'D':[50,57,62,66],'Bm':[47,54,59,62],'G':[43,50,55,59],'A':[45,52,57,61],'Em':[40,47,52,55],'F#m':[42,49,54,57]}
PROG = ['D','Bm','G','A','D','Bm','Em','D']
def theme(t0, inst, v, beats=32, oct=0, p=0.0, chords=None, cv=.05, from_beat=0):
    for b, m, l in MEL:
        if from_beat <= b < beats: put(music, t0 + b * BEAT, inst(m + 12 * oct, v, 1.8 + l * .5), p)
    if chords:
        for bar in range(min(8, (beats + 3) // 4)):
            ch = CH[PROG[bar]]; put(music, t0 + bar * 4 * BEAT, chords(ch, 4 * BEAT * 1.1, cv), 0)

def piano_chord(ch, d, v):
    x = np.zeros(int(max(d, 3.2) * SR))
    for k, m in enumerate(ch):
        y = piano(m, v * (1 if k else 1.2), max(d, 3.2)); x[:len(y)] += y
    return x
def pad_chord(ch, d, v): return pad(ch, d, v)

# Scene 1: Tokyo now. No melody: piano chords, far apart, in B minor.
for k, chn in enumerate(['Bm', 'G', 'D', 'A', 'Bm', 'G']):
    tc = 1.2 + k * 4 * BEAT * 1.25
    if tc > at(6, .2) - 3: break
    put(music, tc, piano_chord(CH[chn], 4.5, .045), 0)
put(music, at(4, .45), piano(78, .07, 4), .2)                                          # poster opens
put(music, at(5, .45), celesta(90, .04, 2.0), .3)                                      # the crayon bell

# Scene 2: the streetcar, then the music box remembers (shots 8-11).
put(music, at(7, .3), piano(74, .05, 3), 0); put(music, at(7, .3) + 2 * BEAT, piano(76, .05, 3), 0); put(music, at(7, .3) + 4 * BEAT, piano(78, .06, 4), 0)
mb0 = at(8, .02); nb = int((at(11, .95) - mb0) / BEAT)
theme(mb0, musicbox, .16, beats=nb, chords=pad_chord, cv=.035)
put(music, at(11, .55), pad(CH['Bm'], 4.5, .05), 0)

# Scene 3: the bell. Pad and celesta, then strings as he runs.
for k, chn in enumerate(['Bm', 'G', 'D', 'A', 'Bm', 'G', 'Em', 'A', 'D', 'A']):
    tc = at(14, .3) + k * 4 * BEAT
    if tc > at(19, .7): break
    put(music, tc, pad(CH[chn], 4 * BEAT * 1.15, .07 + .012 * k), 0)
    if tc > at(17):
        for q, m in enumerate(CH[chn][1:] + [CH[chn][1] + 12]): put(music, tc + q * BEAT, celesta(m + 24, .045, 1.4), -.3 + .2 * q)
put(music, at(18, .05), strings([62, 66, 69, 74], (at(19, .5) - at(18, .05)), .11, att=.6), 0)
put(music, at(18, .05), bass(38, 6, .12), 0)

# Scene 4: the shop. Almost nothing, then everything at once.
for k, (b, m, l) in enumerate(MEL[:4]): put(music, at(21, .15) + k * 2 * BEAT, piano(m, .045, 3.5), .1)
for k, m in enumerate([86, 88, 90, 93, 95, 98]): put(music, at(22, .45) + k * .07, celesta(m, .03, 2.2), -.4 + k * .16)
R0 = at(25, .86)                                                                       # two bells, then the reunion
theme(R0, piano, .09, chords=piano_chord, cv=.022)
theme(R0, musicbox, .065, p=.2, from_beat=16)                                            # second half: the child's line joins
for bar in range(8):
    ch = CH[PROG[bar]]; tb = R0 + bar * 4 * BEAT
    put(music, tb, strings([m + 12 for m in ch[1:]], 4 * BEAT * 1.12, .04 + .008 * min(bar, 4)), .15)
    put(music, tb, bass(ch[0] - 12, 4 * BEAT, .09), 0)
put(music, R0 + 28 * BEAT, pad(CH['D'] + [74], 5, .05, 1100), 0)

# ---------------------------------------------------------------- ambience
def loop_noise(lo, hi, gain, p=0.0, kind='band'):
    x = noise(N); x = lp(x, hi) if kind == 'low' else hp(x, lo) if kind == 'high' else bp(x, lo, hi)
    return pan(x / (np.abs(x).max() + 1e-9) * gain, p)
S = lambda fid, p=0: at(fid, p)
rain = ramp([0, .5, S(2), S(2, .2), S(6, .2), S(6, .3), S(7), DUR], [0, .16, .16, .06, .06, 0, 0, 0])
amb += loop_noise(2600, 0, rain, .15, 'high') + loop_noise(500, 2200, rain * .5, -.2)
traffic = ramp([0, .5, S(2, .1), S(2, .3), DUR], [0, .07, .07, 0, 0])
amb += loop_noise(0, 500, traffic, 0, 'low')
room = ramp([0, S(2), S(2, .2), S(6, .2), S(6, .3), S(6, .9), S(7)], [0, 0, .012, .012, 0, 0, 0])
amb += loop_noise(0, 180, room, 0, 'low')
tram = ramp([0, S(7) - .4, S(7, .1), S(7, .9), S(8, .1), DUR], [0, 0, .12, .12, 0, 0])
amb += loop_noise(0, 160, tram * (1 + .3 * np.sin(2*np.pi*.4*t_all)), 0, 'low')
paperroom = ramp([0, S(8), S(8, .1), S(11, .9), S(12), DUR], [0, 0, .008, .008, 0, 0])
amb += loop_noise(1500, 6000, paperroom, 0)
wind = ramp([0, S(12) - .3, S(12, .2), S(13, .9), S(14, .2), DUR], [0, 0, .05, .05, .02, .02])
amb += loop_noise(200, 900, wind * (1 + .6 * np.sin(2*np.pi*.15*t_all)), -.3)
dusk = ramp([0, S(14), S(14, .2), S(19, .8), S(20), DUR], [0, 0, .03, .03, 0, 0])
amb += loop_noise(250, 1200, dusk, .2)
shop = ramp([0, S(19, .8), S(20, .1), S(27, .9), S(28, .1), DUR], [0, 0, .014, .014, 0, 0])
amb += loop_noise(0, 220, shop, 0, 'low')
night = ramp([0, S(28), S(28, .2), DUR - 2, DUR], [0, 0, .028, .028, 0])
amb += loop_noise(200, 1000, night, -.1)

# ---------------------------------------------------------------- foley locked to picture
for k in range(9):                                                                      # crossing chirps (shot 1)
    tc = .6 + k * .55
    if tc > S(1, .95): break
    n = int(.09 * SR); tt = np.arange(n) / SR; f = 2900 if k % 2 else 3400
    put(sfx, tc, .035 * np.sin(2*np.pi*(f + 900*tt/.09)*tt) * env_ad(n, .005, .03), .5)
double_tap(6, (.38, .5), .55)                                                           # shot 6: the room is silent around it
# streetcar: bell and rail clacks
for k in range(2): put(sfx, S(7, .08) + k * .32, bell_strike(1180, .12, 1.2) + bell_strike(1190, .06, 1.2), -.3)
for k in range(8):
    tc = S(7, .15) + k * .55
    for dt in (0, .11):
        n = int(.05 * SR); put(sfx, tc + dt, lp(noise(n), 800) * env_ad(n, .001, .012) * .22, 0)
# shot 8: sparrows, the child taps, paws come running
for k in range(6):
    n = int(.07 * SR); tt = np.arange(n) / SR; f0 = rng.uniform(4200, 5600)
    put(sfx, S(8, .05) + k * .5 + rng.uniform(0, .2), .02 * np.sin(2*np.pi*(f0 - 1500*tt/.07)*tt) * env_ad(n, .003, .02), rng.uniform(-.8, .8))
double_tap(8, (.08, .16), .38, -.25, soft=True)
for k in range(10):
    n = int(.04 * SR); put(sfx, S(8, .3) + k * .2, lp(noise(n), 1400) * env_ad(n, .002, .01) * .14, .5 - k * .07)
jingle(S(8, .5), CAT_BELL, .03, .2)
jingle(S(9, .62), CAT_BELL, .06, .25)                                                   # shot 9: the bell goes on her collar
for k, q in enumerate((.08, .2)):                                                       # shot 10: boxes
    m = int(.3 * SR); put(sfx, S(10, q), lp(noise(m), 260, 3) * env_ad(m, .003, .07) * .5, -.3 + k * .2)
for k in range(7):
    n = int(.035 * SR); put(sfx, S(10, .34) + k * .13, lp(noise(n), 1600) * env_ad(n, .002, .008) * .12, -.2 + k * .12)
jingle(S(10, .5), CAT_BELL, .035, .5, far=.2)
m = int((S(11, 1) - S(11)) * SR); tt = np.arange(m) / SR                                # shot 11: the truck leaves
eng = lp(saw(52, m) + .5 * saw(78, m), 380, 3) * np.minimum(1, tt / .5) * np.clip(1 - tt / (m / SR), 0, 1)
put(sfx, S(11), eng * .05, -.4)
# shots 12-13: wind, a crow, two taps and nothing
for k in range(2):
    n = int(.32 * SR); tt = np.arange(n) / SR
    caw = bp(noise(n), 700, 1700) * (.6 + .4 * np.sin(2*np.pi*28*tt)) * env_ad(n, .02, .12)
    put(sfx, S(13, .55) + k * .45, caw * .1, .6)
double_tap(13, (.18, .28), .45, -.1)
# Scene 3: the bell, off-screen and then closer; footsteps
jingle(S(14, .38), CAT_BELL, .05, .85, far=.8)
jingle(S(14, .62), CAT_BELL, .045, .85, far=.75)
jingle(S(15, .12), CAT_BELL, .06, .5, far=.5)
jingle(S(15, .4), CAT_BELL, .05, .6, far=.55)
for k in range(9):                                                                     # drips after rain
    put(sfx, S(14) + rng.uniform(0, 10), celesta(rng.choice([96, 98, 100]), .01, .5), rng.uniform(-.8, .8))
for k in range(int((S(17) - S(16)) / .63)):                                             # walking (shot 16)
    n = int(.08 * SR); put(sfx, S(16) + k * .63, lp(noise(n), 700) * env_ad(n, .002, .02) * .1, 0)
jingle(S(17, .4), CAT_BELL, .06, .2, far=.35)
jingle(S(17, .7), CAT_BELL, .06, .2, far=.3)
k = 0
while S(18) + k * .314 < S(19, .05):                                                    # running down the stairs + his bell
    tc = S(18) + k * .314
    n = int(.07 * SR); put(sfx, tc, lp(noise(n), 900) * env_ad(n, .002, .02) * .16, 0)
    if k % 2 == 0: jingle(tc + .05, REN_BELL, .03, -.1, hits=2)
    k += 1
jingle(S(18, .4), CAT_BELL, .06, .55, far=.2)
jingle(S(18, .7), CAT_BELL, .06, .55, far=.15)
# Scene 4: clock, knitting, taps, two bells, a purr
k = 0
while S(20) + k * 1.0 < S(28):
    n = int(.03 * SR); put(sfx, S(20) + k, hp(noise(n), 3000) * env_ad(n, .001, .004) * .05, -.4); k += 1
for fid in (20, 23):
    for k in range(8):
        n = int(.02 * SR); put(sfx, S(fid, .05) + k * .37 + rng.uniform(0, .05), hp(noise(n), 4000) * env_ad(n, .001, .003) * .04, .3)
double_tap(24, (.32, .44), .5, 0)
jingle(S(25, .8), CAT_BELL, .1, -.1)
jingle(S(25, .8) + BEAT, REN_BELL, .1, .15)                                             # a beat apart, a slightly different pitch
n = int((S(27, .9) - S(26)) * SR); tt = np.arange(n) / SR
purr = lp(noise(n), 180, 3) * (.55 + .45 * np.sin(2*np.pi*25*tt)) * np.minimum(1, tt / .5) * np.minimum(1, (n / SR - tt) / .8)
put(sfx, S(26), purr * .16, 0)
# Scene 5: lamps, the pen, the pin, the bell, the last bell
for q in (.15, .4, .65):
    n = int(.6 * SR); tt = np.arange(n) / SR
    put(sfx, S(28, q), (hp(noise(n), 2000) * np.exp(-tt / .01) * .1 + .015 * np.sin(2*np.pi*100*tt) * np.exp(-tt / .4)), .3)
for (a, b) in ((.06, .32), (.4, .86)):
    tc = S(29, a)
    while tc < S(29, b):
        n = int(.09 * SR); put(sfx, tc, bp(noise(n), 1500, 6000) * env_ad(n, .01, .04) * .05, .1); tc += rng.uniform(.08, .16)
n = int(.04 * SR); put(sfx, S(30, .55), hp(noise(n), 1500) * env_ad(n, .001, .008) * .25, 0)
jingle(S(31, .58), CAT_BELL, .07, -.3)
jingle(DUR - 2.6, CAT_BELL, .06, 0, hits=1)

# ---------------------------------------------------------------- the silences that make the taps land
duck = ramp([0, S(6, .25), S(6, .32), S(6, .62), S(6, .8),
             S(13, .1), S(13, .16), S(13, .4), S(14, .2),
             S(24), S(24, .2), S(24, .62), S(25, .1), S(25, .5), S(25, .8), DUR],
            [1, 1, 0, 0, 1,
             1, 0, 0, 1,
             1, 0, 0, .7, .7, 1, 1])
music *= duck[:, None]; amb *= (.3 + .7 * duck)[:, None]

# ---------------------------------------------------------------- reverb, mix, limiter
def ir(sec, seed):
    r = np.random.default_rng(seed); m = int(sec * SR); tt = np.arange(m) / SR
    return lp(r.standard_normal(m), 6000) * np.exp(-tt / (sec / 6.9)) * .02
wet = np.stack([fftconvolve(music[:, 0] + .35 * sfx[:, 0], ir(2.6, 1))[:N], fftconvolve(music[:, 1] + .35 * sfx[:, 1], ir(2.6, 2))[:N]], 1)
mix = music + .5 * wet + amb + sfx
mix *= ramp([0, DUR - 3, DUR], [1, 1, 0])[:, None]
mix *= ramp([0, .05, 1.2], [0, .3, 1])[:, None]
mix = mix[:int(DUR * SR)]
mix *= 1.6 / np.abs(mix).max(); mix = np.tanh(mix) / np.tanh(1.6)   # soft saturation: lifts the quiet scenes
mix *= .89 / np.abs(mix).max()
pcm = (np.clip(mix, -1, 1) * 32767).astype('<i2')
with wave.open(os.path.join(OUT, 'score.wav'), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
rms = 20 * np.log10(np.sqrt((mix ** 2).mean()) + 1e-12)
def seg_db(a, b):
    s = mix[int(a * SR):int(b * SR)]; return 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-12)
print(f'score.wav {DUR:.2f}s peak {np.abs(mix).max():.3f} rms {rms:.1f} dBFS')
for sc, (a, b) in enumerate(((0, 28), (28, 60), (60, 92), (92, 128), (128, 150)), 1):
    print(f'  scene {sc} {a:>3}-{b:<3}s  {seg_db(a, b):6.1f} dBFS')
