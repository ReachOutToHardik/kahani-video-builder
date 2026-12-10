# ================= sound kit part 1: synthesis helpers and sound effects (all generated in code) =================
import numpy as np, soundfile as sf, json
from scipy import signal
SR = 44100
import json as _j, os as _os
WARP = _j.load(open('audio/warp.json')) if _os.path.exists('audio/warp.json') else None
def toNew(x):
    if not WARP: return x
    A = WARP['anchors']
    if x <= A[0][0]: return x - A[0][0] + A[0][1]
    for i in range(len(A) - 1):
        if x <= A[i + 1][0]: k = (x - A[i][0]) / (A[i + 1][0] - A[i][0]); return A[i][1] + k * (A[i + 1][1] - A[i][1])
    return x - A[-1][0] + A[-1][1]
DUR = (WARP['new_end'] + 0.6 if WARP else 37.4) + 0.6
N = int(DUR * SR)
rng = np.random.default_rng(3)
def T(n): return np.arange(n) / SR
def env(n, a=.005, d=.2, curve=4):
    t = T(n); e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * curve / max(d, 1e-4)); return e
def place(buf, x, at, g=1.0):
    i = int(toNew(at) * SR); j = min(len(buf), i + len(x))
    if i < 0 or i >= len(buf): return
    buf[i:j] += x[:j - i] * g
def bp(x, lo, hi, order=2):
    b, a = signal.butter(order, [lo / (SR / 2), min(hi / (SR / 2), .99)], 'band'); return signal.lfilter(b, a, x)
def lp(x, f, order=2):
    b, a = signal.butter(order, f / (SR / 2), 'low'); return signal.lfilter(b, a, x)
def hp(x, f, order=2):
    b, a = signal.butter(order, f / (SR / 2), 'high'); return signal.lfilter(b, a, x)

# ---------------- SFX ----------------
def whoosh(dur=.35, up=True):
    n = int(dur * SR); x = rng.standard_normal(n); t = T(n)
    lo, hi = bp(x, 250, 1200), bp(x, 1500, 6000); k = np.linspace(0, 1, n) if up else np.linspace(1, 0, n)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    return (lo * (1 - k) + hi * k) * e * 1.6
def thud(f0=70, dur=.35, g=1):
    n = int(dur * SR); t = T(n); f = f0 * (1 + 1.5 * np.exp(-t * 30))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 12)
    x += lp(rng.standard_normal(n), 900) * np.exp(-t * 40) * .6
    return x * g
def clang(f0=520, dur=1.0):
    n = int(dur * SR); t = T(n); x = np.zeros(n)
    for k, (r, a, d) in enumerate([(1, 1, 5), (2.76, .6, 7), (5.4, .4, 10), (8.9, .25, 14), (1.5, .5, 6)]):
        x += a * np.sin(2 * np.pi * f0 * r * t + k) * np.exp(-t * d)
    x += hp(rng.standard_normal(n), 2000) * np.exp(-t * 60) * .8
    return x * .5 + thud(90, dur, .7)[:n]
def pluck(f, dur=.5, bright=.5):
    n = int(dur * SR); p = int(SR / f); buf = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]; buf[i % p] = bright * buf[i % p] + (1 - bright) * .5 * (buf[i % p] + buf[(i + 1) % p]) * .996 if False else .5 * (buf[i % p] + buf[(i + 1) % p]) * .995
    return out
def chime(f=1760, dur=.8):
    n = int(dur * SR); t = T(n)
    return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.01 * t) + .3 * np.sin(2 * np.pi * f * 3 * t)) * np.exp(-t * 6) * np.minimum(1, t / .003) * .5
def sparkle_sfx():
    out = np.zeros(int(.7 * SR))
    for i, f in enumerate([2093, 2637, 3136, 4186]): place(out, chime(f, .5) * .5, i * .05)
    return out
def tick(): n = int(.04 * SR); t = T(n); return hp(rng.standard_normal(n), 3000) * np.exp(-t * 200) * .8 + np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 150) * .4
def pop(f=600):
    n = int(.12 * SR); t = T(n); fr = f * (1 + 2 * t * 10); return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 40)
def boing(f=220, dur=.5):
    n = int(dur * SR); t = T(n); fr = f * (1 + .35 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 3)) * (1 + t)
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 5) * .6
def tweet():
    out = np.zeros(int(1.2 * SR))
    for i in range(4):
        n = int(.1 * SR); t = T(n); fr = 3200 + 900 * np.sin(2 * np.pi * 30 * t)
        place(out, np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.sin(np.pi * t / .1) * .25, i * .25)
    return out
def scribble(dur=.18):
    n = int(dur * SR); t = T(n); return bp(rng.standard_normal(n), 1500, 6000) * (0.5 + .5 * np.sin(2 * np.pi * 30 * t)) * np.sin(np.pi * t / dur) * .5
def riser(dur=2.8):
    n = int(dur * SR); t = T(n); f = 200 * (2 ** (t / dur * 2.5))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * .3 + bp(rng.standard_normal(n), 800, 5000) * .3 * (t / dur)
    return x * (t / dur) ** 2
def waves(dur):
    n = int(dur * SR); t = T(n); x = lp(rng.standard_normal(n), 700, 2)
    return x * (0.5 + .5 * np.sin(2 * np.pi * t / 4.5) ** 2) * .5
def heartbeat():
    out = np.zeros(int(.8 * SR)); place(out, thud(55, .3, .8), 0); place(out, thud(50, .3, .6), .22); return out





# ================= timing from web/timing.js, stereo placement, more sound effects =================
import re
from scipy.signal import fftconvolve
SENT = json.loads(re.search(r'SENT = (\[.*\]);', open('web/timing.js', encoding='utf-8').read()).group(1))
CUE = json.loads(re.search(r'CUE = (\{.*\});', open('web/timing.js', encoding='utf-8').read()).group(1))
LEAD = .12
def ST(i): return 0 if i == 0 else SENT[i][0] - LEAD
def EN(i): return SENT[i][1] + 2.4 if i == len(SENT) - 1 else ST(i + 1)
DUR = EN(len(SENT) - 1); N = int(DUR * SR)
G = np.random.default_rng(33)
def stereo(): return np.zeros((N, 2))
def put(buf, x, at, g=1.0, pan=0.0):
    i = int(at * SR)
    if i < 0 or i >= N: return
    j = min(N, i + len(x)); a = (pan + 1) * np.pi / 4
    buf[i:j, 0] += x[:j - i] * g * np.cos(a); buf[i:j, 1] += x[:j - i] * g * np.sin(a)
def clink():
    n = int(.5 * SR); t = T(n); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) * a for f, d, a in [(2600, 9, .5), (4100, 14, .3), (6200, 20, .2)]) * .5
def coin_sfx():
    out = np.zeros(int(.6 * SR)); place(out, clink() * .8, 0); place(out, clink() * .5, .09); place(out, clink() * .3, .16); return out
def ding():
    n = int(1.4 * SR); t = T(n); return (np.sin(2 * np.pi * 1318 * t) + .4 * np.sin(2 * np.pi * 2636 * t) + .2 * np.sin(2 * np.pi * 3950 * t)) * np.exp(-t * 3) * np.minimum(1, t / .002) * .4
def step(g=1.0):
    n = int(.12 * SR); t = T(n); return (lp(G.standard_normal(n), 900) * np.exp(-t * 45) + np.sin(2 * np.pi * 90 * t) * np.exp(-t * 30) * .5) * g
def stamp_hit():
    n = int(.35 * SR); t = T(n); return thud(80, .35, 1.0)[:n] + hp(G.standard_normal(n), 1200) * np.exp(-t * 50) * .5
def scan_hum(dur):
    n = int(dur * SR); t = T(n); return (np.sin(2 * np.pi * (440 + 220 * t / dur) * t) * .15 + bp(G.standard_normal(n), 3000, 8000) * .05) * np.minimum(1, t / .2) * np.minimum(1, (dur - t) / .2)
def alarm():
    out = np.zeros(int(.9 * SR))
    for k in range(3): n = int(.16 * SR); t = T(n); place(out, np.sin(2 * np.pi * 880 * t) * np.exp(-t * 6) * .5, k * .25)
    return out
def keys(dur):
    out = np.zeros(int(dur * SR))
    for k in range(int(dur * 9)): n = int(.03 * SR); t = T(n); place(out, bp(G.standard_normal(n), 2000, 7000) * np.exp(-t * 120) * G.uniform(.4, 1), k / 9 + G.uniform(0, .04))
    return out
def murmur(dur):
    n = int(dur * SR); t = T(n); x = np.zeros(n)
    for k in range(6):
        src = signal.sawtooth(2 * np.pi * np.cumsum(140 + 60 * k + 30 * np.sin(2 * np.pi * (.7 + k * .3) * t)) / SR)
        x += bp(src, 500, 1800) * (np.clip(np.sin(2 * np.pi * (2.5 + k * .4) * t + k), 0, 1) ** 2)
    return lp(x, 2500) * .08 * np.minimum(1, t / .4) * np.minimum(1, (dur - t) / .4)
def crickets(dur):
    n = int(dur * SR); t = T(n); return np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 28 * t) > .3) * (np.sin(2 * np.pi * 1.7 * t) > 0) * .05

