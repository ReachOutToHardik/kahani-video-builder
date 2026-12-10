# ---- "पहरा": sound effects and ambience, placed in voiceover seconds. The reel ends at 65.6 s ----
DUR = 65.6; N = int(DUR * SR)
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
    while t0 + k * rate < t1: put(buf, step(G.uniform(.7, 1.0) * surf), t0 + k * rate + G.uniform(-.02, .02), g, pan); k += 1

# the train: a low rumble, the wheels' double clack over each rail joint, the coach's rattle; `speed` 0..1
def clackety(dur, speed=1.0, joint=1.25):
    n = int(dur * SR); x = norm(lp(nz(n), 140)) * .22 * speed + norm(bp(nz(n), 300, 1200)) * .05 * speed
    rattle = norm(bp(nz(n), 1500, 5000)) * decay_train(n, 40 * speed + 1, .004) * .05 * speed
    period = joint / max(.15, speed); k = 0
    while k * period < dur:
        for d in (0, .11):   # two wheels per bogie: da-dum … da-dum
            m = int(.12 * SR); tt = T(m); hit = (np.sin(2 * np.pi * 95 * tt) * .6 + norm(bp(nz(m), 400, 2500)) * .25) * np.exp(-tt * 38)
            place(x, hit * .5 * speed, k * period + d); place(x, hit * .35 * speed, k * period + d + .52)
        k += 1
    return x + rattle
def horn(dur=1.4, far=1.0):     # the loco's two-tone horn, far up front
    n = int(dur * SR); t = T(n); env = np.minimum(1, t / .08) * np.minimum(1, (dur - t) / .25)
    x = sum(signal.sawtooth(2 * np.pi * f * t) * a for f, a in [(311, .5), (370, .45), (622, .15)])
    return lp(x, 1600 * far) * env * .25
def brakes(dur=2.2):            # brakes squealing as the train pulls into a station
    n = int(dur * SR); t = T(n); f = 2600 - 500 * t / dur + 60 * np.sin(2 * np.pi * 5 * t)
    return (bp(signal.sawtooth(2 * np.pi * np.cumsum(f) / SR), 1800, 4200) * .12 + norm(bp(nz(n), 2000, 6000)) * .05) * np.sin(np.pi * t / dur) ** 1.5
def stchime():                  # the station announcement chime: ding-dong-ding
    out = np.zeros(int(2.4 * SR))
    for i, f in enumerate([659, 523, 784]): m = int(1.2 * SR); tt = T(m); place(out, sum(np.sin(2 * np.pi * f * r * tt) * a * np.exp(-tt * d) for r, a, d in [(1, 1, 2.5), (2, .3, 4), (3, .12, 6)]) * .25, i * .42)
    return out
def announce(dur):              # a far, echoing announcement: a voice-like smear, no words
    n = int(dur * SR); t = T(n); f0 = 160 + 30 * np.sin(2 * np.pi * 1.3 * t) + 20 * np.sin(2 * np.pi * 3.7 * t)
    src = signal.sawtooth(2 * np.pi * np.cumsum(f0) / SR) * (np.clip(np.sin(2 * np.pi * 3.3 * t), 0, 1) ** .5)
    return lp(bp(src, 400, 2500), 2200) * .06
def crowd(dur):                 # a platform crowd
    n = int(dur * SR); t = T(n); x = np.zeros(n)
    for k in range(10):
        src = signal.sawtooth(2 * np.pi * np.cumsum(130 + 25 * k + 40 * np.sin(2 * np.pi * (.8 + k * .29) * t)) / SR)
        x += bp(src, 400, 2400) * (np.clip(np.sin(2 * np.pi * (2.3 + k * .4) * t + k), 0, 1) ** 2)
    return lp(x, 3000) * .05 + norm(lp(nz(n), 700)) * .03
def chaicall(buf, at, g=.3):    # "चाय… चाय": two drawn-out vendor calls, voice-like
    for i in range(2):
        m = int(.55 * SR); tt = T(m); f0 = 300 - 60 * tt / .55; v = bp(signal.sawtooth(2 * np.pi * np.cumsum(f0) / SR), 500, 2800) * np.sin(np.pi * tt / .55) ** .7 * .12; put(buf, v, at + i * .7, g, -.4)
def fanhum(dur):
    n = int(dur * SR); t = T(n); return (norm(lp(nz(n), 260)) * (.8 + .2 * np.sin(2 * np.pi * 3.1 * t)) * .06 + np.sin(2 * np.pi * 50 * t) * .004)
def snore(buf, t0, t1, g=.05, pan=.4):   # someone snoring on an upper berth
    at = t0
    while at < t1 - 1.6:
        m = int(1.1 * SR); tt = T(m); put(buf, lp(norm(nz(m)) * (np.sin(np.pi * tt / 1.1) ** 2) * (1 + .6 * np.sin(2 * np.pi * 28 * tt)), 500) * .4, at, g, pan); at += 3.1
def tap(g=1.0):                 # a thumb on a phone keyboard
    n = int(.04 * SR); t = T(n); return (norm(bp(nz(n), 1500, 6000)) * .2 + np.sin(2 * np.pi * 1800 * t) * .15) * np.exp(-t * 120) * g
def whoosh_pass(g=1.0):         # a trackside lamp flashing past
    n = int(.9 * SR); t = T(n); return norm(bp(nz(n), 300, 2400)) * np.exp(-((t - .45) / .18) ** 2) * .3 * g
def laugh(buf, at, g=.25, pan=.3):   # a drunk boy's laugh, down the coach
    for i in range(5):
        m = int(.16 * SR); tt = T(m); f0 = 210 + 25 * np.sin(i); v = bp(signal.sawtooth(2 * np.pi * f0 * tt), 500, 2600) * np.sin(np.pi * tt / .16) * .15; put(buf, v, at + i * .19, g * (1 - i * .12), pan)
def doorbang():                 # the coach door swinging back against its stop
    n = int(.6 * SR); t = T(n); return (sum(np.sin(2 * np.pi * f * t) * a * np.exp(-t * d) for f, a, d in [(120, .5, 10), (340, .25, 16), (900, .1, 30)]) + norm(bp(nz(n), 800, 4000)) * np.exp(-t * 60) * .3) * .7
def switch():                   # a coach light switch
    n = int(.06 * SR); t = T(n); return (norm(bp(nz(n), 1000, 5000)) * .3 + np.sin(2 * np.pi * 700 * t) * .2) * np.exp(-t * 90)

S0a, S2a, S4a, S5a, S6a, S7a, S7b, S8a, S8b = 3.7, 16.0, 28.0, 34.25, 40.7, 46.6, 49.9, 55.0, 57.4
sfx = stereo()
# 0 — the hook: a lamp flashes past outside; the horn far ahead
put(sfx, whoosh_pass(), 1.2, .5, -.4); put(sfx, horn(1.6, .5), 4.6, .18, -.6)
# 3 — the tubes switched off; a lamp passes
put(sfx, switch(), CUE['batti3'] - .05, .5, .3); put(sfx, switch(), CUE['batti3'] + .2, .45, .35); put(sfx, whoosh_pass(.8), 22.4, .4, -.4)
# 4 — the bag pulled in; the phone's keyboard; the send
put(sfx, whoosh(.25), CUE['bag4'], .25, .1)
at = CUE['message4'] + .15
while at < CUE['ajeeb4'] - .25: put(sfx, tap(G.uniform(.7, 1)), at, .5, .1); at += G.uniform(.11, .2)
put(sfx, pop(), CUE['ajeeb4'] + .15, .3, .1)
# 5 — 2 a.m.: a far horn, a lamp passing
put(sfx, horn(1.2, .4), 31.6, .12, -.7); put(sfx, whoosh_pass(.7), 35.4, .35, -.4)
# 6 — the morning: brakes as the train stands; the door; his steps down the aisle and off
seg(sfx, brakes(2.0), ST(6) - .4, ST(6) + 1.6, .35, -.3, .1); put(sfx, doorbang(), 40.9, .3, .4)
walk(sfx, S6a + .2, 42.4, .5, .3, .3); put(sfx, step(.8), 42.85, .35, .5); put(sfx, step(.6), 43.3, .3, .6)
# 7 — the flashback: the boys' laughter, a bottle; then him standing up; their steps backing off
laugh(sfx, 47.4, .3, .4); laugh(sfx, 48.9, .25, .5); put(sfx, clink() * .4, 48.2, .35, .4)
put(sfx, whoosh(.35), 50.7, .3, -.2); put(sfx, thud(150, .2, .4), 51.2, .35, -.1)
walk(sfx, CUE['khade7'] + .2, 52.6, .32, .25, .5)
# 8 — she lunges to the window; the bars rattle in her hands
put(sfx, whoosh(.3), CUE['khidki8'] - .1, .3, 0); put(sfx, clink() * .6, CUE['khidki8'] + .25, .4, 0)
# 9 — the train pulls out: the horn
put(sfx, horn(1.8, .8), 60.0, .28, .5)
sfx = np.tanh(sfx / .8) * .8

amb = stereo()
for a, b in [(0, ST(3)), (ST(3), ST(6) - .3)]: seg(amb, clackety(b - a + .3), a, b, 1.0, 0, .05)   # moving: the wheels
seg(amb, fanhum(ST(6) + .3), 0, ST(6), .8, .2, .1); snore(amb, ST(3) + 1, ST(6) - 1, .05, .5)
seg(amb, crowd(S7a - ST(6) + .3), ST(6), S7a, .9, -.3, .4); put(amb, stchime(), 38.6, .25, -.5); seg(amb, announce(2.6), 40.2, 42.8, .5, -.6, .2); chaicall(amb, 41.6, .3)
seg(amb, clackety(ST(8) - S7a + .3, .9) * .7, S7a, ST(8), .9, 0, .15)   # the flashback rides the wheels again, quieter
seg(amb, crowd(DUR - ST(8) + .3), ST(8), DUR, 1.0, -.2, .1); chaicall(amb, 56.0, .35); put(amb, stchime(), 58.0, .2, -.6); seg(amb, announce(2.4), 58.8, 61.2, .45, -.6, .2)
seg(amb, clackety(DUR - 60.4 + .3, .5), 60.4, DUR, .9, .3, 1.0)
amb = amb / (np.sqrt(np.mean(amb ** 2)) + 1e-9) * 10 ** (-29 / 20)
