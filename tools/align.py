"""Local stand-in for retime.py's ElevenLabs forced alignment: faster-whisper word times, mapped onto
script.json by character-level alignment. Run from the reel folder after audio/vo.wav exists.
Writes audio/forced_alignment.json in the same {"words":[{text,start,end}]} shape, then timing.js like retime.py."""
import json, re, subprocess, sys, difflib, unicodedata
from faster_whisper import WhisperModel

lines = json.load(open('script.json', encoding='utf-8'))
joined = '\n'.join(lines)

model = WhisperModel('small', device='cpu', compute_type='int8')
segs, _ = model.transcribe('audio/vo.wav', language='hi', word_timestamps=True, beam_size=5,
                           initial_prompt=' '.join(lines), vad_filter=False, condition_on_previous_text=False)
hw = [w for s in segs for w in s.words]
print('whisper:', ''.join(w.word for w in hw)[:400])

def norm(c):
    c = unicodedata.normalize('NFC', c)
    return c.lower() if c.isalnum() or unicodedata.category(c)[0] == 'M' else ''
# whisper chars with time
hc, ht = [], []
for w in hw:
    chars = [norm(c) for c in w.word]; chars = [c for c in chars if c]
    n = max(1, len(chars))
    for i, c in enumerate(chars):
        hc.append(c); ht.append(w.start + (w.end - w.start) * i / n)
# script chars
sc, sidx = [], []
for i, c in enumerate(joined):
    c2 = norm(c)
    if c2: sc.append(c2); sidx.append(i)
sm = difflib.SequenceMatcher(None, sc, hc, autojunk=False)
tmap = [None] * len(sc)
for a, b, n in sm.get_matching_blocks():
    for k in range(n): tmap[a + k] = ht[b + k]
# interpolate gaps
known = [i for i, t in enumerate(tmap) if t is not None]
print('matched chars', len(known), '/', len(sc))
for i in range(len(tmap)):
    if tmap[i] is None:
        lo = max([k for k in known if k < i], default=None); hi = min([k for k in known if k > i], default=None)
        if lo is None: tmap[i] = tmap[hi]
        elif hi is None: tmap[i] = tmap[lo]
        else: tmap[i] = tmap[lo] + (tmap[hi] - tmap[lo]) * (i - lo) / (hi - lo)
pos2t = dict(zip(sidx, tmap))
# script words
words = []
for m in re.finditer(r'\S+', joined):
    ts = [pos2t[p] for p in range(m.start(), m.end()) if p in pos2t]
    if not ts: continue
    words.append({'text': m.group(), 'start': round(min(ts), 3), 'end': round(max(ts) + .12, 3)})
    words.append({'text': ' ', 'start': 0, 'end': 0})
# monotonic
last = 0
for w in words:
    if w['text'].strip():
        w['start'] = max(w['start'], last); w['end'] = max(w['end'], w['start'] + .05); last = w['start']
json.dump({'words': words, 'loss': 0}, open('audio/forced_alignment.json', 'w', encoding='utf-8'), ensure_ascii=False)

# ---- the rest is retime.py's logic ----
ws = words
bounds, p = [], 0
for ln in lines: bounds.append((p, p + len(ln))); p += len(ln) + 1
sent = [[None, None] for _ in lines]; pos = 0; spoken = []
for w in ws:
    t = w['text']; i = joined.find(t, pos) if t.strip() else pos
    if i < 0: i = pos
    pos = i + len(t)
    if not t.strip(): continue
    k = next((n for n, (a, b) in enumerate(bounds) if a <= i < b + 1), None)
    if k is None: continue
    spoken.append((k, w))
    if sent[k][0] is None: sent[k][0] = w['start']
    sent[k][1] = w['end']
log = subprocess.run(['ffmpeg', '-i', 'audio/vo.wav', '-af', 'silencedetect=noise=-38dB:d=0.12', '-f', 'null', '-'], capture_output=True, text=True).stderr
S = list(zip(map(float, re.findall(r'silence_start: ([\d.]+)', log)), map(float, re.findall(r'silence_end: ([\d.]+)', log))))
for k in range(len(sent)):
    s, e = sent[k]
    for a, b in S:
        if a - .05 <= s < b and k: s = b
        if a < e <= b + .05: e = a
    sent[k] = [round(s, 3), round(e, 3)]
sent[0][0] = 0.0
def word(txt, k):
    hits = [w['start'] for kk, w in spoken if kk == k and txt in w['text']]
    if not hits: sys.exit(f'could not find "{txt}" in sentence {k}')
    return round(max(hits[0], sent[k][0]), 3)
cue = {name: round(word(w, k) + off, 3) for name, (w, k, off) in json.load(open('cues.json', encoding='utf-8')).items()}
open('web/timing.js', 'w', encoding='utf-8').write('const SENT = ' + json.dumps(sent) + ';\nconst CUE = ' + json.dumps(cue) + ';\n')
print('SENT', sent); print('CUE', cue)
print('silences', [(round(a, 2), round(b, 2)) for a, b in S])
