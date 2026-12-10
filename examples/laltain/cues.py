# ---- "लालटेन": cinematic sound design — layered, distance-filtered, panned, with a reverb of the open fields. The reel ends at 60.8 s ----
DUR = 60.8; N = int(DUR * SR)
from scipy import signal
def seg(buf, x, t0, t1, g, pan=0.0, f=.25):
    n = int((t1 - t0) * SR); y = x[:n].copy(); f = min(n // 2, int(f * SR)); y[:f] *= np.linspace(0, 1, f)[:, None] if y.ndim > 1 else np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f); put(buf, y, t0, g, pan)
def nz(n): return G.standard_normal(n)
def norm(x): return x / (np.sqrt(np.mean(x ** 2)) + 1e-9)
def env_ar(n, a, r): t = T(n); d = n / SR; return np.minimum(1, t / max(a, 1e-3)) * np.minimum(1, (d - t) / max(r, 1e-3))
def decay_train(n, rate, tau):
    imp = (G.random(n) < rate / SR) * G.uniform(.2, 1, n)
    y = signal.lfilter([1], [1, -np.exp(-1 / (SR * tau))], imp); return y / (np.abs(y).max() + 1e-9)
def field_reverb(x, size=1.4, wet=.35):      # the open night: a long, dark, sparse tail
    n = int(size * SR); t = T(n); ir = nz(n) * np.exp(-t * 3.0 / size) * (G.random(n) < .25); ir = lp(ir, 3500); ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
    return x + signal.fftconvolve(x, ir)[:len(x)] * wet

# ---- the train, near and far ----
TV, TB0, TB1, TSTOP = 18, CUE['brake6'], CUE['ruki7'], -8
TD = TV * (TB1 - TB0) / 2
def train_x(t): return np.where(t < TB0, TSTOP - TD - TV * (TB0 - t), np.where(t < TB1, TSTOP - TD + TD * (1 - (1 - (t - TB0) / (TB1 - TB0)) ** 2), TSTOP))
def horn(dur, far=0.0):          # the loco's two-tone air horn: a sawtooth chord with a growl, rounded off by distance (far 0..1)
    n = int(dur * SR); t = T(n); vib = 1 + .004 * np.sin(2 * np.pi * 5.5 * t)
    x = sum(a * signal.sawtooth(2 * np.pi * np.cumsum(f * vib) / SR) for f, a in [(277, .5), (330, .45), (554, .18), (660, .12)]) + .15 * nz(n) * np.sin(2 * np.pi * 120 * t)
    x = lp(x, 4500 - 3600 * far) * env_ar(n, .06, .35) * .3
    return field_reverb(x, 2.2, .35 + .45 * far)
def diesel(dur, t0):             # the engine growing out of the distance: a low chug, a turbo whine, the rails' rhythm — gain and brightness by distance
    n = int(dur * SR); t = T(n) + t0; d = np.abs(train_x(t)) + 6; g = np.clip(30 / d, .02, 1.6); bright = np.clip(60 / d, .05, 1)
    chug = norm(lp(nz(n), 160)) * (0.6 + .4 * np.sign(np.sin(2 * np.pi * 7.5 * t)))
    turbo = np.sin(2 * np.pi * np.cumsum(900 + 80 * np.sin(2 * np.pi * .3 * t)) / SR) * .05 * bright
    clack = np.zeros(n); per = 1.35 / 1.0
    for k in range(int(dur / .45) + 1): place(clack, (np.sin(2 * np.pi * 90 * T(int(.1 * SR))) * .6 + norm(bp(nz(int(.1 * SR)), 500, 3000)) * .3) * np.exp(-T(int(.1 * SR)) * 40), k * .45 + (k % 2) * .09)
    x = (chug * .4 + turbo + lp(clack, 1200 + 4000 * float(np.mean(bright))) * .35) * g
    return x
def rails_sing(dur):             # the rails humming and ticking before the train arrives
    n = int(dur * SR); t = T(n); x = sum(np.sin(2 * np.pi * f * t + p) * a for f, a, p in [(2100, .3, 0), (2930, .2, 1), (3710, .15, 2)]) * (.5 + .5 * np.sin(2 * np.pi * 7 * t)) * np.linspace(.2, 1, n)
    return x * .05 + norm(bp(nz(n), 3000, 9000)) * decay_train(n, 30, .002) * .05 * np.linspace(.2, 1, n)
def brakes(dur):                 # steel on steel: a high scream that wavers, a grinding bed, sparks crackling, then the air hiss
    n = int(dur * SR); t = T(n); f = 2900 + 300 * np.sin(2 * np.pi * 3.3 * t) + 120 * np.sin(2 * np.pi * 11 * t) - 600 * t / dur
    scream = bp(signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) + .4 * signal.sawtooth(2 * np.pi * np.cumsum(f * 1.33) / SR), 1800, 6000) * .2
    grind = norm(bp(nz(n), 300, 1800)) * .18; crackle = norm(hp(nz(n), 4000)) * decay_train(n, 260, .003) * .2
    return (scream + grind + crackle) * np.minimum(1, t / .05) * np.clip((dur - t) / .4, 0, 1)
def airhiss(dur=1.6):            # the brakes' air let out once it stops
    n = int(dur * SR); t = T(n); return norm(hp(nz(n), 2500)) * np.exp(-t * 2.2) * np.minimum(1, t / .05) * .2
# ---- the car ----
def idle(dur):                   # a small petrol engine idling
    n = int(dur * SR); t = T(n); return (norm(lp(nz(n), 300)) * (.6 + .4 * np.sign(np.sin(2 * np.pi * 26 * t))) * .1)
def stall():                     # the engine coughs, sputters and dies
    n = int(1.4 * SR); t = T(n); rate = 26 * np.clip(1 - t / 1.1, .05, 1); ph = np.cumsum(rate) / SR
    return norm(lp(nz(n), 400)) * (np.sin(2 * np.pi * ph) > .3) * np.exp(-t * 1.4) * .25
def crank(dur=1.2):              # a starter motor grinding over, and failing
    n = int(dur * SR); t = T(n); f = 14 + 3 * np.sin(2 * np.pi * 1.3 * t)
    motor = bp(signal.sawtooth(2 * np.pi * np.cumsum(f * 18) / SR), 150, 1500) * .15 * (np.sin(2 * np.pi * np.cumsum(f) / SR) > -.2)
    return (motor + norm(bp(nz(n), 800, 3000)) * decay_train(n, 14, .01) * .08) * env_ar(n, .04, .1)
def keyclick(): n = int(.05 * SR); t = T(n); return norm(bp(nz(n), 2000, 7000)) * np.exp(-t * 120) * .25
# ---- the old man ----
def gravel_step(g=1.0):          # a boot on railway ballast
    n = int(.18 * SR); t = T(n); return (norm(bp(nz(n), 600, 5000)) * decay_train(n, 900, .004) * np.exp(-t * 18) * .5 + np.sin(2 * np.pi * 85 * t) * np.exp(-t * 35) * .2) * g
def breath(dur, rate=2.2):       # hard breathing, in and out
    n = int(dur * SR); t = T(n); return norm(bp(nz(n), 400, 2600)) * (np.abs(np.sin(np.pi * rate * t)) ** 2.5) * .12
def lantern_creak(): n = int(.25 * SR); t = T(n); f = 1700 + 400 * t / .25; return bp(signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * (G.random(n) > .4), 1200, 4000) * np.sin(np.pi * t / .25) * .06
def rotary(n_digits=6):          # an old rotary dial: each digit a run of clicks and the dial whirring back
    out = np.zeros(int(n_digits * .55 * SR)); at = 0
    for d in range(n_digits):
        k = 2 + d % 6
        for c in range(k): place(out, norm(bp(nz(int(.012 * SR)), 2000, 6000)) * .2, at + c * .065)
        at += .55
    return out
def deadline(dur=1.4): n = int(dur * SR); t = T(n); return norm(lp(nz(n), 3000)) * .02 + np.sin(2 * np.pi * 50 * t) * .01
def hookrattle(): out = np.zeros(int(.6 * SR)); [place(out, norm(bp(nz(int(.03 * SR)), 1500, 5000)) * .25 * np.exp(-T(int(.03 * SR)) * 80), k * .12) for k in range(5)]; return out
# ---- the night ----
def wind(dur):
    n = int(dur * SR); t = T(n); gust = .5 + .5 * np.sin(2 * np.pi * .07 * t) * np.sin(2 * np.pi * .023 * t + 1)
    return norm(bp(nz(n), 200, 1400)) * gust * .06 + norm(bp(nz(n), 2000, 6000)) * gust * .015
def frogs(dur):
    n = int(dur * SR); out = np.zeros(n); at = G.uniform(0, .5)
    while at < dur - .3:
        m = int(.18 * SR); tt = T(m); f = G.choice([180, 220, 260]); place(out, signal.square(2 * np.pi * f * tt) * (np.sin(2 * np.pi * 28 * tt) > 0) * np.sin(np.pi * tt / .18) * .03, at); at += G.exponential(1.2) + .3
    return bp(out, 150, 1800)
def dogbark(): n = int(.22 * SR); t = T(n); f = 420 - 160 * t / .22; return field_reverb(lp(signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .22), 1500) * .12, 1.8, .7)
def bulbhum(dur): n = int(dur * SR); t = T(n); return np.sin(2 * np.pi * 100 * t) * .008 + np.sin(2 * np.pi * 200 * t) * .004

S0a, S3a, S5a, S6a = 4.4, 25.2, 34.3, 41.4
sfx = stereo()
# 0 — the car rolling up, its engine stalling; the first far whistle
seg(sfx, idle(CUE['band0'] + .2), 0, CUE['band0'] + .1, .7, .1, .3); put(sfx, stall(), CUE['band0'] - .2, .8, .1)
put(sfx, horn(1.8, .95), CUE['seeti0'] - .1, .5, -.7)
# 1 — the bulb buzz near the hut is in the ambience; a lantern creak as he lifts it
put(sfx, lantern_creak(), CUE['laltain1'] - .2, .6, .2)
# 2 — the starter grinding, again and again; key clicks
for k, at in enumerate([16.4, 18.2, CUE['chaabi2'] - .2]): put(sfx, keyclick(), at - .08, .5, 0); put(sfx, crank(1.1 + .1 * k), at, .65, 0)
# 3 — the rotary dial, the dead line, the hook rattled; then the push: boots grinding gravel, two men straining
put(sfx, rotary(4), CUE['phone3'] - 1.0, .5, .2); seg(sfx, deadline(1.0), CUE['line3'] - .1, CUE['line3'] + .9, .6, .2, .05); put(sfx, hookrattle(), CUE['line3'] + .5, .5, .2)
for k in range(6): put(sfx, gravel_step(.8), S3a + .1 + k * .38, .45, (-.2, .2)[k % 2])
seg(sfx, breath(2.3, 1.6), S3a, ST(4), .5, 0, .2)
put(sfx, horn(1.6, .7), S3a + .6, .45, -.6)
# 4 — the rails sing; the horn again, nearer
seg(sfx, rails_sing(ST(5) - ST(4) + .2), ST(4), ST(5), .8, -.3, .2); put(sfx, horn(2.0, .45), CUE['seeti4'], .6, -.5)
# 5 — he runs: boots on ballast, breath, the lantern swinging, the heartbeat under it all
for k in range(int((CUE['brake6'] - CUE['daud5']) / .3)): put(sfx, gravel_step(G.uniform(.8, 1.1)), CUE['daud5'] + k * .3, .5, (-.15, .15)[k % 2])
seg(sfx, breath(CUE['brake6'] - CUE['daud5'], 3.2), CUE['daud5'], CUE['brake6'], .7, 0, .2)
for k in range(int((CUE['brake6'] - CUE['daud5']) / .6)): put(sfx, lantern_creak(), CUE['daud5'] + .2 + k * .6, .5, .2)
k = 0
while CUE['uthai5'] + k * .62 < CUE['brake6']: put(sfx, heartbeat(), CUE['uthai5'] + k * .62, .5, 0); k += 1
# 6 — the horn held all the way in; the brakes screaming; sparks; it stops; the air lets go
put(sfx, horn(CUE['brake6'] - 37.6, .1), 37.6, .75, -.2)
put(sfx, brakes(TB1 - TB0 + .25), TB0, .95, -.1); put(sfx, airhiss(1.8), TB1 + .1, .6, -.3)
# 8 — her bangles as she bends; his breath slowing
seg(sfx, breath(3.0, 1.2), ST(8), ST(8) + 3.0, .45, -.2, .4)
for k in range(4): put(sfx, clink() * .3, CUE['pair8'] + k * .07, .35, .2)
sfx = np.tanh(sfx / .8) * .8

amb = stereo()
night_end = ST(9)
seg(amb, crickets(night_end + .3), 0, night_end, .9, .2, .4); seg(amb, frogs(night_end + .3), 0, night_end, .8, -.5, .4); seg(amb, wind(DUR + .3), 0, DUR, 1.0, 0, .4)
seg(amb, bulbhum(ST(4) - ST(1) + .3), ST(1), ST(4), .7, .3, .2)
for at in [3.2, 11.5, 20.0]: put(amb, dogbark(), at, .35, (-.8, .7, -.6)[int(at) % 3])
# the train's growing presence under everything, from the first whistle to the stop, then its idle
x = diesel(TB1 - 6.0, 6.0); seg(amb, x, 6.0, TB1, 1.0, -.4, .5)
seg(amb, idle(night_end - TB1 + .3) * .4, TB1, night_end, .6, -.4, .5)
for i in range(6): put(amb, tweet(), night_end + .4 + i * .7, .2, G.uniform(-.7, .7))   # dawn birds
amb = amb / (np.sqrt(np.mean(amb ** 2)) + 1e-9) * 10 ** (-30 / 20)
