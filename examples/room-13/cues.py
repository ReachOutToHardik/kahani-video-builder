
# ---- "रूम नंबर 13": hostel-horror sound effects and ambience, placed in voiceover seconds ----
def creak(dur=1.1, f0=180):                 # an old door hinge creaking
    n = int(dur * SR); t = T(n); f = f0 * (1 + .25 * np.sin(2 * np.pi * 1.3 * t) + .08 * G.standard_normal(n).cumsum() / np.sqrt(n))
    src = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * (1 + .6 * (G.uniform(0, 1, n) > .997))
    return bp(src, 400, 2600) * np.sin(np.pi * t / dur) ** 1.2 * .5
def bong(f0=196, dur=4.5):                  # a clock striking twelve: deep, long
    n = int(dur * SR); t = T(n); x = np.zeros(n)
    for r, a, d in [(1, 1, .9), (2.0, .5, 1.4), (2.76, .35, 2), (5.4, .15, 3.5), (.5, .4, .7)]: x += a * np.sin(2 * np.pi * f0 * r * t) * np.exp(-t * d)
    return x * np.minimum(1, t / .004) * .45
def boom(dur=3.5):                           # a sub hit under a sting
    n = int(dur * SR); t = T(n); f = 45 * (1 + .8 * np.exp(-t * 8))
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6) + lp(G.standard_normal(n), 200) * np.exp(-t * 3) * .4) * .9
def rev_swell(dur=1.6):                      # a reversed rush into a hit
    return whoosh(dur, True) * np.linspace(0, 1, int(dur * SR)) ** 2
def tubehum(dur, g=1.0):                     # a fluorescent tube's 100 Hz hum and buzz
    n = int(dur * SR); t = T(n)
    x = np.sin(2 * np.pi * 100 * t) * .5 + np.sin(2 * np.pi * 200 * t) * .25 + bp(G.standard_normal(n), 2000, 6000) * .05 * (1 + np.sin(2 * np.pi * 100 * t))
    return x * np.minimum(1, t / .3) * np.minimum(1, (dur - t) / .3) * g
def zap(dur=.35):                            # the tube flickering: crackly buzz bursts
    n = int(dur * SR); t = T(n); on = (np.sin(2 * np.pi * 17 * t) + np.sin(2 * np.pi * 29 * t)) > .3
    return (bp(G.standard_normal(n), 1500, 7000) * .5 + signal.square(2 * np.pi * 100 * t) * .3) * on * np.exp(-t * 3)
def fan(dur):                                # a slow ceiling fan: soft whoosh pulses
    n = int(dur * SR); t = T(n); return lp(G.standard_normal(n), 600) * (.6 + .4 * np.sin(2 * np.pi * 1.6 * t) ** 2) * np.minimum(1, t / .5) * np.minimum(1, (dur - t) / .5)
def breath(dur=1.6, g=1.0):                  # one slow breath in and out (the sleeper)
    n = int(dur * SR); t = T(n); e = np.sin(np.pi * t / dur) ** 2
    return bp(G.standard_normal(n), 300, 1800) * e * .35 * g
def pant(dur=2.0):                           # fast, scared breathing while running
    out = np.zeros(int(dur * SR) + SR)
    for k in range(int(dur / .32)): place(out, breath(.3, .9 + .2 * (k % 2)), k * .32)
    return out
def cloth(dur=.5):                           # a sheet being pulled
    n = int(dur * SR); t = T(n); return bp(G.standard_normal(n), 1200, 6000) * np.sin(np.pi * t / dur) * (1 + .5 * np.sin(2 * np.pi * 31 * t)) * .5
def page():                                  # an old register page turning
    n = int(.45 * SR); t = T(n); return bp(G.standard_normal(n), 900, 5000) * np.sin(np.pi * t / .45) ** 2 * (1 + np.sin(2 * np.pi * 47 * t)) * .35
def bang(g=1.0):                             # a door slammed open against the wall
    n = int(.6 * SR); t = T(n); return (thud(80, .6, 1)[:n] + bp(G.standard_normal(n), 200, 2500) * np.exp(-t * 25) * .8) * g
def ring(dur=3.0, f=4200):                   # a thin tinnitus ring (the moment nobody hears him)
    n = int(dur * SR); t = T(n); return np.sin(2 * np.pi * f * t) * np.minimum(1, t / 1.0) * np.minimum(1, (dur - t) / .4) * .08
def howl(dur=3.2):                           # a distant dog howling
    n = int(dur * SR); t = T(n); f = 520 + 160 * np.sin(np.pi * np.clip(t / dur, 0, 1)) + 10 * np.sin(2 * np.pi * 5.5 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + .3 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    return lp(x, 1800) * np.sin(np.pi * t / dur) ** 1.5 * .25
def caw():                                   # a crow in the morning
    out = np.zeros(int(1.2 * SR))
    for k in range(2):
        n = int(.28 * SR); t = T(n); src = signal.sawtooth(2 * np.pi * np.cumsum(620 - 300 * t / .28) / SR)
        place(out, bp(src, 700, 2600) * np.sin(np.pi * t / .28) * .35, k * .38)
    return out

sfx = stereo()
# 0 — the corridor: a flicker zap on "क्यों"
put(sfx, zap(.4), 1.2, .25, -.2); put(sfx, zap(.5), CUE['kyun'] - .1, .55, 0); put(sfx, rev_swell(.9), CUE['kyun'] - .9, .2)
# 1 — footsteps with the bag, door 12 opens
for k in range(6): put(sfx, step(.55), ST(1) + .25 + k * .4, .3, -.1)
put(sfx, creak(.8, 220), CUE['vikas1'] - .55, .3, .3)
# 2 — the clock: ticks, then twelve; he gets up, steps; the door appears
for k in range(4): put(sfx, tick(), ST(2) + .25 + k * .33, .35, .3)
put(sfx, bong(196, 4.5), CUE['barah2'] - .02, .55, .3)
for k in range(4): put(sfx, step(.5), ST(2) + 2.4 + k * .38, .28, 0)
for k in range(5): put(sfx, step(.5), ST(2) + 4.0 + k * .4, .3, .1)
put(sfx, rev_swell(1.5), CUE['darwaza'] - 1.5, .35); put(sfx, boom(3.0), CUE['darwaza'] - .02, .6)
# 3 — 13: a zap, a low hit
put(sfx, zap(.3), ST(3) + .2, .4, -.1); put(sfx, boom(2.4), CUE['terah'] - .02, .45)
# 4 — the long creak of room 13's door; slow steps; the sleeper breathing
put(sfx, creak(1.7, 150), ST(4) + .05, .6, .2)
for k in range(3): put(sfx, step(.35), ST(4) + 1.0 + k * .45, .25, .1)
for k in range(4): put(sfx, breath(1.7), CUE['palang'] + .6 + k * 1.9, .55, -.2)
# 5 — the sheet: heartbeat, the pull, the face — the hit on "अपना"
for k in range(5): put(sfx, heartbeat(), ST(5) + .1 + k * (.75 - k * .06), .5, 0)
put(sfx, cloth(.55), CUE['hatai'] - .2, .55, .1)
put(sfx, rev_swell(1.3), CUE['apna'] - 1.3, .4); put(sfx, boom(3.6), CUE['apna'] - .02, .85)
# 6 — the register: a page, a scratch of light
put(sfx, page(), ST(6) + .9, .45, -.1); put(sfx, page(), CUE['register'] + .2, .35, .1)
put(sfx, boom(2.2), CUE['attha'] - .02, .5)
# 7 — he runs: pounding steps, panting, the door bangs open
for k in range(8): put(sfx, step(.9), ST(7) + .15 + k * .2, .45, -.1)
put(sfx, pant(3.6), ST(7) + .1, .5, 0); put(sfx, bang(1.0), ST(7) + 1.82, .6, .2)
# 8 — no one hears him: a thin ring
put(sfx, ring(4.0), ST(8) + .2, .7, 0); put(sfx, rev_swell(1.0), CUE['koi'] - 1.0, .2)
# 9/10 — morning, the office; the hit on "मौत"
put(sfx, caw(), ST(9) + .3, .25, -.5); put(sfx, caw(), ST(9) + 3.2, .18, .6)
put(sfx, rev_swell(1.4), CUE['maut'] - 1.4, .35); put(sfx, boom(3.6), CUE['maut'] - .02, .8)
# 11 — the lamp flickers, he is there for a moment, then darkness
put(sfx, zap(.6), CUE['kisse'] - .1, .4, -.2); put(sfx, rev_swell(1.2), 62.6 - 1.2, .3); put(sfx, boom(3.0), 62.62, .75)

amb = stereo()
def seg(buf, x, t0, t1, g, pan=0.0):
    n = int((t1 - t0) * SR); y = x[:n].copy(); f = min(n // 2, int(.35 * SR)); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f); put(buf, y, t0, g, pan)
rt = lp(G.standard_normal(N), 250) * .3
corridor = [(0, ST(1) + 3.8), (ST(2) + 3.9, ST(4)), (ST(7), ST(7) + 1.8)]
rooms = [(ST(1) + 3.8, ST(2) + 3.9), (ST(7) + 1.8, ST(9)), (ST(11), EN(11) - 1.4)]
for a, b in corridor:
    seg(amb, tubehum(b - a + .1), a, b, .55, .1); seg(amb, crickets(b - a + .1), a, b, .45, .5)
put(amb, howl(3.4), .6, .25, -.6); put(amb, howl(3.0), ST(2) + 4.5, .18, .6)
for a, b in rooms:   # inside: room tone, the fan, crickets through the window
    seg(amb, rt * 1.3, a, b, 1.0); seg(amb, fan(b - a + .1), a, b, .45, -.1); seg(amb, lp(crickets(b - a + .1), 3000), a, b, .3, .5)
seg(amb, rt * 1.6, ST(4), ST(7), 1.0)                                                    # room 13: dead air
seg(amb, murmur(ST(11) - ST(9)), ST(9), ST(11), .25, -.3)                                # morning: the hostel waking
for k in range(4): put(amb, tweet(), ST(9) + .5 + k * 1.6, .2, (-1) ** k * .5)
seg(amb, fan(ST(11) - ST(9) - 2.4), ST(9) + 2.2, ST(11), .4)                             # the office fan
amb = amb / (np.sqrt(np.mean(amb ** 2)) + 1e-9) * 10 ** (-34 / 20)
