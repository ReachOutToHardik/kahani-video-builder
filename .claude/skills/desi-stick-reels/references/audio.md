# Sound

`reel.sh audio` concatenates `sound/base.py` + the reel's `cues.py` + `sound/guitar.py` + `sound/moods.py` + the reel's
`music.py` + `sound/tail.py` into `audio.py`, runs it (stems `audio/music.wav`, `sfx.wav`, `amb.wav`), then `master.sh`.

## Timing
`ST(i)`, `EN(i)`, `CUE['name']` come from `web/timing.js` (same as the shots), so sound lands on the same frames.
`put(buf, x, at, gain, pan)` places a mono sound into a stereo buffer (pan −1…1).

## Effects (sound/base.py)
whoosh, thud, clang, chime, sparkle_sfx, tick, pop, boing, tweet, scribble, riser, waves, heartbeat, clink, coin_sfx,
ding, step, stamp_hit, scan_hum, alarm, keys (typing), murmur (crowd), crickets. New ones go in the reel's `cues.py`
(examples from earlier reels: `snip()` scissors, `buzz()` phone vibrate, `notif()` two-tone ping, `plane()` paper plane:
filtered noise with an envelope; keep the band-pass cutoffs fixed numbers, not arrays).
Ambience: room tone (low-passed noise), `murmur` for offices and streets, `crickets` at night, `tweet` in parks.
Effects sit under the voice: gains about .3–.6.

## Music (sound/moods.py)
Acoustic guitar (Karplus-Strong strings, a body resonance, a small room). One mood per story beat:
`carefree`, `warm`, `doubt`, `night`, `sad`, `tense`, `searching`, `fixing`, `ending` (t0, t1), plus hits on cue words:
`stab(at, chord)`, `sting(at)` (the shock), `resolve(at)` (the relief), `flourish(at)`. Lower level: `strummed`, `picked`,
`strum`, `note(midi, at, dur, vel, bright, mute)`, chords in `CH` (G D A Bm Em A7 F#m C Am B7 Bb F Dm).
Start quiet; let the score change exactly where the story turns.

## Master (template/master.sh)
Voice: high-pass 85 Hz, de-mud at 220 Hz, presence at 3.4 kHz, air at 10.5 kHz, de-esser, compressor, levelled to −17 LUFS.
Music: EQ'd out of the voice's way and sidechain-ducked under it. Mix weights voice 1, music .45, sfx .75, ambience .8,
then a limiter and −14 LUFS / −1.5 dBTP for Reels and Shorts. If the music is too loud or quiet, change its weight
(the second number in `weights=`), not the stems.
