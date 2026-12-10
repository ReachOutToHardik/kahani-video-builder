"""Re-time the reel to a new voiceover: python retime.py <voice.mp3>
Trims the lead-in silence, aligns script.json to the take with ElevenLabs forced alignment
(ELEVENLABS_API_KEY from the environment), snaps sentence edges out of pauses, pins the key words,
and writes audio/vo.wav + web/timing.js (SENT and CUE)."""
import json, os, re, subprocess, sys, requests

src = sys.argv[1]
lines = json.load(open('script.json', encoding='utf-8'))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-ac', '1', '-ar', '44100',
                '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse',
                'audio/vo.wav'], check=True)
with open('audio/vo.wav', 'rb') as fh:
    r = requests.post('https://api.elevenlabs.io/v1/forced-alignment', headers={'xi-api-key': os.environ['ELEVENLABS_API_KEY']},
                      files={'file': ('vo.wav', fh, 'audio/wav')}, data={'text': '\n'.join(lines)}, timeout=300)
if r.status_code != 200: sys.exit(f'alignment error {r.status_code}: {r.text[:300]}')
res = r.json(); json.dump(res, open('audio/forced_alignment.json', 'w', encoding='utf-8'), ensure_ascii=False)
ws = res['words']
joined = '\n'.join(lines); bounds, p = [], 0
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
# key words the picture hits, per story: cues.json = {"name": ["word", sentence_index, offset_seconds]}
cue = {name: round(word(w, k) + off, 3) for name, (w, k, off) in json.load(open('cues.json', encoding='utf-8')).items()}
open('web/timing.js', 'w', encoding='utf-8').write('const SENT = ' + json.dumps(sent) + ';\nconst CUE = ' + json.dumps(cue) + ';\n')
print('loss', round(res.get('loss', 0), 3), '| cues', cue)
for n, (a, b) in enumerate(sent): print(f'{n:2d} {a:6.2f}-{b:6.2f} ({b - a:4.2f}s) {lines[n][:26]}')
