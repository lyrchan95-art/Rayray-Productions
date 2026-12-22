"""Pair Programming with Mika: 45 s score + foley, synthesized with numpy/scipy. Timings match mika.html.
usage: python3 audio.py  ->  out/score.wav"""
import numpy as np, os
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile

SR = 48000; DUR = 45.0; N = int(SR*DUR)
rng = np.random.default_rng(3)
music = np.zeros((2, N)); fx = np.zeros((2, N))

def add(bus, sig, t0, gain=1.0, pan=0.0):
    i = int(t0*SR)
    if i >= N: return
    sig = sig[:N-i]; l, r = np.cos((pan+1)*np.pi/4), np.sin((pan+1)*np.pi/4)
    bus[0, i:i+len(sig)] += sig*gain*l*1.41; bus[1, i:i+len(sig)] += sig*gain*r*1.41
def tt(d): return np.arange(int(d*SR))/SR
def filt(x, f, kind): return sosfilt(butter(2, f, kind, fs=SR, output='sos'), x)
def noise(t): return rng.standard_normal(len(t))
def nf(n): return 440*2**((n-69)/12)
def soft(s, ms=3):
    k = int(ms*SR/1000); s[:k] *= np.linspace(0, 1, k); s[-k:] *= np.linspace(1, 0, k); return s

# ---------------- instruments
def marimba(n, d=.6):
    t = tt(d); f = nf(n)
    return soft(np.sin(2*np.pi*f*t)*np.exp(-t*7) + .35*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*18))
def bass(n, d=.4):
    t = tt(d); f = nf(n)
    return soft((np.sin(2*np.pi*f*t) + .35*np.sin(4*np.pi*f*t))*np.exp(-t*4.5))
def square(n, d=.18, duty=.5):
    t = tt(d); s = np.where((t*nf(n)) % 1 < duty, 1.0, -1.0)
    return soft(filt(s, 6000, 'low')*np.exp(-t*5))
def pad(notes, t0, d, g):
    t = tt(d); s = sum(np.sin(2*np.pi*nf(n)*(1+k)*t) for n in notes for k in (0, .003))
    env = np.minimum(1, t/.6)*np.clip((d-t)/.6, 0, 1); add(music, s*env/(2*len(notes)), t0, g)
def kick():
    t = tt(.25); return soft(np.sin(2*np.pi*np.cumsum(50+90*np.exp(-t*35))/SR)*np.exp(-t*16), 1)
def snare():
    t = tt(.18); return soft(filt(noise(t), [900, 7000], 'band')*np.exp(-t*28), 1)
def hat():
    t = tt(.05); return soft(filt(noise(t), 7000, 'high')*np.exp(-t*90), 1)

# ---------------- foley
def click(g, t0, pan=0):
    t = tt(.03); add(fx, soft(filt(noise(t), [1500, 8000], 'band')*np.exp(-t*220), 1), t0, g, pan)
def thunk(t0, g=.5, f=150):
    t = tt(.3); add(fx, soft(np.sin(2*np.pi*f*t)*np.exp(-t*22) + .4*filt(noise(t), 3000, 'low')*np.exp(-t*40), 1), t0, g)
def meow(t0, d=.6, f0=520, g=.3, pan=0):
    t = tt(d); u = t/d
    f = f0*(1 + .45*np.sin(np.pi*np.clip(u*1.15, 0, 1)) - .18*u)*(1+.012*np.sin(2*np.pi*7*t))
    ph = 2*np.pi*np.cumsum(f)/SR
    src = sum(np.sin(k*ph)/k for k in range(1, 14))
    a = filt(src, [700, 1400], 'band'); b = filt(src, [2000, 3400], 'band')
    mix_ = a*(.5+.5*np.sin(np.pi*u)) + b*.55*(1-u*.7)
    add(fx, soft(mix_*np.sin(np.pi*u)**.6, 8), t0, g, pan)
def purr(t0, d, g=.3):
    t = tt(d); s = filt(noise(t), [40, 420], 'band')*(.5+.5*np.sin(2*np.pi*26*t))**3*(.7+.3*np.sin(2*np.pi*1.1*t))
    add(fx, soft(s, 80), t0, g)
def whoosh(t0, d=.45, g=.22, p0=-.8):
    t = tt(d); s = filt(noise(t), [300, 3500], 'band')*np.sin(np.pi*t/d)**2
    k = len(s)//2; add(fx, soft(s[:k].copy()), t0, g, p0); add(fx, soft(s[k:].copy()), t0+k/SR, g, -p0)
def smash(t0, g=.4, pan=0):
    t = tt(.6); s = filt(noise(t), 2500, 'high')*np.exp(-t*14)
    for f in rng.uniform(1800, 5200, 6): s += .25*np.sin(2*np.pi*f*t)*np.exp(-t*rng.uniform(9, 22))
    add(fx, soft(s, 1), t0, g, pan)
def beep(t0, n, d=.12, g=.12): add(fx, square(n, d), t0, g)

# ---------------- cue 1 (0-8): busy coding groove, C major, 120 bpm
B = .5
def groove(t0, t1, chords, mel, g=1.0, drums=True):
    k = 0
    while t0 + k*B < t1 - .01:
        t = t0 + k*B; ch = chords[(k//4) % len(chords)]
        add(music, bass(ch[0]-24), t, .26*g)
        for j in (0, 1):
            tj = t + j*B/2
            if tj < t1:
                m = mel[(k*2+j) % len(mel)]
                if m: add(music, marimba(m), tj, .17*g, .25 if j else -.25)
                if drums: add(music, hat(), tj, .05*g, .3)
        if drums:
            if k % 2 == 0: add(music, kick(), t, .4*g)
            else: add(music, snare(), t, .14*g)
        k += 1
CH = [(60, 64, 67), (57, 60, 64), (65, 69, 72), (67, 71, 74)]
groove(0, 5.6, CH, [76, 79, 0, 76, 74, 0, 72, 74, 76, 0, 79, 81, 0, 79, 76, 0])
for c in CH[:3]: pad(c, CH.index(c)*2.0, 2.2, .1)
for k in range(90): click(.13*rng.uniform(.6, 1), .15 + k*.058 + rng.uniform(0, .02), rng.uniform(-.4, .4))
beep(4.3, 84); beep(4.42, 91); thunk(5.25, .35, 190)                 # fix applied, compile
# leap: riser, then everything stops
t = tt(1.45); f = 300*2**(t/1.45*2); add(fx, soft(np.sin(2*np.pi*np.cumsum(f)/SR)*(t/1.45)**2, 20), 5.6, .09)
meow(5.75, .7, 560, .34, -.3); whoosh(6.0, .9, .18)
thunk(7.02, .8, 90); smash(7.02, .16)
for k in range(40): click(.3, 7.02 + rng.uniform(0, .6)**2*1.2, rng.uniform(-.7, .7))
# error (J-cut: the buzz starts a frame or two before the picture)
for dt in (0, .24):
    add(fx, square(45, .2, .3) + square(46, .2, .3), 7.93+dt, .2)
purr(8.2, 4.8, .32)
for k in range(30): add(fx, square(96, .025), 8.3 + k*.066, .03)
# cue 2 (8.6-18): sneaky pizzicato, A minor
for k, n in enumerate([45, 0, 52, 0, 48, 0, 52, 0, 45, 0, 52, 0, 51, 52, 0, 0]*2):
    t0 = 9.0 + k*.29
    if n and t0 < 18: add(music, bass(n, .3), t0, .3); add(music, marimba(n+24, .25), t0, .08, -.2)
for k in range(22): click(.22, 10.6 + k*.107, .2)                    # backspace
for k in range(13): click(.45, 13.05 + k*.118)
meow(14.7, .45, 620, .22, .2); whoosh(15.1, 1.4, .1, -.2); thunk(16.8, .2, 130); meow(17.35, .5, 430, .2, .6)
# crash zoom
whoosh(18.45, .35, .3, 0); thunk(18.75, .7, 70); beep(18.8, 72, .3, .12)
groove(19.0, 21.0, [(58, 62, 65)], [70, 0, 74, 0, 77, 0, 82, 0], .8, False)
# decoy: tiptoe then a comic falling two-note
whoosh(21.0, .5, .12, .9)
for k in range(5): add(music, marimba(72+k, .2), 21.5+k*.22, .14)
add(music, bass(46, .5), 22.75, .3); add(music, bass(40, .7), 23.05, .34)
# cue 3 (23.6-28): scope creep, the loop keeps gaining parts
groove(23.6, 25.6, CH, [72, 0, 76, 0, 79, 0, 76, 0], .65, False)
groove(25.6, 28.0, CH[1:], [81, 79, 76, 79, 81, 84, 81, 79], .8, True)
meow(24.0, .35, 700, .2, -.6); thunk(24.55, .35, 120)
for k in range(17): click(.35, 25.2 + k*.16 + rng.uniform(0, .05), .5)
# montage (28-35.4): double time
whoosh(28.35, 1.2, .3, -.9)
CH2 = [(62, 65, 69), (63, 67, 70), (64, 68, 71), (65, 69, 72)]
B = .34
groove(28.0, 34.6, CH2, [86, 85, 84, 83, 82, 81, 80, 79, 81, 82, 83, 84, 85, 86, 88, 89], .85)
B = .5
meow(30.15, .5, 760, .2); whoosh(31.45, .7, .34, -.9); meow(31.5, .4, 820, .24, -.4)
# slow motion: low swell, pens, crash
t = tt(2.6); add(fx, soft((np.sin(2*np.pi*55*t)+.5*np.sin(2*np.pi*82.5*t))*np.sin(np.pi*t/2.6), 40), 32.7, .2)
meow(33.0, 1.3, 260, .18)
smash(34.55, .5, .2); thunk(34.55, .7, 80)
for k in range(9): click(.55, 34.7 + rng.uniform(0, .7), rng.uniform(-.8, .8))
# deadpan (35.4-38): near silence
for k in range(14): click(.35*(1-k/16), 36.0 + k*.11 + k*k*.002, -.6)   # the last pen rolls
thunk(37.55, .25, 300)
# cue 4 (38-45): chiptune launch
for k, n in enumerate([60, 64, 67, 72, 76, 79]): add(music, square(n, .2), 38.25+k*.14, .09, -.3+k*.12)
whoosh(39.5, .35, .14, 0); thunk(39.95, .9, 75); smash(39.96, .12); beep(40.02, 84, .1); beep(40.12, 96, .25)
lead = [72, 76, 79, 76, 81, 79, 76, 0, 74, 77, 81, 77, 83, 81, 79, 0]
k = 0
while 40.6 + k*.15 < 43.0:
    t0 = 40.6 + k*.15
    if lead[k % 16]: add(music, square(lead[k % 16], .14, .25), t0, .1)
    if k % 2 == 0: add(music, square(48 if (k//8) % 2 == 0 else 53, .2), t0, .09); add(music, kick() if k % 4 == 0 else snare(), t0, .26 if k % 4 == 0 else .1)
    k += 1
for i in range(4):
    th = 40.6 + .25 + i*.5; beep(th, 79+i*2, .1, .1); beep(th+.07, 91+i*2, .16, .1); smash(th+.34, .22, -.2+i*.2)
for k, n in enumerate([72, 76, 79, 84]): add(music, marimba(n, 1.4), 43.05+k*.1, .24)
pad((60, 64, 67, 72), 43.0, 2.0, .22); add(music, bass(36, 1.2), 43.35, .35)
meow(43.75, .55, 600, .3); purr(44.0, 1.0, .3)

# ---------------- master
ir_t = tt(1.1); ir = rng.standard_normal((2, len(ir_t)))*np.exp(-ir_t*5.5)
mix = music + fx*.85
for c in range(2): mix[c] += fftconvolve(mix[c], ir[c])[:N]*.012
fade = np.clip((DUR-np.arange(N)/SR)/.6, 0, 1); mix *= fade
out = mix/np.percentile(np.abs(mix), 99.9); out = np.tanh(out*.9); out = out/np.max(np.abs(out))*.89
os.makedirs('out', exist_ok=True)
wavfile.write('out/score.wav', SR, (out.T*32767).astype(np.int16))
print(f'peak {np.max(np.abs(out)):.3f}')
for a, b in [(0, 5.6), (5.6, 8), (8, 18), (18, 28), (28, 35.4), (35.4, 38), (38, 45)]:
    s = out[:, int(a*SR):int(b*SR)]; print(f'  {a:>4}-{b:<4} {20*np.log10(np.sqrt(np.mean(s**2))+1e-9):.1f} dBFS')
