# ---------------- music: acoustic guitar, stereo (strings panned across the stage), a small room ----------------
def midi(m): return 440 * 2 ** ((m - 69) / 12)
_bt = T(int(.09 * SR)); BODY = np.zeros(len(_bt)); BODY[0] = 1.0
for f, a, d in [(98, .5, 30), (196, .35, 40), (390, .25, 55), (820, .12, 80), (2400, .05, 120)]: BODY += a * np.sin(2 * np.pi * f * _bt) * np.exp(-_bt * d) * .06
STR = {}
def string(m, bright, mute=False):
    key = (m, bright, mute)
    if key in STR: return STR[key]
    f = midi(m); P = SR / f; Ni = int(P); frac = P - Ni; n = int((.5 if mute else 3.2) * SR)
    exc = G.uniform(-1, 1, Ni); exc = lp(exc, 1800 + 5200 * bright) if Ni > 12 else exc
    d = max(1, int(Ni * .17)); exc = exc - np.roll(exc, d)
    x = np.zeros(n); x[:Ni] = exc
    loss = (.985 if mute else (.9965 if m > 52 else .998))
    a = np.zeros(Ni + 3); a[0] = 1; a[Ni] = -loss * (1 - frac) * .5; a[Ni + 1] = -loss * .5; a[Ni + 2] = -loss * frac * .5
    y = fftconvolve(signal.lfilter([1], a, x), BODY)[:n]
    if mute: y = lp(y, 1600)
    STR[key] = y / (np.max(np.abs(y)) + 1e-9); return STR[key]
mus = stereo()
def note(m, at, dur=2.4, vel=.7, bright=.6, mute=False):
    s = string(m, round(bright, 1), mute); k = min(len(s), int(dur * SR)); x = s[:k].copy(); fo = min(k, int(.06 * SR)); x[-fo:] *= np.linspace(1, 0, fo)
    pan = np.clip((m - 57) / 14, -.6, .6)                                   # low strings left of centre, high strings right
    put(mus, x * vel, at, 1.0, pan); put(mus, x * vel * .35, at + .012, 1.0, -pan)   # a touch of Haas width
CH = {'D': [50, 57, 62, 66], 'G': [43, 47, 50, 55, 59, 67], 'A': [45, 52, 57, 61, 64], 'Bm': [47, 54, 59, 62, 66], 'Em': [40, 47, 52, 55, 59, 64], 'A7': [45, 52, 55, 61, 64], 'F#m': [42, 49, 54, 57, 61, 66]}
def strum(ch, at, down=True, vel=.6, dur=1.6, top=None):
    s = CH[ch] if top is None else CH[ch][-top:]; order = s if down else s[::-1]
    for i, m in enumerate(order): note(m, at + i * (.011 if down else .008) + G.uniform(0, .003), dur, vel * (1 if down else .7) * (1 - .04 * i), .55 if down else .7)
def shaker(at, vel=.1):
    n = int(.06 * SR); tt = T(n); put(mus, bp(G.standard_normal(n), 4000, 10000) * np.sin(np.pi * tt / .06) ** 2 * vel, at, 1, .35)
BT = 60 / 96
def strummed(t0, t1, prog, vel=.6, dense=True, shake=True):
    pat = [(0, 1), (2, 1), (3, 0), (5, 0), (6, 1), (7, 0)] if dense else [(0, 1), (4, 1)]
    t, bar = t0, 0
    while t < t1 - .1:
        ch = prog[bar % len(prog)]; note(CH[ch][0] - (12 if CH[ch][0] > 47 else 0), t, 1.8, vel * .8, .4)
        for e, dn in pat:
            tt = t + e * BT / 2
            if tt < t1 - .05: strum(ch, tt, bool(dn), vel * (1 if e == 0 else .8), 1.4, None if dn else 3)
        if shake:
            for e in range(8):
                if t + e * BT / 2 < t1: shaker(t + e * BT / 2, .09 if e % 2 else .05)
        t += 4 * BT; bar += 1
def picked(t0, t1, prog, vel=.5, beat=.62):
    t, bar = t0, 0
    while t < t1 - .1:
        s = CH[prog[bar % len(prog)]]; seq = [s[0], s[-3], s[-2], s[-1], s[-2], s[-3], s[-1], s[-2]]
        for e, m in enumerate(seq):
            if t + e * beat / 2 < t1 - .05: note(m, t + e * beat / 2, 2.2, vel * (1 if e == 0 else .62), .45)
        t += 4 * beat; bar += 1
def sneak(t0, t1, vel=.55):
    line_ = [47, 47, 50, 49, 48, 47, 45, 46]; t, k = t0, 0
    while t < t1 - .05: note(line_[k % 8], t, .3, vel, .4, mute=True); note(line_[k % 8] + 7, t + BT / 2, .25, vel * .5, .4, mute=True); t += BT; k += 1

CH.update({'Em': [40, 47, 52, 55, 59, 64], 'C': [48, 52, 55, 60, 64], 'Am': [45, 52, 57, 60, 64], 'B7': [47, 51, 57, 59, 63], 'Bb': [46, 53, 58, 62, 65], 'F': [41, 48, 53, 57, 60, 65], 'Dm': [50, 57, 62, 65]})
