
# ---- "रूम नंबर 13": horror score — dark chords, tremolo strings, a detuned music-box lullaby, low piano, a ghost choir,
#      screeching string clusters on the shocks, and hard silence on "शांत" ----
CH.update({'E': [40, 47, 52, 56, 59, 64], 'E7': [40, 47, 50, 56, 59, 64], 'Fmaj7': [41, 48, 52, 57, 60, 64], 'G': [43, 47, 50, 55, 59, 67]})
# chord voicings for the strings (midi notes)
PADS = {
  'Am': [45, 52, 57, 60, 64], 'F': [41, 48, 53, 57, 60], 'Dm': [38, 50, 57, 62, 65], 'E': [40, 52, 56, 59, 64],
  'E7': [40, 50, 56, 59, 62], 'Bb': [46, 53, 58, 62, 65], 'Bdim': [47, 50, 53, 59, 62], 'Adim': [45, 51, 57, 60, 63],
  'Bbm': [46, 53, 58, 61, 65], 'Bm': [47, 54, 59, 62, 66], 'C': [48, 52, 55, 60, 64], 'Fm': [41, 48, 53, 56, 60],
  'clus': [45, 46, 51, 52, 57],   # A Bb Eb E A: the "wrong" chord
}
def _saw(f, n, ph=0.0): return signal.sawtooth(2 * np.pi * np.cumsum(f) / SR + ph)
def strings(t0, t1, ch, g=.5, att=1.2, rel=1.0, trem=0.0, bright=1600, rise=0.0):
    """a string section holding a chord: 3 detuned saws per note, vibrato, optional tremolo, optional slow pitch rise"""
    n = int((t1 - t0) * SR)
    if n <= 0: return
    t = T(n); dur = n / SR; e = np.minimum(1, t / att) * np.minimum(1, np.maximum(0, dur - t) / rel)
    if trem: e = e * (.55 + .45 * np.sin(2 * np.pi * trem * t) ** 2)
    L = np.zeros(n); R = np.zeros(n)
    for k, m in enumerate(PADS[ch] if isinstance(ch, str) else ch):
        for d, side in ((-.006, -1), (0, 0), (.0065, 1)):
            f = midi(m) * (1 + d) * (1 + rise * t / dur * .06) * (1 + .0035 * np.sin(2 * np.pi * (5.0 + k * .3) * t + k + d * 400))
            v = _saw(f, n, G.uniform(0, 6.28)) / (1 + k * .15)
            L += v * (1 - .35 * side); R += v * (1 + .35 * side)
    L = lp(lp(L, bright), bright * 1.4) * e; R = lp(lp(R, bright), bright * 1.4) * e
    i = int(t0 * SR); j = min(N, i + n); mus[i:j, 0] += L[:j - i] * g * .06; mus[i:j, 1] += R[:j - i] * g * .06
def musicbox(at, m, vel=.5, detune=0.0, pan=.35):
    """a music-box tine: bright, fast decay, slightly out of tune (detune in semitones, drifting)"""
    n = int(2.2 * SR); t = T(n); f = midi(m + detune) * (1 + .003 * np.sin(2 * np.pi * .8 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) * np.exp(-t * 2.2) + .45 * np.sin(ph * 2.0) * np.exp(-t * 4) + .3 * np.sin(ph * 5.43) * np.exp(-t * 9) + .12 * np.sin(ph * 8.9) * np.exp(-t * 14))
    x *= np.minimum(1, t / .002); put(mus, x * vel * .5, at, 1.0, pan); put(mus, x * vel * .2, at + .19, 1.0, -pan)   # a far echo
def piano(at, m, vel=.6, dur=4.0):
    """a low piano note, a little out of tune"""
    n = int(dur * SR); t = T(n); f0 = midi(m); x = np.zeros(n)
    for k in range(1, 9):
        fk = f0 * k * np.sqrt(1 + .0004 * k * k); x += np.sin(2 * np.pi * fk * t + k) / k ** 1.1 * np.exp(-t * (.7 + .5 * k))
    x += lp(G.standard_normal(n), 1200) * np.exp(-t * 60) * .3
    put(mus, x * vel * .5 * np.minimum(1, t / .003), at, 1.0, -.25)
def choir(t0, t1, notes, g=.4, vowel=(800, 1150, 2900)):
    """a ghostly 'aah' choir (formant-filtered voices with slow vibrato)"""
    n = int((t1 - t0) * SR)
    if n <= 0: return
    t = T(n); dur = n / SR; e = np.minimum(1, t / 1.6) * np.minimum(1, np.maximum(0, dur - t) / 1.4); src = np.zeros(n)
    for k, m in enumerate(notes):
        for d in (-.008, .007):
            src += _saw(midi(m) * (1 + d) * (1 + .006 * np.sin(2 * np.pi * (4.6 + k * .4) * t + k)), n, G.uniform(0, 6.28))
    x = sum(a * bp(src, fq * .9, fq * 1.1) for fq, a in zip(vowel, (1, .55, .2))) * e
    put(mus, x * g * .25, t0, 1.0, -.2); put(mus, x * g * .2, t0 + .03, 1.0, .35)
def screech(at, dur=1.8, g=.5):
    """the horror-film violin cluster: high, dissonant, sliding up, tremolo"""
    n = int(dur * SR); t = T(n); x = np.zeros(n)
    for k, m in enumerate([84, 85, 87, 88, 90]):
        f = midi(m) * (1 + .12 * (t / dur) ** 1.5) * (1 + .01 * np.sin(2 * np.pi * (6 + k) * t))
        x += _saw(f, n, k)
    x = bp(x, 1800, 7500) * (.6 + .4 * np.sin(2 * np.pi * 13 * t) ** 2) * np.minimum(1, t / .015) * np.exp(-t * 1.6)
    put(mus, x * g * .2, at, 1.0, .25); put(mus, x * g * .16, at + .02, 1.0, -.3)
def lowhit(at, ch='clus', g=.7):
    """an orchestral-style hit: low piano cluster + a short loud string chord"""
    for m in [33, 34, 45]: piano(at, m, g * .8, 5)
    strings(at, at + 1.6, ch, g * 1.4, .01, 1.4, 0, 2400)
def lullaby(t0, phrase, beat=.42, vel=.45, detune=0.0, drift=0.0):
    """the music-box lullaby (A minor, 3/4); drift makes it go more and more out of tune"""
    t = t0
    for k, m in enumerate(phrase):
        if m: musicbox(t, m, vel * (1 if k % 3 == 0 else .75), detune + drift * k / max(1, len(phrase)))
        t += beat
LULL_A = [76, 72, 69, 71, 68, 64, 69, 72, 76, 74, 0, 0]
LULL_B = [77, 76, 74, 72, 71, 69, 68, 71, 64, 69, 0, 0]
def arp(t0, t1, prog, vel=.28, beat=.75):
    """slow dark guitar arpeggios, one chord per bar"""
    picked(t0, t1, prog, vel, beat)

# ---- 0: the corridor — a low Am string drone, the music box far away, a low piano; a screech on "क्यों"
strings(0, ST(1) + .4, 'Am', .42, 2.0, 1.0, 0, 1000); piano(.15, 33, .5)
lullaby(.3, LULL_A, .44, .3, 0, -.3)
screech(CUE['kyun'] - .05, 1.0, .22)
# ---- 1: Rohan arrives, a friend, late-night talk — warmer: guitar Am F C G, a little lullaby, still uneasy underneath
arp(ST(1) + .1, ST(2), ['Am', 'F', 'C', 'G'], .26, .7)
strings(ST(1), ST(2), 'Am', .14, 2.0, 1.0, 0, 800)
# ---- 2: midnight — a ticking low pulse; strings Am → Bb tremolo as he walks the corridor; the hit when the door appears
for k in range(int((CUE['darwaza'] - ST(2)) / .5)): piano(ST(2) + k * .5, 33 if k % 2 == 0 else 34, .2 + .01 * k, 1.2)
strings(ST(2), ST(2) + 3.6, 'Am', .35, 1.2, .5, 0, 1100)
strings(ST(2) + 3.4, CUE['darwaza'] + .1, 'Bb', .5, .6, .3, 7, 1600, rise=1)
lowhit(CUE['darwaza'] - .02, 'clus', .65); screech(CUE['darwaza'], 1.5, .3)
# ---- 3: 13 — only the choir, a held breath; a low piano on "तेरह"
choir(ST(3), ST(4) + .4, [57, 64], .35); piano(CUE['terah'] - .02, 28, .6, 5)
# ---- 4: inside room 13 — Fm strings, the broken lullaby
strings(ST(4), ST(5) + .3, 'Fm', .35, .8, 1.0, 0, 1000)
lullaby(ST(4) + .4, LULL_B[:8], .42, .3, 0, -.9)
# ---- 5: the sheet — climbing tremolo Am → Bbm → Bm, a pulse, near-silence before the pull, the hit on "अपना"
strings(ST(5), ST(5) + 1.5, 'Am', .4, .6, .3, 6, 1400, rise=1); strings(ST(5) + 1.4, CUE['hatai'] + .1, 'Bbm', .55, .2, .2, 9, 1800, rise=1)
for k in range(int((CUE['hatai'] - ST(5)) / .45)): piano(ST(5) + k * .45, 28, .3, .8)
strings(CUE['hatai'] + .25, CUE['apna'] + .05, 'Bm', .3, .8, .1, 11, 2200, rise=1)
lowhit(CUE['apna'] - .02, 'clus', .9); screech(CUE['apna'], 2.2, .5)
# ---- 6: the register — a low drone, the lullaby out of tune, piano on the name, a stab on the year
strings(ST(6), ST(7) + .3, 'Bdim', .3, 1.0, .8, 0, 900); choir(ST(6) + .5, ST(7), [52, 59], .25, (650, 1080, 2650))
lullaby(ST(6) + .3, LULL_A[:9], .4, .28, 0, -1.0)
piano(CUE['verma'] - .02, 33, .6, 4); lowhit(CUE['attha'] - .02, 'Bdim', .55)
# ---- 7: he runs — tremolo rising fast, a racing pulse
strings(ST(7), ST(8) + .1, 'Adim', .55, .2, .2, 11, 2000, rise=1)
t_ = ST(7)
while t_ < ST(8) - .1: piano(t_, 33, .32, .7); t_ += max(.18, .4 - (t_ - ST(7)) * .06)
# ---- 8: Vikas looks through him — everything drops to a thin low chord and the choir
strings(ST(8), ST(9) + .4, 'Bbm', .22, .3, 1.2, 0, 700); choir(ST(8) + .6, ST(9) + .2, [58, 65], .3)
# ---- 9: morning — a lonely guitar, Am Fmaj7 Dm E
arp(ST(9) + .1, ST(10), ['Am', 'Fmaj7', 'Dm', 'E'], .22, .82)
strings(ST(9) + .2, ST(10) + .2, 'Am', .16, 2.0, 1.0, 0, 900)
# ---- 10: the warden goes quiet — silence, one low note, then the swell into "मौत"
piano(CUE['chup'] + .3, 33, .45, 4)
strings(CUE['chup'] + 1.2, CUE['maut'] + .05, 'E', .5, 1.5, .2, 8, 1900, rise=1); choir(CUE['chup'] + 1.5, CUE['maut'], [52, 59, 64], .35)
lowhit(CUE['maut'] - .02, 'clus', .85); screech(CUE['maut'], 2.0, .45)
strings(CUE['maut'] + .6, ST(11) + .3, 'Am', .25, .6, 1.0, 0, 800)
# ---- 11: who was he talking to? — the lullaby's last notes, a rising drone, the last hit as he vanishes
strings(ST(11), 62.6, 'Am', .3, 1.0, .1, 6, 1500, rise=1)
lullaby(ST(11) + .3, [76, 72, 69, 71, 68, 64], .5, .3, 0, -1.2)
lowhit(62.6, 'clus', .9); screech(62.6, 2.0, .45)
musicbox(EN(11) - 1.0, 76, .3, -.5)
# silence before the pull, and after the last hit dies away
mus[int((CUE['hatai'] + .35) * SR):int((CUE['apna'] - 1.0) * SR)] *= .35
