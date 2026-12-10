---
name: desi-score
description: Composes and plays a real-instrument background score for a story reel (sampled nylon/steel guitar, piano, strings, harp, sitar, shehnai, flute/bansuri, santoor-like dulcimer, harmonium-like reed organ, bass, timpani, plus a modelled tabla), timed so every mood change lands on a downbeat at the story's cue words. Use it whenever a desi-stick-reels reel needs its music (it replaces the old synthesized guitar), when the user asks for better, warmer, more real or more Indian background music for a reel, or to re-score an existing reel.
---

# desi-score

A film score written for each reel and played with sampled instruments, not synthesized ones. The composer is Python
(`scripts/score.py`); the player is a small SoundFont 2 sampler in numpy (`scripts/sf2.py`, no binaries). The main
library is **GeneralUser GS** (`assets/GeneralUser-GS.sf2`, free for commercial music: see `assets/GeneralUser-GS-LICENSE.txt`).

## Use it in a reel (desi-stick-reels)
1. Write the reel's `music.py` as usual, with one mood per story beat and hits on the turning-point words:
   ```python
   tense(0, ST(1)); warm(ST(1), ST(2)); doubt(ST(2), CUE['overdue']); sting(CUE['overdue'])
   sad(CUE['overdue'] + .3, ST(5)); searching(ST(5), ST(7)); fixing(ST(8), ST(10)); resolve(CUE['closed'])
   ending(ST(11), EN(12))
   ```
2. `bash "$R" audio <reel>` as before (it writes the sfx and ambience stems and a draft mix).
3. Re-score with real instruments and remaster:
   ```bash
   bash ~/.claude/skills/desi-score/scripts/score.sh <reel> [--key D] [--seed 7]
   ```
   This writes `audio/music.wav` and re-runs the reel's `master.sh` (voice on top, music ducked by the sidechain),
   then prints the loudness. Aim for about -14 LUFS with peaks near -1.5 dBFS. Then render the reel as usual.

## Moods (same names as the old kit, plus `hopeful`)
| mood | feel | instruments |
|---|---|---|
| `warm` | home, calm narration | nylon guitar picking, soft strings, bass, sparse flute, soft tabla |
| `carefree` | happy-go-lucky intro | steel-guitar strum, keherwa tabla, shaker, flute |
| `doubt` | something is off | piano arpeggio, pad, low strings |
| `night` | late, alone | slow piano, pad, celesta glints |
| `sad` | loss, regret (SAD face) | piano, slow strings, bansuri phrases |
| `tense` | pressure building | string ostinato, timpani pulse, bayan booms, a crescendo |
| `searching` | investigating, an expert at work | marimba + pizzicato ostinato, shaker |
| `fixing` | things getting better | nylon strum, piano, keherwa tabla, strings, sitar phrases |
| `hopeful` | a gentle lift | nylon picking, piano, strings, santoor phrases |
| `ending` | the happy close into the end card | steel strum, piano, tabla, flute, then a held tonic with a harp roll |
| `mystic` | night, mystery, old tales | harmonium drone, strings pad, harp arpeggio, celesta, the THEME on bansuri |
| `royal` | kings, courts, grandeur | tanpura-like sitar drone, lush strings (7ths, 9ths), harp, tabla, the THEME on shehnai |
| `wisdom` | a sage explains, a moral lands | sitar drone, santoor arpeggio, lush strings, soft tabla, the THEME on bansuri |
| `finale` | a regal close | as `royal`, then the held tonic with a harp roll |

**A theme that comes back.** The last four moods play the reel's leitmotif (stated over two bars, then two bars of
rest under the voice). Set it in `music.py` as `THEME = [(semitones above Sa, start beat, beats), ...]` over 8 beats
(the default is a Bhupali phrase: Ga Pa Dha Pa Ga Re Sa … Re Ga); `motif(at, role, bt)` states it once anywhere.
`MUSIC_DB = -19` in `music.py` makes the whole score fuller (default -22). The older synth kit doesn't know these
moods, so start `music.py` with `if 'mystic' not in globals(): mystic, royal, wisdom, finale = night, warm, warm, ending`.

Hits: `sting(at)` (the shock), `stab(at, 'Am')` (a single chord hit), `resolve(at)` (a harp glissando and a bright
chord: the relief), `flourish(at)` (a quick sitar run).

All moods share one key (major plus its relative minor, `--key D` by default), so changing mood never jars. Each
section gets a whole number of bars (the tempo flexes a little), so the next mood starts on a downbeat. The melody
stays sparse and high, and it rests more in the answering bars, so it sits under the voice.

## Extra instrument libraries (optional)
Put any `.sf2` in `assets/extra/` and name it after the role it should replace: `bansuri.sf2`, `sitar.sf2`,
`shehnai.sf2`, `harmonium.sf2`, `santoor.sf2`, `flute.sf2`, `piano.sf2`, `strings.sf2` and so on. The first preset in
the file is used. `assets/extra/README.md` lists free Indian soundfonts worth getting (download them in a browser:
the site refuses scripted downloads), each with its licence. Only use libraries whose licence allows commercial
music (public domain, CC0, CC-BY with credit, or an explicit "free for commercial music" line).

## Checks
- `score.py` prints the sections, the hits and any extras it loaded. If a mood name is misspelt, the reel's
  `music.py` fails to run: fix the name.
- Listen for, or measure, a jump above +6 dB into a cut. Stings are meant to jump; mood changes are not.
- A short silent gap between sections is a deliberate "break" (it makes the next hit land). If it feels like a
  dropout, extend the previous mood to meet the next one.

## Files
- `scripts/score.py`: the composer and mixer (moods, patterns, melody, hits, tabla model, reverb, stem level).
- `scripts/sf2.py`: the SoundFont 2 reader and sampler (zones, tuning, loops, volume envelope, low-pass, pan).
- `scripts/score.sh`: runs `score.py` on a reel, then its `master.sh`.
- `assets/`: GeneralUser GS and its licence; `extra/` for more libraries.
