# ---- "तीन थैले": a few sound effects, a light bed per place. The reel ends at 71.6 s ----
DUR = 71.6; N = int(DUR * SR)
from scipy import signal
def seg(buf, x, t0, t1, g, pan=0.0, f=.25):
    n = int((t1 - t0) * SR); y = x[:n].copy(); f = min(n // 2, int(f * SR)); y[:f] *= np.linspace(0, 1, f)[:, None] if y.ndim > 1 else np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f); put(buf, y, t0, g, pan)
def nz(n): return G.standard_normal(n)
def norm(x): return x / (np.sqrt(np.mean(x ** 2)) + 1e-9)
def decay_train(n, rate, tau):
    imp = (G.random(n) < rate / SR) * G.uniform(.2, 1, n)
    y = signal.lfilter([1], [1, -np.exp(-1 / (SR * tau))], imp); return y / (np.abs(y).max() + 1e-9)
def walk(buf, t0, t1, rate=.52, g=.2, pan=0.0):
    k = 0
    while t0 + k * rate < t1: put(buf, lp(step(G.uniform(.7, 1.0)), 2500), t0 + k * rate + G.uniform(-.02, .02), g, pan); k += 1
def pluck():                    # a fruit snapped off its stalk
    n = int(.2 * SR); t = T(n); return (norm(bp(nz(n), 1500, 6000)) * np.exp(-t * 60) * .3 + np.sin(2 * np.pi * 260 * t) * np.exp(-t * 30) * .2)
def plop(g=1.0):                # fruit dropped into a cloth bag
    n = int(.25 * SR); t = T(n); return (np.sin(2 * np.pi * (140 - 60 * t) * t) * np.exp(-t * 18) * .4 + norm(bp(nz(n), 400, 2000)) * np.exp(-t * 40) * .1) * g
def squelch():                  # a rotten one
    n = int(.3 * SR); t = T(n); return norm(bp(nz(n), 300, 1800)) * np.exp(-t * 14) * (1 + .5 * np.sin(2 * np.pi * 40 * t)) * .18
def crunch():                   # dry leaves stuffed in
    n = int(.4 * SR); t = T(n); return norm(bp(nz(n), 2000, 9000)) * decay_train(n, 300, .004) * np.sin(np.pi * t / .4) * .3
def clunk():                    # a stone in the bag
    n = int(.25 * SR); t = T(n); return (sum(np.sin(2 * np.pi * f * t) * a * np.exp(-t * d) for f, a, d in [(320, .3, 30), (780, .15, 45)]) + norm(bp(nz(n), 800, 4000)) * np.exp(-t * 80) * .2)
def gateclang():                # an iron gate slammed shut
    n = int(1.4 * SR); t = T(n); return (sum(np.sin(2 * np.pi * f * t) * a * np.exp(-t * d) for f, a, d in [(180, .4, 4), (431, .3, 5), (877, .2, 7), (1533, .1, 9)]) + norm(bp(nz(n), 1000, 6000)) * np.exp(-t * 50) * .4) * .7
def creak(dur=1.2):             # an old gate swinging open
    n = int(dur * SR); t = T(n); f = 220 + 90 * t / dur; return bp(signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * (G.random(n) > .25), 400, 3000) * np.sin(np.pi * t / dur) * .14
def drip():
    n = int(.15 * SR); t = T(n); return np.sin(2 * np.pi * (1400 - 2000 * t) * t) * np.exp(-t * 40) * .15
def hallair(dur):
    n = int(dur * SR); return norm(lp(nz(n), 300)) * .05
def torch(dur):
    n = int(dur * SR); return norm(bp(nz(n), 200, 900)) * .04 + norm(bp(nz(n), 1500, 6000)) * decay_train(n, 18, .003) * .08

S0a, S1a, S4a = 3.6, 12.4, 34.4
sfx = stereo()
walk(sfx, ST(1), S1a, .55, .2, .1)                                                          # the first walks in
for k in range(6): at = 12.8 + k * .62; put(sfx, pluck(), at, .35, -.1); put(sfx, plop(), at + .3, .4, .1)
for k in range(4): put(sfx, squelch(), CUE['sada2'] + k * .45, .4, 0)
for k in range(3): put(sfx, crunch(), CUE['patte3'] + k * .3, .35, .1)
for k in range(3): put(sfx, clunk(), CUE['patthar3'] + k * .35, .45, .1)
walk(sfx, ST(4), 33.2, .55, .22, 0)                                                         # the three walk up to the throne
for i in range(3): put(sfx, gateclang(), 39.25 + i * .5, .45, -.4 + i * .4)                # three gates slam
for k in range(5): put(sfx, lp(step(.6), 1500), 43.8 + k * 1.0, .12, -.2)                 # (a few bites, a few shuffles)
put(sfx, creak(1.0), CUE['darwaza8'] - .2, .5, .3)
sfx = np.tanh(sfx / .8) * .8

amb = stereo()
seg(amb, hallair(ST(1) + .3), 0, ST(1), 1.0, 0, .1); seg(amb, hallair(ST(5) - ST(4) + .3), ST(4), ST(5), 1.0, 0, .1); seg(amb, hallair(DUR - ST(9) + .3), ST(9), DUR, 1.0, 0, .3)
for i in range(7): put(amb, tweet(), ST(1) + .5 + i * 2.2 + G.uniform(0, .6), .18, G.uniform(-.7, .7))   # a few birds in the forest, no more
seg(amb, norm(lp(nz(int((ST(4) - ST(1) + .3) * SR)), 600)) * .03, ST(1), ST(4), 1.0, 0, .2)     # the forest's air
seg(amb, torch(ST(9) - ST(5) + .3), ST(5), ST(9), 1.0, .3, .2)
for i in range(8): put(amb, drip(), ST(5) + 1.2 + i * 2.6, .5, G.uniform(-.5, .5))
amb = amb / (np.sqrt(np.mean(amb ** 2)) + 1e-9) * 10 ** (-36 / 20)
