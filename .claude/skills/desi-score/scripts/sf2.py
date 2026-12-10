# ---------- a small SoundFont 2 sampler in numpy: no binaries, no extra packages ----------
# Reads an .sf2 bank (presets -> instruments -> zones -> samples) and renders single notes with the
# zone's tuning, loop, volume envelope, pan, attenuation and low-pass filter. Good enough for a film score;
# it skips modulation (LFOs, mod envelope, chorus/reverb sends), which the mixer replaces with its own reverb.
import struct, numpy as np
from scipy.signal import lfilter

GEN = dict(startAddrsOffset=0, endAddrsOffset=1, startloopAddrsOffset=2, endloopAddrsOffset=3, startAddrsCoarse=4,
           initialFilterFc=8, initialFilterQ=9, endAddrsCoarse=12, pan=17, delayVolEnv=33, attackVolEnv=34, holdVolEnv=35,
           decayVolEnv=36, sustainVolEnv=37, releaseVolEnv=38, keynumToVolEnvDecay=40, instrument=41, keyRange=43, velRange=44,
           startloopAddrsCoarse=45, initialAttenuation=48, endloopAddrsCoarse=50, coarseTune=51, fineTune=52, sampleID=53,
           sampleModes=54, scaleTuning=56, overridingRootKey=58)
DEFAULTS = {8: 13500, 9: 0, 17: 0, 33: -12000, 34: -12000, 35: -12000, 36: -12000, 37: 0, 38: -12000, 40: 0, 48: 0,
            51: 0, 52: 0, 54: 0, 56: 100, 58: -1}
RANGE_GENS = (43, 44)
ADDR_GENS = (0, 1, 2, 3, 4, 12, 45, 50)


def _chunks(buf, off, end):
    while off < end:
        cid, size = struct.unpack_from('<4sI', buf, off)
        yield cid, off + 8, size
        off += 8 + size + (size & 1)


class SF2:
    def __init__(self, path, sr=44100):
        self.sr = sr
        b = open(path, 'rb').read()
        assert b[:4] == b'RIFF' and b[8:12] == b'sfbk', 'not a SoundFont 2 file'
        pd = {}
        for cid, off, size in _chunks(b, 12, len(b)):
            if cid != b'LIST': continue
            kind = b[off:off + 4]
            for sid, so, ss in _chunks(b, off + 4, off + size):
                if kind == b'sdta' and sid == b'smpl': self.smpl = np.frombuffer(b, '<i2', ss // 2, so).astype(np.float32) / 32768
                if kind == b'pdta': pd[sid] = (so, ss)
        rec = lambda sid, fmt: [struct.unpack_from(fmt, b, pd[sid][0] + i * struct.calcsize(fmt)) for i in range(pd[sid][1] // struct.calcsize(fmt))]
        self.phdr = rec(b'phdr', '<20sHHHIII'); self.pbag = rec(b'pbag', '<HH'); self.pgen = rec(b'pgen', '<Hh')
        self.inst = rec(b'inst', '<20sH'); self.ibag = rec(b'ibag', '<HH'); self.igen = rec(b'igen', '<Hh')
        self.shdr = rec(b'shdr', '<20sIIIIIBbHH')
        self.presets = {(p[2], p[1]): i for i, p in enumerate(self.phdr[:-1])}   # (bank, program) -> index
        self._zcache, self._ncache = {}, {}

    # ---- zones ----
    @staticmethod
    def _gens(gens, i0, i1):
        z = {}
        for op, amt in gens[i0:i1]:
            if op in RANGE_GENS: z[op] = (amt & 0xFF, (amt >> 8) & 0xFF)
            else: z[op] = amt
        return z

    def _zones(self, hdr, bags, gens, idx, term):
        b0, b1 = hdr[idx][-1], hdr[idx + 1][-1]
        zs = [self._gens(gens, bags[k][0], bags[k + 1][0]) for k in range(b0, b1)]
        glob = {}
        if zs and term not in zs[0]: glob = zs.pop(0)
        return glob, [z for z in zs if term in z]

    def name(self, bank, prog):
        i = self.presets.get((bank, prog)); return None if i is None else self.phdr[i][0].split(b'\0')[0].decode('latin1')

    def zones_for(self, bank, prog):
        """Flatten preset+instrument zones into playable regions (absolute generator values)."""
        key = (bank, prog)
        if key in self._zcache: return self._zcache[key]
        pi = self.presets.get(key)
        if pi is None: pi = self.presets.get((0, prog)) if bank != 128 else self.presets.get((128, 0))
        pglob, pzs = self._zones([(0, 0, 0, h[3]) for h in self.phdr], self.pbag, self.pgen, pi, 41)
        out = []
        for pz in pzs:
            P = dict(pglob); P.update(pz)
            ii = P[41]
            iglob, izs = self._zones([(0, h[1]) for h in self.inst], self.ibag, self.igen, ii, 53)
            for iz in izs:
                I = dict(DEFAULTS); I.update(iglob); I.update(iz)
                for op, v in P.items():   # preset generators add to the instrument's (ranges intersect)
                    if op in (41, 53) or op in ADDR_GENS: continue
                    if op in RANGE_GENS:
                        lo, hi = I.get(op, (0, 127)); I[op] = (max(lo, v[0]), min(hi, v[1]))
                    else: I[op] = I.get(op, DEFAULTS.get(op, 0)) + v
                out.append(I)
        self._zcache[key] = out
        return out

    # ---- one note ----
    def note(self, bank, prog, key, vel, dur):
        """Render a note (float32 stereo, release tail included). vel 1..127, dur in seconds (key held)."""
        ck = (bank, prog, key, vel // 8, round(dur, 2))
        if ck in self._ncache: return self._ncache[ck]
        sr, outs = self.sr, []
        for z in self.zones_for(bank, prog):
            klo, khi = z.get(43, (0, 127)); vlo, vhi = z.get(44, (0, 127))
            if not (klo <= key <= khi and vlo <= vel <= vhi): continue
            s = self.shdr[z[53]]
            _, st, en, ls, le, ssr, opitch, pcorr, _, stype = s
            st += z.get(0, 0) + 32768 * z.get(4, 0); en += z.get(1, 0) + 32768 * z.get(12, 0)
            ls += z.get(2, 0) + 32768 * z.get(45, 0); le += z.get(3, 0) + 32768 * z.get(50, 0)
            root = z[58] if z[58] >= 0 else opitch
            cents = (key - root) * z[56] + z[51] * 100 + z[52] + pcorr
            ratio = 2 ** (cents / 1200) * ssr / sr
            tc = lambda g: 2 ** (max(z[g], -12000) / 1200) if z[g] > -12000 else 0.0
            delay, att, hold = tc(33), tc(34), tc(35)
            dec = 2 ** ((z[36] + z[40] * (60 - key)) / 1200) if z[36] > -12000 else 0.0
            rel = min(tc(38), 3.0); sus_db = -min(max(z[37], 0), 1440) / 10
            n_on = int((delay + dur) * sr); n = n_on + int(max(rel, .03) * sr)
            loop = z[54] in (1, 3) and le - ls > 32
            pos = np.arange(n, dtype=np.float64) * ratio
            if loop:
                over = pos > (le - st)
                pos[over] = (ls - st) + np.mod(pos[over] - (ls - st), le - ls)
            pos = pos[pos < en - st - 1] if not loop else pos
            m = len(pos)
            if m < 8: continue
            i0 = pos.astype(np.int64); fr = (pos - i0).astype(np.float32)
            src = self.smpl
            x = src[st + i0] * (1 - fr) + src[st + i0 + 1] * fr
            # volume envelope (dB): delay, linear attack, hold, decay to sustain, release
            t = np.arange(m) / sr; e = np.zeros(m, np.float32)
            a0, a1, h1 = delay, delay + att, delay + att + hold
            on = t >= a0
            e[on] = 1.0
            if att > 0: atk = (t >= a0) & (t < a1); e[atk] = (t[atk] - a0) / att
            if dec > 0:
                d = t >= h1; db = np.maximum(sus_db, -100 * (t[d] - h1) / dec) if sus_db < 0 else np.zeros(d.sum())
                e[d] *= 10 ** (db / 20)
            elif sus_db < 0: d = t >= h1; e[d] *= 10 ** (sus_db / 20)
            if m > n_on:
                lvl = e[n_on - 1] if n_on > 0 else 0
                r = np.arange(m - n_on) / sr
                e[n_on:] = lvl * (10 ** (-100 * r / max(rel, .03) / 20))
            x = x[:m] * e
            # velocity: the SoundFont default (concave curve, up to 96 dB) is harsh; a gentler musical curve
            g = 10 ** (-z[48] * .4 / 200) * (vel / 127) ** 1.6
            # low-pass: initial cutoff, lowered for soft notes like the default velocity modulator
            fc_c = z[8] - 2400 * (1 - vel / 127)
            if fc_c < 13400:
                fc = min(8.176 * 2 ** (fc_c / 1200), sr * .45); a = np.exp(-2 * np.pi * fc / sr)
                x = lfilter([1 - a], [1, -a], lfilter([1 - a], [1, -a], x))
            pan = np.clip(z[17] / 500, -1, 1)
            if stype == 2: pan = max(pan, .0)      # right channel of a stereo pair
            if stype == 4: pan = min(pan, .0)      # left
            l, rr = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
            y = np.zeros((n, 2), np.float32); y[:m, 0] = x * g * l; y[:m, 1] = x * g * rr
            outs.append(y)
        if not outs:
            res = np.zeros((int(dur * sr) + 10, 2), np.float32)
        else:
            L = max(len(o) for o in outs); res = np.zeros((L, 2), np.float32)
            for o in outs: res[:len(o)] += o
        if len(self._ncache) < 4000: self._ncache[ck] = res
        return res
