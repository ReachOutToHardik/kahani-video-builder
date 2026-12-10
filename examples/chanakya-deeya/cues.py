# ---- "चाणक्य का दीया": sound effects and ambience, placed in voiceover seconds. The reel ends at 65.4 s ----
DUR = 65.4; N = int(DUR * SR)
from scipy import signal
def seg(buf, x, t0, t1, g, pan=0.0, f=.25):
    n = int((t1 - t0) * SR); y = x[:n].copy(); f = min(n // 2, int(f * SR)); y[:f] *= np.linspace(0, 1, f)[:, None] if y.ndim > 1 else np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f); put(buf, y, t0, g, pan)
def nz(n): return G.standard_normal(n)
def norm(x): return x / (np.sqrt(np.mean(x ** 2)) + 1e-9)
def decay_train(n, rate, tau):
    imp = (G.random(n) < rate / SR) * G.uniform(.2, 1, n)
    y = signal.lfilter([1], [1, -np.exp(-1 / (SR * tau))], imp); return y / (np.abs(y).max() + 1e-9)
def walk(buf, t0, t1, rate=.52, g=.22, pan=0.0, surf=1.0):
    k = 0
    while t0 + k * rate < t1: put(buf, lp(step(G.uniform(.7, 1.0) * surf), 2500), t0 + k * rate + G.uniform(-.02, .02), g, pan); k += 1
def river(dur):                 # the Ganga against the ghat: a slow wash and small laps
    n = int(dur * SR); t = T(n); x = norm(lp(nz(n), 500)) * (.6 + .4 * np.sin(2 * np.pi * .13 * t)) * .1
    return x + norm(bp(nz(n), 600, 3000)) * decay_train(n, 3, .08) * .06
def frogs(dur):                 # frogs in the reeds, a slow chorus
    n = int(dur * SR); out = np.zeros(n); at = G.uniform(0, .5)
    while at < dur - .3:
        m = int(.18 * SR); tt = T(m); f = G.choice([180, 220, 260]); place(out, signal.square(2 * np.pi * f * tt) * (np.sin(2 * np.pi * 28 * tt) > 0) * np.sin(np.pi * tt / .18) * .04, at); at += G.exponential(.9) + .2
    return bp(out, 150, 1800)
def owl(at_buf, at, g=.2):      # a spotted owlet far off: two hoots
    for i in range(2):
        m = int(.4 * SR); tt = T(m); f = 520 - 60 * tt / .4; put(at_buf, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / .4) ** 2 * .2, at + i * .55, g, -.6)
def crackle(dur):               # a torch: a low roar and pops
    n = int(dur * SR); return norm(bp(nz(n), 200, 900)) * .05 + norm(bp(nz(n), 1500, 6000)) * decay_train(n, 30, .003) * .12
def puff():                     # a lamp blown out: a breath, then the hiss of the wick
    n = int(.7 * SR); t = T(n); return norm(bp(nz(n), 300, 2500)) * np.exp(-((t - .15) / .1) ** 2) * .45 + norm(hp(nz(n), 3000)) * np.exp(-t * 6) * (t > .2) * .05
def flint(g=1.0):               # a flint struck on steel
    n = int(.12 * SR); t = T(n); return (norm(bp(nz(n), 2500, 9000)) * np.exp(-t * 80) * .5 + np.sin(2 * np.pi * 3200 * t) * np.exp(-t * 60) * .2) * g
def catch():                    # the wick catching: a soft whoomp
    n = int(.6 * SR); t = T(n); return norm(lp(nz(n), 600)) * np.sin(np.pi * np.clip(t / .5, 0, 1)) ** 2 * .25
def scratch(dur):               # a stylus scratching letters into a palm leaf
    n = int(dur * SR); t = T(n); return norm(bp(nz(n), 2500, 8000)) * (np.clip(np.sin(2 * np.pi * 3.3 * t) + .3, 0, 1) ** 2) * .06
def gongdoor():                 # heavy gilded doors swinging: a low groan and a deep ring
    n = int(2.0 * SR); t = T(n); f = 70 + 15 * t; groan = bp(signal.sawtooth(2 * np.pi * np.cumsum(f) / SR), 100, 900) * np.sin(np.pi * np.clip(t / 1.4, 0, 1)) * .15
    return groan + sum(np.sin(2 * np.pi * fr * t) * a * np.exp(-t * d) for fr, a, d in [(110, .3, 1.5), (233, .2, 2.0), (466, .1, 3)])
def tbell(f=520):               # a far temple bell
    n = int(2.4 * SR); t = T(n); return sum(np.sin(2 * np.pi * f * r * t) * a * np.exp(-t * d) for r, a, d in [(1, 1, 1.2), (2.4, .5, 2), (4.1, .3, 3), (5.9, .15, 4)]) * .3
def hall(dur):                  # the dream palace: a big room's air, distant court murmur
    n = int(dur * SR); t = T(n); return norm(lp(nz(n), 400)) * .05 + bp(signal.sawtooth(2 * np.pi * np.cumsum(140 + 20 * np.sin(2 * np.pi * .9 * t)) / SR), 300, 1600) * (np.clip(np.sin(2 * np.pi * 2.1 * t), 0, 1) ** 2) * .015

S0a, S1a, S2a, S3a, S6a, S6b, S7a, S8a = 3.3, 10.4, 18.9, 25.9, 39.8, 42.4, 47.1, 53.6
sfx = stereo()
# 0 — the path: steps and spear-butts; inside, the stylus; the lamp blown out
walk(sfx, 0, S0a, .5, .22, 0); walk(sfx, .25, S0a, .52, .16, -.4)
seg(sfx, scratch(CUE['bujha0'] - S0a), S0a, CUE['bujha0'] - .3, .5, .1, .1); put(sfx, puff(), CUE['bujha0'] - .15, .6, 0)
# 1 — dusk steps; the dream: the gold doors
walk(sfx, ST(1), S1a, .55, .2, .2); put(sfx, gongdoor(), CUE['sone1'] - .3, .45, 0); put(sfx, sparkle_sfx(), CUE['sone1'], .18, 0)
# 2 — he stops on the path; inside, the stylus
walk(sfx, ST(2), 16.4, .55, .22, 0); seg(sfx, scratch(ST(3) - S2a), S2a, ST(3), .55, .1, .1)
# 3 — the envoy at the door (a creak of the leaf, steps on the floor); the lamp blown out
put(sfx, lp(step(.8), 1800), 23.6, .3, -.3); put(sfx, lp(step(.7), 1800), 24.2, .28, -.3)
put(sfx, puff(), CUE['phoonk3'] + .05, .7, 0)
# 4 — flint, flint, flint; the wick catches
for i, at in enumerate([CUE['doosra4'] - .2, CUE['doosra4'] + .25, CUE['doosra4'] + .7]): put(sfx, flint(G.uniform(.7, 1)), at, .55, .1)
put(sfx, catch(), CUE['jalaya4'] - .15, .5, .1)
# 5 — the envoy steps forward
put(sfx, lp(step(.8), 1800), CUE['apmaan5'] - .3, .3, -.2)
# 8 — the envoy sits; the stool creaks
put(sfx, whoosh(.3, False), ST(8) + .1, .15, -.2)
sfx = np.tanh(sfx / .8) * .8

amb = stereo()
for a, b in [(0, S0a), (ST(2), S2a), (ST(9), DUR)]:   # outside at night: crickets, frogs, the river, the torches
    seg(amb, crickets(b - a + .3), a, b, 1.0, .3, .1); seg(amb, frogs(b - a + .3), a, b, .9, -.4, .1); seg(amb, river(b - a + .3), a, b, .3, -.2, .1)
for a, b in [(0, S0a), (ST(2), S2a)]: seg(amb, crackle(b - a + .3), a, b, .7, .3, .05)
owl(amb, 1.4, .18); owl(amb, 60.6, .15)
seg(amb, river(S1a - ST(1) + .3) * .8, ST(1), S1a, .3, -.2, .2); 
for i in range(3): put(amb, tweet(), ST(1) + .4 + i * .9, .1, G.uniform(-.6, .6))
put(amb, tbell(480), 8.2, .2, -.6)
seg(amb, hall(ST(2) - S1a + .3), S1a, ST(2), 1.0, 0, .3)
for a, b in [(S0a, ST(1)), (S2a, ST(9))]:   # inside the hut: crickets through the walls, the river softer
    seg(amb, lp(crickets(b - a + .3), 3500), a, b, .55, .3, .1); seg(amb, river(b - a + .3) * .5, a, b, .15, -.3, .1)
amb = amb / (np.sqrt(np.mean(amb ** 2)) + 1e-9) * 10 ** (-35 / 20)
