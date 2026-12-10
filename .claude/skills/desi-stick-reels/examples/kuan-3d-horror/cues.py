
# ---- "कुआँ": horror sound effects and ambience, placed in voiceover seconds ----
def creak(dur=1.1, f0=180):                 # rope and wooden pulley creaking
    n = int(dur * SR); t = T(n); f = f0 * (1 + .25 * np.sin(2 * np.pi * 1.3 * t) + .08 * G.standard_normal(n).cumsum() / np.sqrt(n))
    src = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * (1 + .6 * (G.uniform(0, 1, n) > .997))
    return bp(src, 400, 2600) * np.sin(np.pi * t / dur) ** 1.2 * .5
def chain(n_=6, at0=0):                     # iron chain links clinking
    out = np.zeros(int(1.0 * SR))
    for k in range(n_): place(out, clink() * G.uniform(.25, .7), k * G.uniform(.04, .09))
    return out
def bong(f0=196, dur=4.5):                  # a pendulum clock striking: deep, long
    n = int(dur * SR); t = T(n); x = np.zeros(n)
    for r, a, d in [(1, 1, .9), (2.0, .5, 1.4), (2.76, .35, 2), (5.4, .15, 3.5), (.5, .4, .7)]: x += a * np.sin(2 * np.pi * f0 * r * t) * np.exp(-t * d)
    return x * np.minimum(1, t / .004) * .45
def knock(g=1.0):                            # knuckles on an old wooden door
    n = int(.25 * SR); t = T(n)
    return (thud(110, .25, .9)[:n] + bp(G.standard_normal(n), 300, 1500) * np.exp(-t * 60) * .7) * g
def rattle(dur=.9):                          # the door shaking against its chain
    out = np.zeros(int(dur * SR) + SR)
    for k in range(int(dur * 18)): place(out, knock(G.uniform(.2, .45)), k / 18 + G.uniform(0, .02))
    place(out, chain(8), .05, .8); return out
def howl(dur=3.2):                           # a distant dog howling
    n = int(dur * SR); t = T(n); f = 520 + 160 * np.sin(np.pi * np.clip(t / dur, 0, 1)) + 10 * np.sin(2 * np.pi * 5.5 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + .3 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    return lp(x, 1800) * np.sin(np.pi * t / dur) ** 1.5 * .25
def drip():                                  # a water drop deep in the well (with echo)
    n = int(1.6 * SR); t = T(n); f = 900 * (1 + 1.2 * np.exp(-t * 60))
    d = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30) * .6; out = d.copy()
    for k, g in enumerate([.5, .32, .2, .12]): i = int((k + 1) * .18 * SR); out[i:] += d[:n - i] * g
    return out
def scrape(dur=.7):                          # nails dragging on brick
    n = int(dur * SR); t = T(n); return bp(G.standard_normal(n), 2500, 7000) * (1 + .5 * np.sin(2 * np.pi * 23 * t)) * np.sin(np.pi * t / dur) * .4
def wind(dur, g=1.0):                        # low moaning wind
    n = int(dur * SR); t = T(n); x = lp(G.standard_normal(n), 500, 2)
    w = bp(G.standard_normal(n), 300, 900) * (.5 + .5 * np.sin(2 * np.pi * t / 6.5) ** 2)
    return (x * .6 + w * .5) * np.minimum(1, t / .6) * np.minimum(1, (dur - t) / .6) * g
def boom(dur=3.5):                           # sub hit under a sting
    n = int(dur * SR); t = T(n); f = 45 * (1 + .8 * np.exp(-t * 8))
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6) + lp(G.standard_normal(n), 200) * np.exp(-t * 3) * .4) * .9
def rev_swell(dur=1.6):                      # a reversed rush into a hit
    x = whoosh(dur, True) * np.linspace(0, 1, int(dur * SR)) ** 2; return x
def caw():                                    # a crow, far off
    out = np.zeros(int(1.2 * SR))
    for k in range(2):
        n = int(.28 * SR); t = T(n); src = signal.sawtooth(2 * np.pi * np.cumsum(620 - 300 * t / .28) / SR)
        place(out, bp(src, 700, 2600) * np.sin(np.pi * t / .28) * .35, k * .38)
    return out
def squelch():                                # a foot in wet mud
    n = int(.3 * SR); t = T(n); return lp(G.standard_normal(n), 700) * np.exp(-t * 14) * (1 + np.sin(2 * np.pi * 37 * t)) * .5

sfx = stereo()
# 0 — the rule; the well; the bucket creaks on "जवाब"
put(sfx, creak(1.6, 160), 3.3, .35, .2); put(sfx, creak(1.4, 150), CUE['jawab'] - .05, .6, .25)
put(sfx, howl(3.4), .4, .25, -.6)
# 2 — the crane over the roof: a gust, then the dark of the shaft
put(sfx, whoosh(1.2, False), ST(2) + .3, .25, .3); put(sfx, drip(), ST(2) + 4.2, .3)
# 3 — Dadi chains the door
put(sfx, chain(7), CUE['kundi3'] - .05, .55, -.1); put(sfx, knock(.5), CUE['kundi3'] + .25, .5, -.1)
# 5 — the clock strikes twelve, a shadow passes, the knock, the rattle
for k in range(4): put(sfx, tick(), ST(5) + .2 + k * 1.0 if ST(5) + .2 + k * 1.0 < CUE['barah'] else -1, .35, -.3)
put(sfx, bong(196, 5), CUE['barah'] + .02, .6, -.3)
for k, tt in enumerate([31.15, 31.62, 32.1]): put(sfx, step(.5), tt, .35, .1)
for k in range(3): put(sfx, knock(.9), CUE['darwaza5'] - .1 + k * .26, .7, 0)
put(sfx, rattle(1.0), CUE['darwaza5'] + .7, .5, 0)
# 6/7 — it was Maa's voice: a boom under the sting
put(sfx, boom(3.2), CUE['maa6'], .7); put(sfx, whoosh(.9, True), ST(7) + .05, .2)
# 8 — inside the well: drips, then nails on brick as the fingers appear
put(sfx, drip(), ST(8) + 1.2, .35, .2); put(sfx, drip(), CUE['thand'] - .2, .35, .2)
put(sfx, rev_swell(1.4), CUE['kuen8'] - 1.4, .35); put(sfx, scrape(.8), CUE['kuen8'], .5, .1); put(sfx, boom(2.6), CUE['kuen8'] + .05, .55)
# 9 — the hand on the chain, the grab
put(sfx, chain(3), CUE['kundi9'] + .3, .35); put(sfx, step(.6), CUE['kalai'] - .9, .4, .4); put(sfx, step(.6), CUE['kalai'] - .5, .45, .3)
put(sfx, rev_swell(.8), CUE['kalai'] - .8, .3); put(sfx, thud(65, .5, 1), CUE['kalai'] - .05, .8); put(sfx, chain(5), CUE['kalai'], .4)
# 12/13 — morning: crows, squelching mud, the trail, the last hit
put(sfx, caw(), ST(12) + .5, .3, -.5); put(sfx, caw(), ST(12) + 3.6, .22, .6)
for k in range(5): put(sfx, squelch(), ST(12) + .3 + k * .42, .3, .1)
put(sfx, rev_swell(2.0), CUE['kabhi'] - 2.0, .3); put(sfx, boom(3.6), CUE['kabhi'], .9)

amb = stereo()
def seg(buf, x, t0, t1, g, pan=0.0):
    n = int((t1 - t0) * SR); y = x[:n].copy(); f = min(n // 2, int(.35 * SR)); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f); put(buf, y, t0, g, pan)
rt = lp(G.standard_normal(N), 250) * .3
night_ext = [(0, ST(1)), (ST(7), ST(9)), (ST(11), CUE['shant'] + .2)]
for a, b in night_ext:
    seg(amb, wind(b - a + .1), a, b, 1.0, -.2); seg(amb, crickets(b - a + .1), a, b, .55, .4)
for a, b in [(ST(3), ST(7)), (ST(9), ST(11))]:   # inside: room tone, faint crickets through the walls, the lantern
    seg(amb, rt * 1.4, a, b, 1.0); seg(amb, lp(crickets(b - a + .1), 3000), a, b, .3, .5)
seg(amb, wind(ST(3) - ST(1) + .1, .5), ST(1), ST(3), .8, .2)                              # the day: a light breeze
for k in range(4): put(amb, tweet(), ST(1) + .6 + k * 1.7, .25, (-1) ** k * .5)
seg(amb, wind(EN(13) - ST(12), .6), ST(12), EN(13) - .5, .9, .1)                         # the morning
amb = amb / (np.sqrt(np.mean(amb ** 2)) + 1e-9) * 10 ** (-33 / 20)
