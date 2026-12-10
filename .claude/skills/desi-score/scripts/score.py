# ---------- desi-score: a real-instrument film score for a reel, composed and played in Python ----------
# usage: python score.py <reel_dir> [--key D] [--seed N] [--out audio/music.wav]
# Reads the reel's web/timing.js (SENT, CUE) and its music.py (the same calls as desi-stick-reels moods:
# warm(t0, t1), sad(...), sting(at), resolve(at), ...), composes a score that lands every mood change on a
# downbeat, plays it with sampled instruments from assets/*.sf2 (plus a modelled tabla), adds a room reverb,
# and writes a stem at the level the reel's master.sh expects.
import sys, os, re, json, math, argparse, numpy as np, soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from sf2 import SF2

ap = argparse.ArgumentParser(); ap.add_argument('reel'); ap.add_argument('--key', default='D'); ap.add_argument('--seed', type=int, default=None)
ap.add_argument('--out', default='audio/music.wav'); ap.add_argument('--dur', type=float, default=None); ap.add_argument('--plan', default='music.py')
A = ap.parse_args()
os.chdir(A.reel)
SR = 44100
SENT = json.loads(re.search(r'SENT = (\[.*\]);', open('web/timing.js', encoding='utf-8').read()).group(1))
CUE = json.loads(re.search(r'CUE = (\{.*\});', open('web/timing.js', encoding='utf-8').read()).group(1))
LEAD = .12
def ST(i): return 0 if i == 0 else SENT[i][0] - LEAD
def EN(i): return SENT[i][1] + 2.4 if i == len(SENT) - 1 else ST(i + 1)
if A.dur: DUR = A.dur
elif os.path.exists('audio/sfx.wav'): DUR = sf.info('audio/sfx.wav').duration
else: DUR = EN(len(SENT) - 1)
N = int(DUR * SR) + 1
SEED = A.seed if A.seed is not None else sum(map(ord, os.path.basename(os.getcwd())))
R = np.random.default_rng(SEED)

# ---------------- instruments ----------------
ASSETS = os.path.join(HERE, '..', 'assets')
GM = SF2(os.path.join(ASSETS, 'GeneralUser-GS.sf2'), SR)
EXTRA = {}   # assets/extra/<role>.sf2 replaces a role's instrument (bansuri, sitar, shehnai, harmonium, santoor, flute ...)
xd = os.path.join(ASSETS, 'extra')
if os.path.isdir(xd):
    for f in os.listdir(xd):
        if f.lower().endswith('.sf2'):
            try: b = SF2(os.path.join(xd, f), SR); EXTRA[os.path.splitext(f)[0].lower()] = (b, sorted(b.presets)[0])
            except Exception as e: print('skip extra', f, e)
ROLES = {  # role: (bank, program) in GeneralUser GS, gain, pan
    'nylon': ((0, 24), .9, -.25), 'steel': ((0, 25), .75, -.2), 'piano': ((0, 0), .8, .1), 'strings': ((0, 49), .55, 0),
    'fastStrings': ((0, 48), .5, 0), 'pizz': ((0, 45), .7, .2), 'harp': ((0, 46), .7, .3), 'celesta': ((0, 8), .45, .35),
    'flute': ((0, 73), .5, .25), 'bansuri': ((0, 75), .5, .25), 'sitar': ((0, 104), .55, -.3), 'shehnai': ((0, 111), .35, .25),
    'santoor': ((0, 15), .5, -.3), 'harmonium': ((0, 20), .4, -.1), 'bass': ((0, 32), .9, 0), 'marimba': ((0, 12), .6, -.2),
    'pad': ((0, 89), .35, 0), 'timpani': ((0, 47), .8, 0), 'taiko': ((0, 116), .6, 0), 'choir': ((0, 52), .3, 0),
    'drums': ((128, 0), .55, 0), 'orch': ((128, 48), .6, 0),
    'brass': ((0, 61), .45, -.1), 'lowStrings': ((0, 49), .6, 0),
}
BUS = {r: np.zeros((N, 2), np.float32) for r in list(ROLES) + ['tabla']}

def _mix(buf, x, at, g=1.0):
    i = int(at * SR)
    if i >= N or i + len(x) <= 0: return
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), N - i); buf[i:i + n] += x[:n] * g

def play(role, key, at, dur, vel):
    """One sampled note on a role's bus. vel 0..1."""
    v = int(np.clip(vel * 127, 1, 127)); key = int(key)
    if role in EXTRA:
        b, (bank, prog) = EXTRA[role]; x = b.note(bank, prog, key, v, dur)
    else:
        (bank, prog), _, _ = ROLES[role]; x = GM.note(bank, prog, key, v, dur)
    _mix(BUS[role], x, at)

# ---------------- a modelled tabla (dayan + bayan), tuned to the key ----------------
def _dec(n, s): return np.exp(-np.arange(n) / SR / s)
def tabla(stroke, at, vel=.6):
    n = int(.9 * SR); t = np.arange(n) / SR; x = np.zeros(n)
    sa = TONIC_HZ * 1.0                         # the dayan is tuned to Sa
    click = sosfilt(butter(2, [2000, 6000], 'band', fs=SR, output='sos'), R.standard_normal(n)) * _dec(n, .004)
    if stroke in ('na', 'ta', 'dha'):          # ringing rim stroke: harmonic partials from the syahi
        for k, (h, d, a) in enumerate([(1, .45, 1), (2, .3, .55), (3, .22, .4), (4, .16, .3), (5, .1, .2)]): x += a * np.sin(2 * np.pi * sa * h * t + k) * _dec(n, d)
        x += click * .5
    if stroke in ('tin', 'dhin'):              # softer, damped
        for h, d, a in [(1, .18, .8), (2, .12, .5), (3, .08, .3)]: x += a * np.sin(2 * np.pi * sa * h * t) * _dec(n, d)
        x += click * .3
    if stroke in ('ge', 'dha', 'dhin'):        # the bayan: a low boom that glides up (meend)
        f = 95 * (1 + .18 * (1 - np.exp(-t / .08))); ph = 2 * np.pi * np.cumsum(f) / SR
        x += 1.3 * np.sin(ph) * _dec(n, .38) + .3 * np.sin(2 * ph) * _dec(n, .2)
    if stroke in ('ka', 'ke'):                 # closed bayan slap
        x += sosfilt(butter(2, 700, 'low', fs=SR, output='sos'), R.standard_normal(n)) * _dec(n, .03) * 2.2
    if stroke == 'tit':
        x += click * 1.2 + np.sin(2 * np.pi * sa * 2.4 * t) * _dec(n, .03) * .4
    x = x / 4 * vel
    pan = -.15 if stroke in ('ge', 'ka', 'ke') else .15
    _mix(BUS['tabla'], np.stack([x * (1 - pan), x * (1 + pan)], 1).astype(np.float32), at)

# ---------------- harmony (everything lives in one key: major + its relative minor, so mood changes stay smooth) ----------------
NOTE = dict(C=0, Db=1, D=2, Eb=3, E=4, F=5, Gb=6, G=7, Ab=8, A=9, Bb=10, B=11)
TONIC = 48 + NOTE.get(A.key, 2)                      # e.g. D3 = 50
TONIC_HZ = 440 * 2 ** ((TONIC + 12 - 69) / 12)        # tabla Sa an octave up
SCALE = [0, 2, 4, 5, 7, 9, 11]
CH = {'I': (0, 'M'), 'ii': (2, 'm'), 'iii': (4, 'm'), 'III': (4, 'M'), 'IV': (5, 'M'), 'V': (7, 'M'), 'vi': (9, 'm'),
      'bVI': (8, 'M'), 'bVII': (10, 'M'), 'v': (7, 'm'), 'iv': (5, 'm'), 'II': (2, 'M')}
def chord(sym):
    r, q = CH[sym]; return r, [0, 4 if q == 'M' else 3, 7]
def tones(sym, lo, hi):
    r, iv = chord(sym); out = [TONIC + r + i + 12 * o for o in range(-3, 5) for i in iv]
    return sorted(m for m in out if lo <= m <= hi)
def in_scale(m): return (m - TONIC) % 12 in SCALE

# ---------------- moods: tempo, progression, layers ----------------
MOODS = {
    'warm':      dict(bpm=80,  prog=['I', 'V', 'vi', 'IV'],   layers=['arp:nylon', 'pad:strings:.5', 'bass', 'melody:flute:.45', 'tabla:soft']),
    'carefree':  dict(bpm=104, prog=['I', 'IV', 'V', 'IV'],   layers=['strum:steel', 'bass', 'tabla:keherwa', 'shaker', 'melody:flute:.55']),
    'doubt':     dict(bpm=76,  prog=['vi', 'ii', 'III', 'vi'], layers=['arp:piano:.7', 'pad:pad', 'pad:strings:.45', 'bass:soft']),
    'night':     dict(bpm=66,  prog=['vi', 'IV', 'I', 'V'],   layers=['arp:piano:.6', 'pad:pad', 'sparkle:celesta']),
    'sad':       dict(bpm=64,  prog=['vi', 'IV', 'I', 'V'],   layers=['arp:piano:.75', 'pad:strings:.6', 'bass:soft', 'melody:bansuri:.5']),
    'tense':     dict(bpm=96,  prog=['vi', 'vi', 'bVI', 'V'], layers=['ostinato:fastStrings', 'pedal:strings', 'pulse:timpani', 'tabla:ge', 'build']),
    'searching': dict(bpm=92,  prog=['vi', 'IV', 'ii', 'III'], layers=['ostinato:marimba', 'ostinato:pizz:.6', 'bass:soft', 'shaker', 'pad:pad:.5']),
    'fixing':    dict(bpm=98,  prog=['IV', 'I', 'V', 'vi'],   layers=['strum:nylon', 'chords:piano', 'bass', 'tabla:keherwa', 'pad:strings:.5', 'melody:sitar:.45']),
    'hopeful':   dict(bpm=88,  prog=['I', 'V', 'vi', 'IV'],   layers=['arp:nylon', 'chords:piano:.6', 'bass', 'pad:strings:.55', 'tabla:soft', 'melody:santoor:.5']),
    'ending':    dict(bpm=100, prog=['I', 'V', 'IV', 'I'],    layers=['strum:steel', 'chords:piano:.6', 'bass', 'tabla:keherwa', 'pad:strings:.6', 'melody:flute:.6', 'final']),
    # with a recurring THEME (the reel's own leitmotif), a drone and richer chords: for kings, sages, old tales
    'mystic':    dict(bpm=60,  prog=['vi', 'IV', 'I', 'V'],   layers=['drone:harmonium', 'pad:strings:.55', 'arp:harp:.4', 'sparkle:celesta', 'theme:bansuri:.6']),
    'royal':     dict(bpm=74,  prog=['I', 'IV', 'bVII', 'IV'], layers=['drone:sitar', 'lush:strings:.7', 'arp:harp:.5', 'bass:soft', 'tabla:ge', 'theme:shehnai:.6']),
    'wisdom':    dict(bpm=72,  prog=['I', 'vi', 'IV', 'V'],   layers=['drone:sitar', 'arp:santoor:.6', 'lush:strings:.6', 'bass:soft', 'tabla:soft', 'theme:bansuri:.6']),
    'thriller':  dict(bpm=112, prog=['vi', 'vi', 'bVI', 'V'], layers=['ost16:fastStrings', 'pedal:strings', 'pad:choir:.8', 'taikohits', 'brass:brass', 'tabla:ge', 'build']),
    'finale':    dict(bpm=72,  prog=['I', 'IV', 'bVII', 'I'], layers=['drone:sitar', 'lush:strings:.75', 'arp:harp:.55', 'bass', 'tabla:soft', 'theme:bansuri:.65', 'final']),
}
# the reel's leitmotif: (semitones above Sa, start beat, length in beats) over two bars; a reel's music.py may set its own THEME
THEME = [(4, 0, 1), (7, 1, .5), (9, 1.5, .5), (7, 2, 1), (4, 3, .5), (2, 3.5, .5), (0, 4, 2), (2, 6, .5), (4, 6.5, 1.5)]
MUSIC_DB = -22   # the stem's level for master.sh; a reel's music.py may raise it for a fuller score
SECTIONS, HITS = [], []
def _sec(mood):
    def f(t0, t1, vel=None): SECTIONS.append([float(t0), float(t1), mood, vel])
    return f
for _m in MOODS: globals()[_m] = _sec(_m)
def stab(at, ch='vi', vel=.5):
    HITS.append(('stab', float(at), {'Am': 'vi', 'Em': 'ii', 'Bm': 'vi', 'G': 'IV', 'D': 'I'}.get(ch, ch if ch in CH else 'vi'), vel))
def sting(at): HITS.append(('sting', float(at), None, .7))
def resolve(at): HITS.append(('resolve', float(at), None, .7))
def flourish(at): HITS.append(('flourish', float(at), None, .6))
def motif(at, role='bansuri', bt=.8, vel=.6): HITS.append(('theme', float(at), (role, bt), vel))   # the THEME, once, anywhere

# the reel's own music plan (same calls as before)
plan = open(A.plan, encoding='utf-8').read()
exec(compile(plan, A.plan, 'exec'), globals())
SECTIONS.sort(key=lambda s: s[0])

# ---------------- patterns ----------------
def guitar_voicing(sym):
    r, iv = chord(sym); root = TONIC - 12 + r
    while root < 40: root += 12
    while root > 51: root -= 12
    v = [root, root + 7, root + 12, root + 12 + iv[1], root + 19, root + 24]
    return [m for m in v if m <= 74]

def strum(role, sym, at, down, vel, dur):
    v = guitar_voicing(sym); v = v if down else v[::-1][:4]
    for k, m in enumerate(v): play(role, m, at + k * (.011 if down else .008), dur, vel * (1 - k * .03))

def bar_layers(spec, sym, nxt, b0, bt, bi, nb, vel, layer, last_bar):
    kind, *opt = layer.split(':')
    role = opt[0] if opt else None; g = float(opt[1]) if len(opt) > 1 else 1.0
    if kind == 'arp':
        v = guitar_voicing(sym) if role == 'nylon' else tones(sym, TONIC + 2, TONIC + 26)
        pat = [0, 2, 3, 1, 2, 3, 1, 2] if role == 'nylon' else [0, 1, 2, 3, 2, 1, 2, 3]
        for k, p in enumerate(pat):
            m = v[min(p if role == 'nylon' else p, len(v) - 1)] if role == 'nylon' else v[min(p, len(v) - 1)]
            if role == 'nylon' and k == 0: m = v[0]
            play(role, m, b0 + k * bt / 2 + (R.random() - .5) * .008, bt * 1.2, vel * g * (.85 if k % 2 else 1) * (.9 + .1 * R.random()))
    elif kind == 'strum':
        for beat, down, acc in [(0, 1, 1), (1, 1, .7), (1.5, 0, .55), (2.5, 0, .6), (3, 1, .75), (3.5, 0, .55)]:
            strum(role, sym, b0 + beat * bt, down, vel * acc * g * .85, bt * .9)
    elif kind == 'chords':
        for beat in (0, 2):
            for m in tones(sym, TONIC + 7, TONIC + 22): play(role, m, b0 + beat * bt, bt * 1.9, vel * g * .55)
    elif kind == 'pad':
        for m in tones(sym, TONIC - 2, TONIC + 16): play(role, m, b0, bt * 4.05, vel * g * .6)
    elif kind == 'bass':
        r, _ = chord(sym); root = TONIC - 24 + r
        while root < 36: root += 12
        soft = role == 'soft'
        play('bass', root, b0, bt * (3.8 if soft else 1.8), vel * (.6 if soft else .85))
        if not soft: play('bass', root + 7 if R.random() > .4 else root, b0 + 2 * bt, bt * 1.6, vel * .7)
    elif kind == 'ostinato':
        v = tones(sym, TONIC + 5, TONIC + 24)
        for k in range(8):
            play(role, v[(k * 2 + (k // 4)) % len(v)], b0 + k * bt / 2, bt * .4, vel * g * (1 if k % 4 == 0 else .7))
    elif kind == 'pedal':
        r, _ = chord(sym); play(role, TONIC - 12 + 9 if bi % 2 == 0 else TONIC - 12 + r, b0, bt * 4.05, vel * .55)
    elif kind == 'pulse':
        root = TONIC - 12 + 9
        for beat in (0, 2): play(role, root if role == 'timpani' else root, b0 + beat * bt, bt * .9, vel * (1 if beat == 0 else .7))
        play('taiko', 0 + 60, b0 + 3.5 * bt, bt * .5, vel * .3)
    elif kind == 'shaker':
        for k in range(8): play('drums', 70, b0 + k * bt / 2, .1, vel * (.45 if k % 2 else .3))
    elif kind == 'sparkle':
        if bi % 2 == 1:
            for k, m in enumerate(tones(sym, TONIC + 24, TONIC + 36)[:3]): play(role, m, b0 + (1 + k) * bt * .5, bt, vel * .45)
    elif kind == 'tabla':
        if role == 'keherwa':      # dha ge na ti | na ka dhi na  (8ths)
            seq = ['dha', 'ge', 'na', 'tin', 'na', 'ka', 'dhin', 'na']
            for k, s in enumerate(seq): tabla(s, b0 + k * bt / 2, vel * (1 if k in (0, 6) else .65))
            if bi % 4 == 3: tabla('tit', b0 + 3.75 * bt, vel * .5)
        elif role == 'soft':
            for k, s in [(0, 'dha'), (3, 'na'), (4, 'tin'), (6, 'na')]: tabla(s, b0 + k * bt / 2, vel * .55)
        elif role == 'ge':
            for k in (0, 3, 6): tabla('ge', b0 + k * bt / 2, vel * .7)
    elif kind == 'melody':
        MEL.append((b0, bt, sym, nxt, role, g, vel, last_bar))
    elif kind == 'ost16':   # a driving sixteenth-note string figure on the chord, accenting each beat
        v = tones(sym, TONIC - 2, TONIC + 14)
        for k in range(16): play(role, v[(k * 3 + (k // 4)) % len(v)], b0 + k * bt / 4, bt * .22, vel * (1 if k % 4 == 0 else .62))
    elif kind == 'taikohits':   # taiko on 1 and 3, a pickup flam before the bar, timpani under the downbeat
        for beat, v2 in [(0, 1), (2, .8), (3.5, .5), (3.75, .6)]: play('taiko', 60, b0 + beat * bt, bt * .6, vel * v2)
        play('timpani', TONIC - 12 + 9, b0, bt * 1.5, vel * .8)
    elif kind == 'brass':   # a held brass chord stab at the top of every other bar
        if bi % 2 == 0:
            for m in tones(sym, TONIC - 5, TONIC + 12): play(role, m, b0, bt * 1.6, vel * .55)
    elif kind == 'drone':   # a tanpura-like bed: Pa-Sa-Sa-Sa plucked (sitar) or a held Sa+Pa (harmonium)
        if role == 'sitar':
            for k, m in enumerate([TONIC - 12 + 7, TONIC, TONIC, TONIC - 12]): play('sitar', m, b0 + k * bt, bt * 3.5, vel * .28 * (1.1 if k == 0 else 1))
        else:
            for m in (TONIC - 12, TONIC - 5, TONIC): play(role, m, b0, bt * 4.05, vel * .3)
    elif kind == 'lush':    # a spread chord with a 7th and a 9th, held for the bar
        r, iv = chord(sym); root = TONIC - 12 + r
        while root < 38: root += 12
        sev = 11 if iv[1] == 4 and sym not in ('V', 'bVII', 'III', 'II') else 10
        for m in (root, root + 7, root + 12 + iv[1], root + 12 + sev, root + 24 + 2): play(role, m, b0, bt * 4.05, vel * g * .5)
    elif kind == 'theme':   # the leitmotif: stated over two bars, then two bars of rest under the voice
        half = bi % 4
        if half < 2:
            for semi, st, d in THEME:
                if half * 4 <= st < half * 4 + 4: play(role, TONIC + 24 + semi, b0 + (st - half * 4) * bt, d * bt * .95, vel * g * (.9 + .1 * R.random()))

MEL = []
RHY = [[(0, 1.5), (1.5, .5), (2, 2)], [(0, 1), (1, 1), (2, 1.5), (3.5, .5)], [(0, 3)], [(.5, .5), (1, 1), (2, 2)], [(0, 2), (2, 1), (3, 1)]]
def melodies():
    """Short, sparse phrases: a 2-bar motif, answered with a variation; rests under the busiest narration."""
    groups = {}
    for m in MEL: groups.setdefault((m[4], round(m[1], 4)), []).append(m)
    for (role, bt), bars in groups.items():
        prev = None; motif = None
        for j, (b0, bt, sym, nxt, _, g, vel, last) in enumerate(bars):
            if j % 4 == 1 or j % 4 == 3:            # answer bars rest more: leave room for the voice
                if R.random() < .55: continue
            rhy = RHY[(SEED + j // 2) % len(RHY)] if motif is None or j % 2 == 0 else motif
            motif = rhy
            ct = tones(sym, TONIC + 19, TONIC + 31)
            cur = prev if prev is not None else ct[len(ct) // 2]
            for k, (beat, d) in enumerate(rhy):
                if k == len(rhy) - 1 or k == 0: cands = ct
                else: cands = [m for m in range(cur - 4, cur + 5) if in_scale(m) and TONIC + 17 <= m <= TONIC + 33]
                cur = min(cands, key=lambda m: abs(m - cur) + (0 if m != cur else 1.5) + R.random() * 2)
                play(role, cur, b0 + beat * bt, d * bt * .95, vel * g * (.9 + .1 * R.random()))
            prev = cur

def hits():
    for kind, at, sym, vel in HITS:
        if kind == 'stab':
            for m in tones(sym, TONIC - 2, TONIC + 16): play('fastStrings', m, at, .5, vel); play('piano', m, at, .8, vel * .7)
        elif kind == 'sting':
            for m in [TONIC - 12 + 8, TONIC + 8, TONIC + 12, TONIC + 15]: play('strings', m, at, 2.2, .75)
            play('piano', TONIC - 24 + 8, at, 2.5, .8); play('timpani', TONIC - 12 + 9, at, 1.5, .9)
            for k, m in enumerate([TONIC + 28, TONIC + 26, TONIC + 24, TONIC + 23]): play('piano', m, at + .7 + k * .35, 1.2, .35)
        elif kind == 'resolve':
            for k, m in enumerate(tones('I', TONIC + 7, TONIC + 38)): play('harp', m, at + k * .045, 2.2, .55)
            for m in tones('I', TONIC - 12, TONIC + 16): play('strings', m, at, 2.5, .55)
            for k, m in enumerate([TONIC + 31, TONIC + 35, TONIC + 38]): play('celesta', m, at + .35 + k * .12, 1.5, .5)
        elif kind == 'theme':
            role, bt = sym
            for semi, st, d in THEME: play(role, TONIC + 24 + semi, at + st * bt, d * bt * .95, vel)
            for m in tones('I', TONIC - 2, TONIC + 16): play('strings', m, at, 8 * bt, vel * .35)
        elif kind == 'flourish':
            for k, m in enumerate([TONIC + 14, TONIC + 16, TONIC + 19, TONIC + 21, TONIC + 24]): play('sitar', m, at + k * .07, .5, .55)
            for m in tones('I', TONIC + 7, TONIC + 19): play('harp', m, at + .4, 1.2, .45)

# ---------------- compose every section on a bar grid ----------------
for si, (t0, t1, mood, vel) in enumerate(SECTIONS):
    spec = MOODS[mood]; L = t1 - t0
    if L < .4: continue
    nb = max(1, round(L * spec['bpm'] / 240)); bt = L / (nb * 4)          # whole bars, so the next mood lands on a downbeat
    v0 = vel if vel is not None else .55
    prog = spec['prog']; cpb = 2 if nb <= 2 and L > 2.5 else 1             # short sections move two chords a bar
    for bi in range(nb):
        b0 = t0 + bi * 4 * bt; last = (si == len(SECTIONS) - 1 and bi == nb - 1)
        build = 1 + (.5 * bi / max(1, nb - 1) if 'build' in spec['layers'] else 0)
        for half in range(cpb):
            sym = prog[(bi * cpb + half) % len(prog)]
            if last and 'final' in spec['layers']: sym = 'I'
            nxt = prog[(bi * cpb + half + 1) % len(prog)]
            hb0, hbt = b0 + half * 2 * bt, bt / cpb if cpb > 1 else bt
            for layer in spec['layers']:
                if layer in ('build', 'final'): continue
                if last and 'final' in spec['layers'] and layer.split(':')[0] in ('strum', 'arp', 'ostinato', 'tabla', 'shaker', 'melody', 'theme', 'drone'): continue
                bar_layers(spec, sym, nxt, hb0, hbt, bi, nb, min(1, v0 * build), layer, last)
        if last and 'final' in spec['layers']:          # the held tonic, a strum and a harp roll, ringing out
            strum('steel', 'I', b0, True, .7, 3.5)
            for k, m in enumerate(tones('I', TONIC + 7, TONIC + 31)): play('harp', m, b0 + .05 + k * .05, 3.0, .5)
            for m in tones('I', TONIC - 12, TONIC + 16): play('strings', m, b0, 3.5, .45)
            play('bass', TONIC - 12, b0, 3.5, .7); tabla('dha', b0, .7)
melodies(); hits()

# ---------------- mix: bus gains and pans, a room, level for master.sh ----------------
mus = np.zeros((N, 2), np.float32)
for role, buf in BUS.items():
    if not buf.any(): continue
    g, pan = (ROLES[role][1], ROLES[role][2]) if role in ROLES else (1.4, 0)
    rms = np.sqrt(np.mean(buf ** 2)) + 1e-9
    l, r = math.cos((pan + 1) * math.pi / 4) * 1.414, math.sin((pan + 1) * math.pi / 4) * 1.414
    mus[:, 0] += buf[:, 0] * g * l; mus[:, 1] += buf[:, 1] * g * r
n_ir = int(2.0 * SR); t = np.arange(n_ir) / SR
ir = []
for ch in range(2):
    x = R.standard_normal(n_ir) * np.exp(-t * 3.2); x = sosfilt(butter(1, 4500, 'low', fs=SR, output='sos'), x)
    x[:int(.018 * SR)] = 0; ir.append(x / np.sqrt(np.sum(x ** 2)))
wet = np.stack([fftconvolve(mus[:, 0], ir[0])[:N], fftconvolve(mus[:, 1], ir[1])[:N]], 1)
mus = mus + wet * .22
mus = sosfilt(butter(2, 55, 'high', fs=SR, output='sos'), mus, axis=0)
fade = int(.6 * SR); mus[-fade:] *= np.linspace(1, 0, fade)[:, None]
mus = mus / (np.sqrt(np.mean(mus ** 2)) + 1e-9) * 10 ** (MUSIC_DB / 20)
mus = np.clip(mus, -.99, .99).astype(np.float32)
os.makedirs(os.path.dirname(A.out) or '.', exist_ok=True)
sf.write(A.out, mus, SR, subtype='FLOAT')
print(f'score: {len(SECTIONS)} sections, {len(HITS)} hits, key {A.key}, {DUR:.2f} s, extras: {", ".join(EXTRA) or "none"} -> {A.out}')
