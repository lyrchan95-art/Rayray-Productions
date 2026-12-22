"""One String: 20 s score, synthesized with numpy/scipy. Timings match one-string.html (real seconds).
usage: python3 audio.py  ->  out/score.wav"""
import numpy as np, os
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile

SR = 48000; DUR = 20.0; N = int(SR * DUR)
rng = np.random.default_rng(7)
mix = np.zeros((2, N))

def add(sig, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR); sig = sig[:max(0, N - i)]
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    mix[0, i:i + len(sig)] += sig * gain * l * 1.41; mix[1, i:i + len(sig)] += sig * gain * r * 1.41

def tt(d): return np.arange(int(d * SR)) / SR
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def hp(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)
def nf(n): return 440 * 2 ** ((n - 69) / 12)   # midi -> Hz

def musicbox(f, d=2.6):
    t = tt(d)
    s = np.sin(2*np.pi*f*t)*np.exp(-t*2.2) + .35*np.sin(2*np.pi*f*3.01*t)*np.exp(-t*5) + .18*np.sin(2*np.pi*f*5.43*t)*np.exp(-t*11)
    s[:int(.002*SR)] *= np.linspace(0, 1, int(.002*SR)); return s
def celesta(f, d=2.2):
    t = tt(d)
    s = np.sin(2*np.pi*f*t)*np.exp(-t*2.8) + .3*np.sin(2*np.pi*f*4*t)*np.exp(-t*7) + .1*np.sin(2*np.pi*f*2*t)*np.exp(-t*4)
    s[:96] *= np.linspace(0, 1, 96); return s
def piano(f, d=3.5):
    t = tt(d); s = np.zeros_like(t)
    for k in range(1, 8):
        fk = f*k*np.sqrt(1 + .0004*k*k); s += np.sin(2*np.pi*fk*t) * np.exp(-t*(.9 + k*.55)) / k**1.2
    s += .2*lp(rng.standard_normal(len(t)), 2500)*np.exp(-t*60)
    s[:48] *= np.linspace(0, 1, 48); return s
def pad(notes, t0, t1, gain, a=1.2, r=1.5, bright=1800):
    d = t1 - t0 + r; t = tt(d); s = np.zeros_like(t)
    for n in notes:
        f = nf(n)
        for det in (-.12, 0, .12):
            ph = rng.random()*6.28
            s += np.sin(2*np.pi*f*2**(det/12)*t + ph) + .3*np.sin(2*np.pi*2*f*2**(det/12)*t + ph)
    env = np.minimum(1, t/a) * np.clip((d - t)/r, 0, 1)
    add(lp(s*env, bright) / (len(notes)*3), t0, gain)
def strings(notes, t0, t1, gain, a=1.5, r=1.4):
    d = t1 - t0 + r; t = tt(d); s = np.zeros_like(t)
    for n in notes:
        f = nf(n); vib = .004*np.sin(2*np.pi*5.2*t)
        saw = sum(np.sin(2*np.pi*k*f*(1+vib)*t)/k for k in range(1, 9))
        s += saw
    env = np.minimum(1, t/a)**1.5 * np.clip((d - t)/r, 0, 1)
    add(lp(s*env, 2600)/(len(notes)*2), t0, gain)
def pluck(f, d=2.5):   # Karplus-Strong
    n = int(d*SR); p = int(SR/f); buf = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]; buf[i % p] = .5*(buf[i % p] + buf[(i+1) % p])*.996
    return lp(out, 5000)
def whisper(t0, d, pan):
    t = tt(d); s = bp(rng.standard_normal(len(t)), 1800, 6500)
    syl = np.clip(np.sin(2*np.pi*rng.uniform(5, 7)*t + rng.random()*6), 0, 1)**2
    add(s*syl*np.sin(np.pi*t/d)**.5, t0, .05, pan)
def knock(t0, g=.35):
    t = tt(.25); s = np.sin(2*np.pi*520*t)*np.exp(-t*38) + .5*bp(rng.standard_normal(len(t)), 900, 4000)*np.exp(-t*80)
    add(s, t0, g, .3)

# ---------------------------------------------------------------- shot 1: the bunk bed (0-4.5)
pad([53, 57, 60, 65], 0.0, 4.6, .38)                        # F major, warm
for i, (n, t0) in enumerate([(81, .7), (84, 1.08), (77, 1.46), (79, 1.84), (81, 2.4), (79, 3.15), (77, 3.55)]):
    add(musicbox(nf(n)), t0, .23 - (.04 if i == 6 else 0), .15)
for i in range(11):
    whisper(.6 + i*.33, rng.uniform(.25, .45), -.3 + .06*i)
# ---------------------------------------------------------------- shot 2: moving away (4.5-8.5)
pad([50, 53, 57], 4.4, 8.6, .34, a=1.4)                      # D minor
for n, t0 in [(69, 4.9), (65, 5.8), (62, 6.7), (60, 7.6)]:
    add(piano(nf(n)), t0, .22, -.1)
t = tt(3.4); f = 330*2**(np.clip((t)/3.4, 0, 1)*1.4); ph = 2*np.pi*np.cumsum(f)/SR
add(np.sin(ph)*np.sin(np.pi*t/3.4)**2*(1+.2*np.sin(2*np.pi*5*t)), 4.9, .035, .2)   # the string stretching
# ---------------------------------------------------------------- shot 3: distance (8.5-12.5)
pad([46, 50, 53], 8.3, 12.6, .3, bright=1200)              # Bb, darker
for n, t0 in [(74, 9.3), (69, 10.6), (65, 11.9)]:
    add(piano(nf(n), 4), t0, .17, .1)
# rain 8.3-19
t = tt(11.7); rain = hp(rng.standard_normal(len(t)), 1500)*.5 + lp(rng.standard_normal(len(t)), 900)*.6
drops = np.zeros(len(t)); idx = rng.integers(0, len(t)-400, 900);
for i in idx: drops[i:i+300] += rng.uniform(.2, 1)*np.exp(-np.arange(300)/40)*np.sin(np.arange(300)*rng.uniform(.3, .9))
renv = np.clip(t/1.0, 0, 1)*np.clip((10.7 - t)/2.2, 0, 1)
for ch, pan in ((0, -.6), (1, .6)):
    add((rain + bp(drops, 1200, 7000)*.6)*renv*(1 + .1*np.sin(t*1.3 + ch)), 8.3, .055, pan)
# ---------------------------------------------------------------- shot 4: the tug (12.5-16)
pad([48, 52, 55], 12.4, 16.9, .3)                          # C, waiting
add(pluck(nf(57)), 13.5, .55, -.15)                          # A3: her tug
for i, n in enumerate([65, 69, 72, 77, 81, 84]):
    add(celesta(nf(n)), 13.62 + i*.31, .17 + .015*i, -.3 + .12*i)   # light climbing the string
knock(15.5)                                                  # the cup jumps on the shelf
# ---------------------------------------------------------------- shot 5: she pulls back (16-20)
add(pluck(nf(64)), 16.9, .55, .15)                           # E4: the answer
for i, n in enumerate([84, 81, 77, 72, 69, 65]):
    add(celesta(nf(n)), 17.02 + i*.28, .18, .3 - .12*i)
pad([41, 53, 57, 60, 65], 16.8, 20.0, .6, a=1.6, r=.9, bright=2400)
strings([65, 69, 72], 17.2, 20.0, .22, a=1.6, r=.8)
for n, t0 in [(81, 18.45), (84, 18.8), (89, 19.15)]:
    add(musicbox(nf(n)), t0, .2, 0)

# ---------------------------------------------------------------- master
ir_t = tt(2.4); ir = rng.standard_normal((2, len(ir_t)))*np.exp(-ir_t*2.6); ir[:, 0] = 1
wet = np.stack([fftconvolve(mix[k], ir[k])[:N] for k in range(2)])
out = mix*.8 + wet*.045
fo = np.clip((DUR - np.arange(N)/SR)/.7, 0, 1); fi = np.clip(np.arange(N)/SR/.25, 0, 1); out *= fo*fi
out = out/np.max(np.abs(out))*1.15; out = np.tanh(out); out = out/np.max(np.abs(out))*.89
os.makedirs('out', exist_ok=True)
wavfile.write('out/score.wav', SR, (out.T*32767).astype(np.int16))
rms = 20*np.log10(np.sqrt(np.mean(out**2)))
print(f'peak {np.max(np.abs(out)):.3f}  rms {rms:.1f} dBFS')
for a, b in [(0, 4.5), (4.5, 8.5), (8.5, 12.5), (12.5, 16), (16, 20)]:
    seg = out[:, int(a*SR):int(b*SR)]; print(f'  {a:>4}-{b:<4} {20*np.log10(np.sqrt(np.mean(seg**2))+1e-9):.1f} dBFS')
