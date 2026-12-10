# cap every pause in the take at CAP seconds (cut from the middle of the silence, 15 ms fades), so the reel ends by 59 s
import re, sys, subprocess, numpy as np, soundfile as sf
CAP = float(sys.argv[1]) if len(sys.argv) > 1 else .45   # usage: python tools/tighten.py [cap_seconds]  (run from the reel folder)
x, sr = sf.read('audio/raw.wav')
log = subprocess.run(['ffmpeg', '-i', 'audio/raw.wav', '-af', 'silencedetect=noise=-38dB:d=0.25', '-f', 'null', '-'], capture_output=True, text=True).stderr
S = list(zip(map(float, re.findall(r'silence_start: ([\d.]+)', log)), map(float, re.findall(r'silence_end: ([\d.]+)', log))))
out, p, f = [], 0, int(.015 * sr)
for a, b in S:
    d = b - a
    if d <= CAP: continue
    m = (a + b) / 2; c0 = int((m - (d - CAP) / 2) * sr); c1 = int((m + (d - CAP) / 2) * sr)
    seg = x[p:c0].copy(); seg[-f:] *= np.linspace(1, 0, f); out.append(seg)
    p = c1; x[p:p + f] *= np.linspace(0, 1, f)
out.append(x[p:]); y = np.concatenate(out)
sf.write('audio/vo.wav', y, sr, subtype='PCM_16'); print(len(x) / sr, '->', len(y) / sr)
