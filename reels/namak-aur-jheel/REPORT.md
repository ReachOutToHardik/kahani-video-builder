# नमक और झील: render report (teaching)

- **Length:** 63.7 s (1911 frames at 30 fps, 1080×1920). The voice take is 61.9 s and was not tightened; the reel
  fades to black on "…झील बनो।"
- **Loudness:** -14.3 LUFS integrated. The master is limited to -1.5 dBFS true peak; after AAC encoding, `final.mp4`
  measures -0.9 dBFS peak.
- No captions, no end card, no ding.

## Shots
| # | time | what it shows |
|---|---|---|
| 1 | 0:00 | hook: Mohan on the stone ghat of the forest lake, his fist opening, salt falling into the water, rings spreading |
| 2 | 0:03 | dawn at the ashram's shrine: Mohan doing the aarti ("बरसों की पूजा") |
| 3 | 0:06 | crane down into the ashram: Mohan on the charpai grumbling to the disciple who is sweeping |
| 4 | 0:11 | Mohan alone by the well: a thought bubble of home, wiping his brow, staring at his palm |
| 5 | 0:15 | "एक सुबह": dawn sky, crane down to the banyan; the guru holds out the glass and the salt |
| 6 | 0:20 | from the side: he tips the salt in and stirs it |
| 7 | 0:22 | close: the sip, then he spits it out |
| 8 | 0:25 | "ज़हर जैसा कड़वा!": Mohan sad, the guru calm |
| 9 | 0:28 | push in on the guru smiling, holding out the salt again |
| 10 | 0:32 | out under the marigold gate, the guru with his staff |
| 11 | 0:34 | the reveal: the big still lake with the trees reflected in it |
| 12 | 0:39 | on the ghat Mohan flings the salt into the lake |
| 13 | 0:42 | he drinks from his cupped hands; wide eyes, then a smile ("ठंडा, मीठा") |
| 14 | 0:48 | the guru lifts the glass ("बदला सिर्फ़ बर्तन") |
| 15 | 0:53 | golden light: both on the boulder, the glass on the stone between them |
| 16 | 0:57 | rising crane, the lake opening out ("मन कितना बड़ा है") |
| 17 | 0:59 | the glass on the rock close, the lake beyond ("गिलास मत बनो…") |
| 18 | 1:01 | far across the water, rising over the whole lake ("…झील बनो"), fade to black |

## Sound
- **Score (desi-score, key D, Bhupali theme):** mystic (hook) → doubt (Mohan's complaining) → wisdom (the glass) →
  a `sting` on "थूक" → doubt ("ज़हर जैसा") → wisdom ("मेरे साथ चलो") → mystic (the forest path and the lake) →
  a `resolve` on "ठंडा" → wisdom (the teaching) → finale on the last line. `MUSIC_DB = -19`. In `master.sh` the music
  weight is 0.6 and the sidechain ratio is 4.
- The music drops out under the sip and spit (0:22–0:24) and under the drink (0:42–0:44), so those beats land
  before the sting and the resolve.
- **Effects:** salt grains plipping into the lake, with an open-air reverb at the lake; the brass aarti bell; broom
  strokes; the well rope creaking; sighs; water poured into the glass and stirred, with glass clinks; the sip, the spit and
  a cough; bare feet on leaves and the guru's staff tapping on the path; the throw; cupped hands scooping water.
- **Ambience** (about -33 dB): a canopy breeze, birds, a far koel and a dove in the ashram, the lake lapping from the
  reveal to the end, and the first crickets in the golden-hour close.
- I evened out the mood levels: the doubt-to-wisdom change at 0:15 had jumped 10 dB, and now it moves about 5 dB.
  The sting, the resolve and the finale swell still jump, on purpose.

## What I fixed in the render
- **Shot 3 (0:09.6 to 0:11), camera inside a tree.** At the end of the crane into the ashram, the camera passed
  through the trunk of a guava tree by the path. The frame went flat brown with the two figures floating over it and
  overlapping. The preview frames (0:06 and 0:09) were taken just before this, so it didn't show there. I moved the crane's
  last two keys to the right of the tree and a little further back, and recentred it. Mohan and the sweeper now stand
  apart inside x 100–980, and the start of the shot (the cut in) is unchanged. Only the camera changed; no staging changed.

## How it was rendered
- The single full render was stopped by the 2-hour background-task limit before it finished. I re-rendered it shot by shot with
  the engine's `segments` mode (two batches of about 35 minutes each, plus shot 3 again after the fix). Then I joined
  the 18 segments without re-encoding and muxed `audio/mix.wav`, the same steps as `reel.sh render`. The frame count
  (1911) and the duration (63.7 s) match the timeline exactly. `stills/contact.jpg` was made from `final.mp4`.

## Left over or unsure
- The salt grains are small white specks and may read faintly on a phone (0:01, 0:40).
- In the sitting shots Mohan's cross-legged legs are short under the dhoti, so on the ghat step (0:45) he can look
  as if he is standing. This was in the approved preview.
- The guru is cut a little by the left edge at the end of shot 13 (0:47). This was in the approved preview.
