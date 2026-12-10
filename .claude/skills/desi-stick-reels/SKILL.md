---
name: desi-stick-reels
description: Makes vertical (9:16) Hindi/Hinglish story reels in a stick-figure style over painted, realistic-2D Indian places (home, kitchen, kirana shop, classroom, bus stop, hospital, office, bank, showroom, wedding, chai stall, railway platform, train coach, temple, village courtyard, rooftop, hostel, sabzi mandi, ATM), narrated by an ElevenLabs voice, with code-generated warm guitar music, sound effects and a mastered mix, rendered to MP4. Also makes the "3D background, 2D characters" look (a three.js set under flat stick people). Use it whenever the user wants a moral story reel, a relatable desi story, a story-style ad, a "kahani" video, an Instagram Reel or YouTube Short with stick figures, or says "make a video/reel" from a Hindi script or an ElevenLabs mp3, even if they don't name the skill. Also use it to write the narration scripts for such reels.
---

# desi-stick-reels

Story reels people actually watch: a hook line, a relatable desi story, stick figures with simple honest faces over
painted Indian places, a warm acoustic score, one clear lesson, a calm white end card. Brand-free by default; an
ad fills in the brand slot for that one video.

Everything runs from one tool. Set once per shell:
```bash
SKILL="<base directory of this skill>"; R="$SKILL/scripts/reel.sh"
```
First time on a machine: `bash "$R" setup` (Playwright + Chromium, numpy/scipy/soundfile/requests). Needs ffmpeg, Node, Python 3.9+.
The ElevenLabs key lives in the `ELEVENLABS_API_KEY` environment variable. Never ask for it in chat or write it to a file.
On Windows run Python with `PYTHONUTF8=1` (reel.sh does this); Hindi text breaks bash heredocs, so write such files with the Write tool.

## The workflow

1. **Script.** Read `references/script-writing.md` and write it. Show it to the user and wait for an OK before animating.
   Hook line first, under about 1000 characters including an emotion tag per line for ElevenLabs v3 (never `[whispers]`). Save it as `script.json`, one sentence per entry.
2. **Reel folder.** `bash "$R" new <name>` → `~/reels/<name>` (a copy of `template/`, the library preview reel).
3. **Voice.** Either the user makes the take on the ElevenLabs website (free plan) and gives you the mp3, or
   `bash "$R" voice <name> <voice_id>` (paid plan). Then pick the key words the picture must hit and list them in
   `cues.json` as `{"name": ["word", sentence_index, offset_s]}`, and run `bash "$R" align <name> <take.mp3>`.
   That writes `audio/vo.wav` and `web/timing.js` (`SENT` per-sentence times, `CUE` per key word). If the take
   doesn't match the script (a different take), check with the user before going on.
4. **Shots.** Rewrite `web/shots.js` (keep its helpers block). Read `references/library.md` for the places, people and
   props, and `references/shots-cookbook.md` for the patterns. Roughly one setup per sentence, a new place or angle
   for each beat, the hook in action on frame 1. New props or places go in a new `web/lib/97-<story>.js`
   (add it to `web/index.html` before `98-end-card.js`).
5. **Stills.** `bash "$R" stills <name> 1.5,6.2,14,…` (the busiest moments) and look at `stills/sheet.jpg` before any
   full render. Check: faces readable, nobody floating or sliding, people not perched on furniture, props in hands,
   text not cut off, key action inside x 100–980 / y 220–1500.
6. **Sound.** Edit `cues.py` (effects on the cue words, ambience per place) and `music.py` (one mood per beat from
   `sound/moods.py`, a `sting` on the shock, a `resolve` on the fix), then `bash "$R" audio <name>`. It prints the
   loudness; about -14 LUFS with peaks near -1.5 dBFS is right. See `references/audio.md`.
   Then re-score with real instruments: `bash ~/.claude/skills/desi-score/scripts/score.sh <name>` (the
   `desi-score` skill: sampled guitar, piano, strings, sitar, flute, tabla, same mood names). It replaces
   `audio/music.wav` and remasters. The synthesized guitar is only the fallback.
7. **Render.** `bash "$R" render <name>` → `<reel>/final.mp4` and `stills/contact.jpg`. Look at the contact sheet,
   then copy the video to the user's output folder with a clear name and send it.

## 3D background, 2D characters
When the user asks for a 3D background (or "2.5D", or "like the tiffin / kuan reel"), read `references/3d-world.md`.
It covers copying `addons/3d/` into the reel, the world-file contract (setMood, cam3, draw3D, pose3D, handWorld) and
the reference reel `examples/tiffin-3d`.

## What the user has asked for (keep to it)
These come from real feedback on earlier reels. `references/style-rules.md` has the details and the reasons.
- Tense or sad moments get the simple SAD face (`SAD` in shots.js). Never goofy grimaces, and keep the original eye style.
- End screens stay simple: white, logo or moral line, one line, the URL. No glowing or "AI-looking" end cards.
- No horror or ghost takes on everyday stories; keep them grounded and relatable.
- Seated people: hide the legs behind a desk or counter, or sit them side-on (`PROFILE_SIT`) on a visible chair.
  Never perch someone on top of a desk.
- New stories get new places and layouts; don't reuse the same room, counter and laptop routine every time.
- Music is warm acoustic guitar from `sound/`, not synth pads, and it ducks under the voice.
- Arms are smooth curves (rubber hose), never sharp angles. Elbows bend out and down, never across the chest, and
  the nearest hand reaches for things (`lib/85-rig-plus.js`). Check every stills sheet for crossed arms.
- Expressive faces and hands: blinks, real hand shapes, gestures while talking. The women get proper designs
  (hair, kurti or saree, earrings, bindi).
- No captions unless the user asks for them.

## Brand slot
No brand appears unless `web/brand.config.js` fills one in. For a story ad, set the name, tagline, URL and
disclaimer (and logo PNGs in `web/brand/` if the user gives them). See `references/brand-slot.md`, which also
covers honesty rules for ads (no promised results, an "illustrative story" line).

## Files
- `scripts/reel.sh`: the tool. `scripts/tts.py`: ElevenLabs TTS. `scripts/retime.py`: forced alignment → timing.
- `engine/render.js`: headless-Chrome frame renderer (from the MIT-licensed stick-figure skill; see LICENSE-upstream).
- `template/`: a complete reel (the library preview). `web/lib/*.js` is the drawing library, loaded in numeric order.
- `sound/`: base.py (synthesis + effects), guitar.py (Karplus-Strong guitar), moods.py (presets), tail.py (stems);
  the reel's own `cues.py` and `music.py` sit between them, and `master.sh` mixes the voice, music, sfx and ambience.
- `references/`: library.md, shots-cookbook.md, script-writing.md, audio.md, style-rules.md, brand-slot.md, 3d-world.md.
- `addons/3d/`: three.iife.js and two world files (Pune building, village). `examples/`: tiffin-3d (the reference)
  and kuan-3d-horror (older rig), each with its script, cues, music and shots.
