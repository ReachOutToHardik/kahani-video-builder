
# ---- "कुआँ": horror score — dark chords, tremolo strings, a detuned music-box lullaby, low piano, a ghost choir,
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

# ---- 0: the rule — music box lullaby over a low Am string pad
strings(0, ST(1) + .4, 'Am', .45, 2.0, 1.0, 0, 1100)
lullaby(.25, LULL_A, .44, .42); piano(.2, 33, .5)
screech(CUE['jawab'] - .05, 1.2, .22)
# ---- 1: the village by day — guitar, Am F C E (uneasy even in daylight), the lullaby far away
arp(ST(1), ST(2), ['Am', 'F', 'C', 'E'], .25, .72)
lullaby(ST(1) + .3, LULL_B, .44, .12, .3)
# ---- 2: the old well — strings Dm → E7, the choir, a low piano
strings(ST(2), ST(2) + 2.6, 'Dm', .45, 1.0, 1.0, 0, 1400); strings(ST(2) + 2.5, ST(3) + .3, 'E7', .5, .8, 1.0, 5, 1500)
choir(ST(2) + .4, ST(3) + .2, [57, 64], .35); piano(CUE['kuan2'], 33, .55); piano(CUE['kuan2'] + 2.6, 28, .45)
# ---- 3: Dadi's warning — slow arpeggios Am Dm E7 Am, the lullaby returns on "बुलाए"
arp(ST(3), ST(4), ['Am', 'Dm', 'E7', 'Am'], .27, .78)
strings(ST(3), ST(4), 'Am', .2, 2.0, 1.0, 0, 900)
lullaby(19.9, LULL_A[:9], .4, .3, .2)
# ---- 4: Aarav laughs it off — lighter: Am G F E (the falling line)
arp(ST(4), ST(5) - .3, ['Am', 'G', 'F', 'E'], .24, .62)
# ---- 5: midnight — a ticking low pulse, strings Am → Bb (half a step up: dread), tremolo once the voice calls
for k in range(int((ST(6) - ST(5)) / .5)): piano(ST(5) + k * .5, 33 if k % 2 == 0 else 34, .22 + .012 * k, 1.2)
strings(ST(5), CUE['awaz5'] - .2, 'Am', .4, 1.2, .5, 0, 1200)
strings(CUE['awaz5'] - .4, ST(6) + .3, 'Bb', .55, .5, .6, 7, 1700)
# ---- 6: it was Maa's voice — the hit
lowhit(CUE['maa6'] - .02, 'clus', .75); screech(CUE['maa6'], 2.0, .4)
# ---- 7: Maa is 300 km away — the lullaby, broken and out of tune, over a low Fm
strings(ST(7), ST(8) + .3, 'Fm', .35, .8, 1.0, 0, 1000)
lullaby(ST(7) + .1, LULL_B[:8], .4, .38, 0, -.8)
# ---- 8: the crying from the well — the choir, strings climbing Am → Bbm → Bm, a heartbeat, the shock on "कुएँ"
choir(ST(8), CUE['kuen8'], [57, 60, 64], .4, (650, 1080, 2650))
strings(ST(8), ST(8) + 1.9, 'Am', .4, .8, .3, 6, 1400); strings(ST(8) + 1.8, ST(8) + 3.6, 'Bbm', .5, .3, .3, 8, 1700)
strings(ST(8) + 3.5, CUE['kuen8'] + .1, 'Bm', .6, .3, .2, 10, 2000, rise=1)
for k in range(int((CUE['kuen8'] - ST(8)) / .7)): piano(ST(8) + k * .7, 28, .3, 1.0)
lowhit(CUE['kuen8'], 'clus', .8); screech(CUE['kuen8'], 2.2, .5)
# ---- 9: the hand on the chain — tremolo strings rising, a faster pulse, the grab
strings(ST(9), CUE['kalai'] + .05, 'Adim', .5, .6, .2, 9, 1800, rise=1)
t_ = ST(9)
while t_ < CUE['kalai'] - .1: piano(t_, 33, .3, .8); t_ += max(.22, .55 - (t_ - ST(9)) * .08)
lowhit(CUE['kalai'] - .02, 'Bdim', .8); screech(CUE['kalai'], 1.4, .35)
# ---- 10: "she called this evening" — only a soft, low, unresolved chord
strings(ST(10), ST(11) + .6, 'Bdim', .3, 1.2, 1.4, 0, 900); piano(ST(10) + .1, 35, .35)
# ---- 11: everything goes still — one music-box note, then silence on "शांत"
musicbox(ST(11) + .4, 76, .3, -.4); strings(ST(11), CUE['shant'] + .25, 'Am', .25, .5, .6, 0, 800)
# ---- 12: morning — a lonely guitar, Am Fmaj7 Dm E, the lullaby very faint
arp(ST(12) + .15, ST(13), ['Am', 'Fmaj7', 'Dm', 'E'], .22, .85)
strings(ST(12) + .2, ST(13) + .2, 'Am', .18, 2.0, 1.0, 0, 900)
lullaby(ST(12) + 1.0, LULL_A[:6], .5, .14, 0, -.5)
# ---- 13: the trail — strings swell Dm → Bb → E with the choir, the last shock on "कभी", the lullaby's last notes
strings(ST(13), ST(13) + 1.9, 'Dm', .4, .8, .3, 0, 1300); strings(ST(13) + 1.8, ST(13) + 3.6, 'Bb', .5, .3, .3, 6, 1600)
strings(ST(13) + 3.5, CUE['kabhi'] + .05, 'E', .65, .3, .2, 9, 2100, rise=1)
choir(ST(13) + .5, CUE['kabhi'], [52, 59, 64], .4)
lowhit(CUE['kabhi'], 'clus', .9); screech(CUE['kabhi'], 2.4, .5)
lullaby(CUE['kabhi'] + 1.4, [76, 72, 69], .55, .3, 0, -1.2)
strings(CUE['kabhi'] + .8, EN(13), 'Am', .25, .8, 1.2, 0, 700)
# hard silence from "शांत" until the morning
mus[int((CUE['shant'] + .25) * SR):int((ST(12) + .1) * SR)] *= 0
