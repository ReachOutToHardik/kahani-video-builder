# Writing the narration

The voice carries these reels, so the script is most of the work. The user writes in Hinglish; the narration is
Hindi in Devanagari (English words stay as people say them: "credit card", "EMI", "office").

## Shape
1. **Hook line first.** One line that tells the viewer what kind of story this is and why to stay, before the story
   starts. It describes the story; it doesn't just tease. Examples of the tone:
   - "उस हॉस्टल में उसे वो मिला, जो वो ज़िंदगी भर नहीं भूल पाएगा।"
   - "एक कार्ड काटा, और सोचा कहानी ख़त्म… पर असली कहानी तो वहीं से शुरू हुई।"
2. **The setup:** a named, ordinary person (Ankit, Priya, Sharma ji) in an everyday place.
3. **The turn:** one small, believable mistake or misunderstanding.
4. **It grows:** two or three beats where it gets worse, with concrete details (₹590 becomes ₹4,800, a date, a message).
5. **The low point:** one line, then a beat of silence in the read.
6. **The fix:** what was actually true, and the simple thing that solved it.
7. **The payoff and lesson:** one line the viewer can repeat. For an ad, the brand comes in only as the helper in step 6
   and on the end card, never as a hard sell.

## Rules the user set
- **About 1000 characters at most** (an ElevenLabs free-plan take). Count before showing it.
- **ElevenLabs format:** start every line with an emotion tag for the v3 model, e.g. `[excited]`, `[serious]`, `[playful]`,
  `[sad]`, `[curious]`, `[confident]`, `[thoughtful]`, `[warm]`, `[hopeful]`, `[disappointed]`, `[mysterious]`, `[surprised]`
  (a second tag mid-line for a mood switch). **Never `[whispers]`**: it came out too quiet. Use `…` for pauses.
  The tags count toward the ~1000 characters. Keep script.json WITHOUT the tags (plain sentences) so alignment matches the words.
- **Narrator voice**, third person, like a storyteller ("अंकित ने सोचा…"), with a line or two of dialogue at most.
- **Common, relatable stories**: rent, a sister's wedding, a mother's house, a closed credit card, a first salary,
  a phone EMI, a shop loan. Things the audience has lived.
- Not horror, not preachy, no "AI" phrasing.
- Facts must be right (fees, timelines, how bureaus report). For ads: never promise a score jump, an approval or a
  timeline.

## Handing it over
Show the script as plain text the user can paste into ElevenLabs, with the character count. Suggest the voice settings
that worked: stability about 0.45, similarity 0.8, style 0.3, model `eleven_multilingual_v2`. Save `script.json` as a JSON
list with one sentence per entry, the same text the voice will read, so the alignment matches.
