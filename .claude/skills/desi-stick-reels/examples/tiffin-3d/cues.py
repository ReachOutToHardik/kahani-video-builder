
# ---- "दरवाज़े पर टिफ़िन": sound effects and ambience, placed in voiceover seconds ----
def creak(dur=.9):      # an old wooden door on dry hinges
    n = int(dur * SR); t = T(n); f = 180 + 120 * np.sin(2 * np.pi * 1.3 * t) + 60 * np.sin(2 * np.pi * 7 * t)
    pulses = (np.sin(2 * np.pi * np.cumsum(f) / SR) > .7).astype(float)
    x = bp(pulses * (1 + .3 * G.standard_normal(n)), 400, 2600) * np.sin(np.pi * t / dur) ** .7
    return x * .35
def steel_set():        # a steel tiffin set down on a mat: a dull knock and a ring
    out = np.zeros(int(.6 * SR)); place(out, thud(150, .25, .45), 0); place(out, clink() * .45, .005); return out
def bangles():          # glass bangles jingling
    out = np.zeros(int(.5 * SR))
    for k in range(6):
        n = int(.18 * SR); t = T(n); f = G.uniform(3800, 6200)
        place(out, np.sin(2 * np.pi * f * t) * np.exp(-t * 35) * .22, k * .045 + G.uniform(0, .02))
    return out
def sizzle(dur):        # oil spitting in a pan
    n = int(dur * SR); t = T(n); x = hp(G.standard_normal(n), 3000) * .12
    pops = (G.random(n) > .9993) * G.uniform(.3, 1, n); x += hp(lp(pops, 6000), 1500) * 3
    return x * np.minimum(1, t / .3) * np.minimum(1, (dur - t) / .3)
def wheels(dur):        # trolley-bag wheels on paving
    n = int(dur * SR); t = T(n); x = lp(G.standard_normal(n), 300) * (1 + .6 * np.sin(2 * np.pi * 14 * t)) * .45
    return x * np.minimum(1, t / .2) * np.minimum(1, (dur - t) / .2)
def bubbles(dur):       # milk-tea coming to the boil
    out = np.zeros(int(dur * SR))
    for k in range(int(dur * 14)):
        n = int(.05 * SR); t = T(n); f = G.uniform(300, 900) * (1 + 3 * t)
        place(out, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 60) * G.uniform(.05, .14), G.uniform(0, dur - .06))
    return out + lp(G.standard_normal(len(out)), 500) * .04
def slurp():
    n = int(.5 * SR); t = T(n); return bp(G.standard_normal(n), 900, 3500) * np.sin(np.pi * t / .5) ** 2 * .25
def rustle(dur=.35):
    n = int(dur * SR); t = T(n); return bp(G.standard_normal(n), 2000, 8000) * (np.abs(np.sin(2 * np.pi * 9 * t)) ** 3) * .4
def ignite():
    n = int(.6 * SR); t = T(n); return bp(G.standard_normal(n), 200, 1500) * np.exp(-t * 4) * np.minimum(1, t / .05) * .5
def birds(dur, seed=1):
    out = np.zeros(int(dur * SR)); R = np.random.default_rng(seed); t0 = R.uniform(0, 1.2)
    while t0 < dur - 1.2: place(out, tweet() * R.uniform(.25, .6), t0); t0 += R.uniform(1.3, 3.2)
    return out
def traffic(dur):       # far-off city: a low rumble and the odd distant horn
    n = int(dur * SR); x = lp(G.standard_normal(n), 220) * .5
    for k in range(max(1, int(dur / 6))):
        hn = int(.35 * SR); ht = T(hn); horn = signal.square(2 * np.pi * G.uniform(380, 520) * ht) * np.sin(np.pi * ht / .35) * .025
        place(x, bp(horn, 300, 1800), G.uniform(0, max(.1, dur - .4)))
    return x

sfx = stereo()
# S0: bangles, the tiffin set down, someone walking away
put(sfx, bangles(), 1.0, .5, .3); put(sfx, steel_set(), 3.12, .9); put(sfx, bangles(), 3.3, .45, .4)
for k in range(5): put(sfx, step(.35 - k * .06), 3.9 + k * .38, 1, .5)
# S1: the bag rolling in; Neha's door creaks open
put(sfx, wheels(2.9), ST(1) + .05, .8, .2)
for k in range(8): put(sfx, step(.4), ST(1) + .2 + k * .36, 1, .1)
put(sfx, creak(.8), 9.85, .9, .3)
for k in range(3): put(sfx, step(.35), 10.2 + k * .32, 1)
# S2: burnt Maggi sizzling; a spoon in the bowl; the light clicks off
put(sfx, sizzle(2.5), ST(2), .8, -.2)
for a in (14.7, 15.15): put(sfx, clink() * .5, a, .5, .2)
put(sfx, tick(), CUE['bhukhe'] + .2, .6)
# S3: the door, the surprise, the tiffin opened (lids)
put(sfx, creak(.75), ST(3) + .4, .9, -.1)
put(sfx, chime(1568, 1.2), CUE['tiffin3'], .25)
for a in (20.45, 20.75, 21.05): put(sfx, clink(), a, .45)
# S4: a tiffin each day; the note unfolded
put(sfx, pop(520), ST(4) + .2, .35); put(sfx, whoosh(.3), CUE['agle2'] - .25, .35); put(sfx, pop(560), CUE['agle2'] + .1, .35)
put(sfx, rustle(), 25.55, .7); put(sfx, sparkle_sfx(), CUE['khana4'] + .05, .3)
# S5: the alarm at five, tiptoeing, a held breath
put(sfx, alarm(), ST(5) + .05, .35, -.3)
for k in range(5): put(sfx, step(.18), 29.35 + k * .26, 1, -.1)
put(sfx, heartbeat(), CUE['chupkar'], .5); put(sfx, heartbeat(), CUE['chupkar'] + .85, .4)
# S6: Aunty up the stairs, the tiffin set down, the door, the jump
for k in range(6): put(sfx, step(.45), ST(6) + .05 + k * .2, 1, .4)
for k in range(5): put(sfx, step(.35), 33.95 + k * .22, 1, .2)
put(sfx, bangles(), 34.9, .4, .1); put(sfx, steel_set(), 35.15, .85)
put(sfx, creak(.6), 35.55, .9, -.2); put(sfx, bangles(), 35.88, .7, .2)
# S7: the daughter in a thought: a soft sparkle
put(sfx, chime(2093, 1.0), CUE['beti'], .2); put(sfx, chime(2637, 1.0), CUE['beti'] + .1, .15)
# S8: skipping down the stairs; plates at Aunty's table
for k in range(9): put(sfx, step(.5), ST(8) + .1 + k * .16, 1, .3)
for a in (47.1, 47.6, 48.15, 48.7): put(sfx, clink() * .6, a, .45, G.uniform(-.3, .3))
# S9: the gas lit, tea boiling, the stir, the sip, the glass set down
put(sfx, ignite(), ST(9) + .05, .8, -.3); put(sfx, bubbles(3.3), ST(9) + .2, .8, -.3)
for k in range(6): put(sfx, clink() * .3, ST(9) + .4 + k * .5, .35, -.3)
put(sfx, slurp(), 52.75, .7, .2); put(sfx, clink(), CUE['kadak'] + .05, .5, .2)
# end card
put(sfx, ding(), SENT[10][1] + .3, .3)

amb = stereo()
rt = lp(G.standard_normal(N), 250) * .3; amb[:, 0] += rt; amb[:, 1] += np.roll(rt, 700)   # room tone under everything
def zone(buf, x, t0, t1, g, pan=0.0, fade=.3):
    n = int((t1 - t0) * SR); x = x[:n]; tt = T(len(x)); e = np.minimum(1, tt / fade) * np.minimum(1, (len(x) / SR - tt) / fade); put(buf, x * e, t0, g, pan)
zone(amb, birds(ST(1) + .5, 1), 0, ST(1), 1.0, .3)
zone(amb, traffic(4) + birds(4, 2), ST(1), 9.8, 1.0)
zone(amb, traffic(3) * .5, 9.8, ST(2), .8)
zone(amb, crickets(5.2) * 2, ST(2), ST(3), 1.0, -.2)
zone(amb, birds(3.5, 3) + traffic(3.5) * .6, ST(3), 20.4, 1.0)
zone(amb, birds(8, 4) + traffic(8) * .5, 20.4, ST(5), .8)
zone(amb, crickets(4.7), ST(5), ST(6), .7)
zone(amb, birds(12, 5) + traffic(12) * .6, ST(6), ST(8) + 2.3, 1.0)
zone(amb, traffic(8) * .4, 46.9, ST(10), .7)
zone(amb, birds(7, 6) + traffic(7) * .5, ST(10), EN(10), .9)
amb = amb / (np.sqrt(np.mean(amb ** 2)) + 1e-9) * 10 ** (-34 / 20)
