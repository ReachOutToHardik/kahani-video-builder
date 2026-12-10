# ---- "नमक और झील": a calm, airy forest. Layered effects, panned and filtered by distance, the lake with an open reverb.
#      The reel ends (fade to black) at 63.7 s ----
DUR = 63.7; N = int(DUR * SR)
from scipy import signal
def seg(buf, x, t0, t1, g, pan=0.0, f=.25):
    n = int((t1 - t0) * SR); y = x[:n].copy(); f = min(n // 2, int(f * SR)); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f); put(buf, y, t0, g, pan)
def nz(n): return G.standard_normal(n)
def norm(x): return x / (np.sqrt(np.mean(x ** 2)) + 1e-9)
def env_ar(n, a, r): t = T(n); d = n / SR; return np.minimum(1, t / max(a, 1e-3)) * np.minimum(1, (d - t) / max(r, 1e-3))
def decay_train(n, rate, tau):
    imp = (G.random(n) < rate / SR) * G.uniform(.2, 1, n)
    y = signal.lfilter([1], [1, -np.exp(-1 / (SR * tau))], imp); return y / (np.abs(y).max() + 1e-9)
def field_reverb(x, size=1.4, wet=.35):      # open air over water: a long, soft, sparse tail
    n = int(size * SR); t = T(n); ir = nz(n) * np.exp(-t * 3.0 / size) * (G.random(n) < .25); ir = lp(ir, 4000); ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
    return x + signal.fftconvolve(x, ir)[:len(x)] * wet

# ---- water ----
def plip(f0=900, g=1.0):         # one small drop into water: a rising bubble tone plus a tiny splash
    n = int(.09 * SR); t = T(n); f = f0 * (1 + 2.5 * t / .09)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 45) * .5 + norm(bp(nz(n), 2000, 8000)) * np.exp(-t * 90) * .15) * g
def salt_rain(dur, rate=55, f=(700, 1600)):   # a fistful of grains hitting the water: a short shower of tiny plips
    out = np.zeros(int((dur + .12) * SR))
    for _ in range(int(dur * rate)): place(out, plip(G.uniform(*f), G.uniform(.15, .5)), G.uniform(0, dur) * G.uniform(.3, 1))
    return out + norm(bp(nz(len(out)), 3000, 9000)) * decay_train(len(out), 200, .002) * .05
def lap(dur):                    # the lake lapping softly at the stone steps
    n = int(dur * SR); t = T(n); sw = (.5 + .5 * np.sin(2 * np.pi * t / 3.1)) ** 2 * (.6 + .4 * np.sin(2 * np.pi * t / 7.3 + 1))
    x = norm(bp(nz(n), 250, 1800)) * sw * .08 + norm(bp(nz(n), 1500, 5000)) * decay_train(n, 25, .01) * sw * .03
    return x
def scoop():                     # cupped hands into the water, then lifting out with trickles
    n = int(.9 * SR); t = T(n); x = norm(bp(nz(n), 300, 2500)) * np.exp(-t * 9) * np.minimum(1, t / .03) * .3
    for k in range(12): place(x, plip(G.uniform(1200, 2600), G.uniform(.1, .3)), .35 + k * .04 + G.uniform(0, .03))
    return x
def pour(dur=.6):                # water poured into a glass, the pitch rising as it fills
    n = int(dur * SR); t = T(n); f = 500 + 900 * t / dur
    ring = np.sin(2 * np.pi * np.cumsum(f) / SR) * .05 * (G.random(n) < .5)
    return (norm(bp(nz(n), 600, 5000)) * .15 + bp(ring, 400, 3000)) * env_ar(n, .04, .12)
def stir(dur):                   # a finger swirling in a glass: soft swish and a faint ring
    n = int(dur * SR); t = T(n); sw = .5 + .5 * np.sin(2 * np.pi * 2.9 * t)
    return (norm(bp(nz(n), 900, 4000)) * sw * .06 + np.sin(2 * np.pi * 2350 * t) * .01) * env_ar(n, .1, .2)
def glass_set(): x = clink() * .35; n = int(.08 * SR); x[:n] += np.sin(2 * np.pi * 160 * T(n)) * np.exp(-T(n) * 60) * .2; return x   # a glass set on stone
def sip(): n = int(.35 * SR); t = T(n); return norm(bp(nz(n), 1200, 5000)) * np.sin(np.pi * t / .35) ** 2 * .08
def spit():                      # a sputtering spit: a burst of breath and spray
    n = int(.45 * SR); t = T(n); x = norm(bp(nz(n), 800, 7000)) * np.exp(-t * 9) * np.minimum(1, t / .01) * .4
    x += norm(hp(nz(n), 3000)) * decay_train(n, 400, .002) * np.exp(-t * 6) * .15
    return x + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 30) * .1
def cough(): n = int(.3 * SR); t = T(n); return lp(norm(bp(nz(n), 250, 2200)) * np.exp(-t * 14), 2500) * .25
# ---- the ashram ----
def bell(f=1180, dur=1.6):       # the small brass aarti bell
    n = int(dur * SR); t = T(n); return sum(np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) * a for r, d, a in [(1, 3, .45), (2.76, 6, .25), (5.4, 11, .12), (1.004, 3, .3)]) * np.minimum(1, t / .002) * .4
def sweep():                     # one stroke of a straw broom on packed earth
    n = int(.45 * SR); t = T(n); return norm(bp(nz(n), 1500, 7000)) * np.sin(np.pi * t / .45) ** 1.5 * .12
def rope_creak(): n = int(.5 * SR); t = T(n); f = 420 + 160 * np.sin(np.pi * t / .5); return bp(signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * (G.random(n) > .5), 400, 2500) * np.sin(np.pi * t / .5) * .05
def sigh(): n = int(1.1 * SR); t = T(n); return norm(bp(nz(n), 350, 2000)) * np.sin(np.pi * t / 1.1) ** 2 * np.exp(-t * .8) * .12
def leaf_step(g=1.0):            # a bare foot on dry leaves and earth
    n = int(.2 * SR); t = T(n); return (norm(bp(nz(n), 1200, 6000)) * decay_train(n, 600, .004) * np.exp(-t * 16) * .35 + np.sin(2 * np.pi * 75 * t) * np.exp(-t * 40) * .15) * g
def staff_tap(): n = int(.2 * SR); t = T(n); return (np.sin(2 * np.pi * 210 * t) * np.exp(-t * 35) * .25 + norm(bp(nz(n), 800, 4000)) * np.exp(-t * 60) * .15)
def throw_swish(): n = int(.3 * SR); t = T(n); return norm(bp(nz(n), 900, 5000)) * (t / .3) * np.sin(np.pi * t / .3) ** 2 * .15   # an arm swung through the air
# ---- the forest ----
def leaves(dur):                 # a breeze in the canopy, swelling and falling
    n = int(dur * SR); t = T(n); gust = .45 + .55 * (np.sin(2 * np.pi * .09 * t) * np.sin(2 * np.pi * .031 * t + 1)) ** 2
    return norm(bp(nz(n), 1500, 7000)) * gust * .04 + norm(bp(nz(n), 150, 700)) * gust * .03
def koel():                      # a far koel's rising "ku-oo"
    out = np.zeros(int(1.6 * SR))
    for k, f0 in enumerate([700, 800, 920]):
        n = int(.32 * SR); t = T(n); f = f0 + 260 * t / .32
        place(out, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .32) * .2, k * .45)
    return field_reverb(lp(out, 2500), 1.8, .6)
def dove():                      # a dove's soft coo
    n = int(.9 * SR); t = T(n); f = 380 - 40 * t / .9; return lp(np.sin(2 * np.pi * np.cumsum(f) / SR) * (np.sin(np.pi * t / .3) ** 2) * .15, 1200)

S0a, S1a, S2a, S3a, S5a, S9a = 2.95, 11.0, 19.55, 25.4, 34.5, 57.45
LAKE_IN = S5a
sfx = stereo()
# 0 — the hook: the grains fall into the lake; then the aarti bell at the shrine
put(sfx, salt_rain(.5), 1.45, .55, .1)
put(sfx, field_reverb(bell() , 1.2, .3), S0a + .25, .32, -.2); put(sfx, field_reverb(bell(1185), 1.2, .3), CUE['pooja0'] - .2, .28, -.2)
# 1 — the ashram: the broom, his sigh; the well's rope creaking; a breath out as he wipes his brow
for k in range(int((S1a - ST(1)) / .9)): put(sfx, sweep(), ST(1) + .3 + k * .9, .35, .4)
put(sfx, sigh(), CUE['rona1'] - .4, .45, -.1)
put(sfx, rope_creak(), S1a + .4, .4, .3); put(sfx, rope_creak(), S1a + 2.0, .3, .3)
put(sfx, sigh(), CUE['thakan1'] - .1, .4, 0)
# 2 — the glass offered and set down; the salt tipped in, stirred
put(sfx, glass_set(), CUE['gilas2'] + .2, .4, -.1)
put(sfx, salt_rain(.45, 45, (1800, 3200)) * .6, 19.72, .35, .05); seg(sfx, stir(1.1), 20.2, 21.3, .7, .05, .1)
for k in range(4): put(sfx, clink() * .12, 20.3 + k * .28, .3, .05)
# 3 — the sip; the spit; a cough
put(sfx, sip(), 23.15, .5, 0); put(sfx, spit(), 24.05, .7, .25); put(sfx, cough(), 24.6, .45, .1)
# 4/5 — out of the gate and along the path: footsteps, the staff tapping
for k in range(int((S5a - ST(5)) / .45)): put(sfx, leaf_step(G.uniform(.8, 1.0)), ST(5) + .1 + k * .45, .4, (-.2, .2)[k % 2])
for k in range(int((S5a - ST(5)) / .9)): put(sfx, staff_tap(), ST(5) + .3 + k * .9, .3, -.25)
# 6 — the salt flung far out: the swish, the grains landing with the lake's reverb
put(sfx, throw_swish(), 39.9, .5, .1); put(sfx, field_reverb(salt_rain(.6, 60), 1.6, .4), 40.55, .5, -.1)
# 7 — cupped hands in the water; the drink
put(sfx, field_reverb(scoop(), 1.2, .3), 42.6, .65, -.05); put(sfx, sip(), 43.6, .45, 0)
# 8 — the guru lifts the glass: a faint clink as it leaves the stone
put(sfx, clink() * .3, ST(8) + .4, .35, -.2)
sfx = np.tanh(sfx / .8) * .8

amb = stereo()
seg(amb, leaves(DUR + .3), 0, DUR, 1.0, 0, .6)
seg(amb, lap(2.95 + .3), 0, S0a, 1.0, -.1, .3)                         # the hook at the lake
seg(amb, lap(DUR - LAKE_IN + .3), LAKE_IN, DUR, 1.0, -.1, 1.2)          # the lake again, from the reveal to the end
for i, at in enumerate([3.5, 8.2, 12.6, 17.0, 21.5, 26.8, 30.4]): put(amb, tweet(), at, .35, G.uniform(-.8, .8))  # ashram birds
for at, p in [(7.0, -.7), (18.5, .7), (36.0, -.6), (49.0, .6)]: put(amb, koel(), at, .5, p)
for at in [13.5, 29.2]: put(amb, dove(), at, .5, .6)
seg(amb, crickets(DUR - 52 + .3) * .4, 52.0, DUR, .5, .4, 2.0)          # the golden hour: the first crickets
amb = amb / (np.sqrt(np.mean(amb ** 2)) + 1e-9) * 10 ** (-33 / 20)
