# ---- "राजा के तीन सवाल": a few sound effects, a light bed per place. The reel ends at 66.3 s ----
DUR = 66.3; N = int(DUR * SR)
from scipy import signal
def seg(buf, x, t0, t1, g, pan=0.0, f=.25):
    n = int((t1 - t0) * SR); y = x[:n].copy(); f = min(n // 2, int(f * SR)); y[:f] *= np.linspace(0, 1, f)[:, None] if y.ndim > 1 else np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f); put(buf, y, t0, g, pan)
def nz(n): return G.standard_normal(n)
def norm(x): return x / (np.sqrt(np.mean(x ** 2)) + 1e-9)
def decay_train(n, rate, tau):
    imp = (G.random(n) < rate / SR) * G.uniform(.2, 1, n)
    y = signal.lfilter([1], [1, -np.exp(-1 / (SR * tau))], imp); return y / (np.abs(y).max() + 1e-9)
def walk(buf, t0, t1, rate=.55, g=.2, pan=0.0):
    k = 0
    while t0 + k * rate < t1: put(buf, lp(step(G.uniform(.7, 1.0)), 2500), t0 + k * rate + G.uniform(-.02, .02), g, pan); k += 1
def hoe():                      # a hoe biting into soft earth
    n = int(.25 * SR); t = T(n); return norm(bp(nz(n), 200, 1500)) * np.exp(-t * 22) * .35 + np.sin(2 * np.pi * 90 * t) * np.exp(-t * 30) * .2
def bushes(dur=1.2):            # leaves thrashing as someone pushes through
    n = int(dur * SR); t = T(n); return norm(bp(nz(n), 1500, 7000)) * decay_train(n, 220, .01) * np.sin(np.pi * t / dur) * .35
def crackle(dur):
    n = int(dur * SR); return norm(bp(nz(n), 200, 900)) * .05 + norm(bp(nz(n), 1500, 6000)) * decay_train(n, 22, .003) * .1
def pour(dur=1.0):
    n = int(dur * SR); t = T(n); return norm(bp(nz(n), 800, 4000)) * (.7 + .3 * np.sin(2 * np.pi * 9 * t)) * np.sin(np.pi * t / dur) * .12
def hall(dur):
    n = int(dur * SR); t = T(n); return norm(lp(nz(n), 400)) * .05 + bp(signal.sawtooth(2 * np.pi * np.cumsum(150 + 20 * np.sin(2 * np.pi * .9 * t)) / SR), 300, 1600) * (np.clip(np.sin(2 * np.pi * 1.7 * t), 0, 1) ** 2) * .012
S3a, S4a, S6a, S8a, S8b = 21.1, 28.6, 41.6, 53.7, 57.7
sfx = stereo()
walk(sfx, ST(3), S3a, .55, .2, .1)
for k in range(10): put(sfx, hoe(), 22.2 + k * .98, .3, .2)
for k in range(6): put(sfx, hoe(), ST(4) + .2 + k * .55, .32, (-.2, .2)[k % 2])
put(sfx, bushes(1.4), CUE['jhadi4'] - .3, .55, .5); put(sfx, thud(120, .25, .5), 31.0, .35, .3)
put(sfx, pour(1.0), CUE['ghaav5'] - .2, .4, 0)
put(sfx, clink() * .6, S6a + .45, .45, .1)          # the dagger hits the ground
sfx = np.tanh(sfx / .8) * .8

amb = stereo()
seg(amb, hall(ST(3) + .3), 0, ST(3), 1.0, 0, .1)
for a, b in [(ST(3), ST(4)), (ST(7), S8b), (ST(9), DUR)]:   # the jungle by day and at dawn: birds, a little air
    seg(amb, norm(lp(nz(int((b - a + .3) * SR)), 600)) * .03, a, b, 1.0, 0, .2)
    k = 0
    while a + .6 + k * 1.9 < b - .5: put(amb, tweet(), a + .6 + k * 1.9 + G.uniform(0, .5), .16, G.uniform(-.7, .7)); k += 1
for a, b in [(ST(5), ST(6)), (S8b, ST(9))]:   # the night: crickets, the fire
    seg(amb, crickets(b - a + .3), a, b, .9, .3, .15); seg(amb, crackle(b - a + .3), a, b, 1.0, -.2, .15)
seg(amb, crackle(ST(7) - ST(6) + .3) * .4, ST(6), ST(7), .8, -.2, .2)
amb = amb / (np.sqrt(np.mean(amb ** 2)) + 1e-9) * 10 ** (-36 / 20)
