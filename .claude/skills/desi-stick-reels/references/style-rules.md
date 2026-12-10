# Style rules learned from the user's feedback

Each rule exists because an earlier version was rejected. The reason matters more than the letter.

| Rule | Why |
|---|---|
| Sad or tense moments use `SAD = { eyes: 'normal', mouth: 'frown', look: [0, .6], browAng: .32 }`, optionally `sweat()` | A goofy grimace ('teeth' mouth) read as comedy in a tense moment; the user wanted "just sad". |
| Keep the original eyes (`eyes: 'normal'`, the default pupil and highlight) | A redesigned eye was called "so bad, make it old". Other eye styles ('happy', 'wide', 'smug', 'half', 'squint') are fine for their moments. |
| End card: white background, logo or moral line, one short line, the URL, a small grey disclaimer | A navy card with confetti and glow was "too AI". `endCard()` in `98-end-card.js` is the approved look. |
| Grounded stories, no horror or ghosts | A haunted take on a credit-card story was rejected ("why horror"). |
| People sit on real chairs: desk front hides the legs, or side-on `PROFILE_SIT` on a visible chair | Sitting on top of a desk, and knees splayed over a visible office chair, both looked "awkward". `meetingScene()` is the approved layout. |
| Painted, realistic-2D backgrounds (gradients, texture, soft shadows), flat stick people in front | The user wanted "2D but realistic". Paint new places with `lin`, `rad`, `texture`, `softShadow` like `95-more-places.js`. |
| Walks use `walkTo()`/`gait()` | The distance-driven cycle plants the feet; earlier walks slid. |
| Each new story gets new places and staging | The user noticed and disliked repeated rooms and the same "bank counter + laptop" routine. |
| Warm acoustic guitar (chords, picking, strums), ducked under the voice | Synth music sounded "very AI"; real-sounding chords landed. |
| Audio is engineered: voice EQ, de-ess, compression, sidechain ducking, -14 LUFS | "The audio doesn't sound good" before master.sh existed. |
| No captions unless asked | The user chose no captions for these reels. (`WORDS` stays empty in `words.js`.) |
| Hindi text on screen is fine (the browser falls back to a Devanagari font) | Signs, chalkboards, comparison cards in Hindi help the audience. |

Framing: 1080×1920. Keep faces and key props inside x 100–980, y 220–1500 (Instagram/YouTube UI covers the rest).
Typical full-body framing: people at y ≈ 1740 with s ≈ 620, camera `{x: 540, y: 1240, z: 1.15}` with `handheld()` drift.
Close-ups: s ≈ 1400 with the figure low in frame and a blurred place behind (`blurBG`).
