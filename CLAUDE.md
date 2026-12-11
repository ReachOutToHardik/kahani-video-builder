# Kahani reel factory

This repo makes the story channel's reels: **moral**, **horror**, **raja** and **teaching** stories. It turns a voice
take plus a short brief into a finished vertical Hindi reel: 2D stick-figure people in a 3D world. A GitHub Actions run
(`.github/workflows/reel.yml`) starts Claude Code with "make the reel `<name>`". Nobody is there to answer questions
during a run, so decide sensibly, follow the rules below and write down what you decided. (PrimeScore's ads and
consultancy reels live in a different repo; nothing here is branded.)

The skills live in `.claude/skills/` and are also linked at `~/.claude/skills/`, so paths in their docs work:
- `desi-stick-reels`: the whole pipeline (SKILL.md, references/, template/, sound/, scripts/reel.sh). Read its SKILL.md
  and `references/3d-world.md` first.
- `desi-score`: the real-instrument music, including the theme moods (`mystic`, `royal`, `wisdom`, `finale`,
  `thriller`) and a per-reel `THEME`. Read its SKILL.md. Run it after `reel.sh audio`.

## The four kinds
- `moral`: today's India, an ordinary person (a bus driver, a gatekeeper, a chaiwala, a stranger on a train) doing one
  small brave or kind thing, often at night. A hook that says what the story is, real tension, a reveal or twist, and
  a quiet moral line at the end. Examples: `examples/pehra`, `examples/laltain`. No parent-and-child weepies.
- `horror`: grounded Indian horror (a well, a hotel room, a village at night). Dread over gore; one strong scare;
  an ending that lands. Example: `examples/room-13` and the skill's `examples/kuan-3d-horror`. Never mix horror into
  the other kinds.
- `raja`: old tales. Kings and courts, Chanakya, Birbal, Tenali, folk tales. "एक राजा ने…" style hooks, a puzzle or a
  test, a clever turn, and a moral. Examples: `examples/teen-thaile`, `examples/teen-sawal`, `examples/chanakya-deeya`.
- `teaching`: a guru, a sadhu, the Buddha or any wise person teaches one insight: a parable whose point is the lesson
  itself, not a good deed. For example, the elephant tied by a thin rope, the two stones in a temple, the sadhu and the
  scorpion, or the gift of abuse that isn't accepted. The tone is calm and reflective, and it ends on the teaching line.

## Making a reel (one run)
Inputs are in `inbox/<name>/`:
- `take.mp3`, the user's ElevenLabs take. It is the source of truth for the words.
- `script.txt`, the script with ElevenLabs emotion tags.
- `brief.md`, the kind of reel plus any notes.
- `images/` (optional): pictures to use.

The steps, in order:
1. `bash tools/start_reel.sh <name>` makes `reels/<name>` and copies the take to `audio/vo.wav` (trimmed).
2. Write `reels/<name>/script.json`: one sentence per entry, the spoken words only (no `[tags]`). Make it match
   the take. If the take says something different from script.txt, follow the take.
3. If the trimmed take is longer than about 68 s, run `python ../../tools/tighten.py 0.45` from the reel folder
   (it caps the pauses). If it's still over 72 s, speed the voice up by at most 5% with
   `ffmpeg -i audio/vo.wav -af atempo=1.045 audio/vo2.wav`, then rename it over vo.wav. Do this before the alignment.
4. Write `cues.json` (`{"name": ["word", sentence_index, 0]}`, words without punctuation) for the words the picture
   must hit. From the reel folder, run `python ../../tools/align.py`. It aligns locally with faster-whisper and never
   calls ElevenLabs. Check its CUE list against the silences it prints.
5. Build the world: `web/lib/97-<name>-world.js` (sets, props, cast, moods, `setMood`) and add it to `web/index.html`
   before `98-end-card.js`, along with `three.iife.js`. The fastest good start is to assemble it from an example's world
   file (the kit at its top, the toon materials, the props and cast blocks, the camera and lighting tail), then build
   this story's own sets. Then write `web/shots.js`, keeping the helpers block. Give every story its own places and
   staging.
6. Stills: `bash $R stills <name> t1,t2,...` (the busiest moment of every shot). `$R` is
   `.claude/skills/desi-stick-reels/scripts/reel.sh`; the workflow sets `REELS_DIR=<repo>/reels` so names resolve. Look
   at `stills/sheet.jpg`, and open single stills (`stills/s_<t>.jpg`) where the sheet is too small. Fix and re-check
   against the checklist below. Allow at most 5 rounds; after that, use the best version and note what's left.
7. Preview for the user: `bash tools/preview.sh <name> t1,t2,...`, with 2 frames per shot (its start and its key
   moment) and 12–24 frames in all. Then write `reels/<name>/preview/shots.md`: one short line per frame
   ("01 · 0:02 · the gatekeeper dozes under the bulb"), then a few lines on anything you weren't sure about.
   **The preview run stops here.** The user looks at the frames in the studio and approves them or asks for changes.
8. (Render run, after approval.) Sound: write `cues.py` and `music.py` (see "Sound" below and the examples), run
   `bash $R audio <name>`, then `bash .claude/skills/desi-score/scripts/score.sh reels/<name>`. In the reel's `master.sh`,
   set the music weight to 0.6 and the sidechain ratio to 4. Expect about -14 LUFS with peaks near -1.5 dBFS.
9. Render: **on GitHub, don't.** After your run, the workflow renders the video on eighteen machines in parallel
   (`render.js chunks k 18`: 0.8 s chunks dealt round like cards), joins the slices, adds `audio/mix.wav` and publishes it. One machine would take over an hour
   and hit your two-hour command limit. Instead, as the final check, take stills at the start and the busiest moment of
   every shot (`bash $R stills <name> ...`), because nobody sees the frames between your run and the published video.
   Fix anything broken (a camera inside a tree, someone floating) before you finish. Only when running by hand on a PC
   with a GPU, use `bash $R render <name>`.
10. Write `reels/<name>/REPORT.md`: length, loudness, what each shot shows, what you fixed, anything left or unsure.
    The workflow renders and publishes `final.mp4` with the report as the release notes.
11. Write `reels/<name>/publish.json` for posting it as a YouTube Short (see "Posting it" below). The studio page shows it
    with copy buttons, and it heads the release notes.

## Posting it (publish.json)
`{"title": "...", "alt_titles": ["...", "..."], "description": "...", "tags": ["...", ...]}`. Write it the way a good desi
storytelling channel's owner would, by hand. Nothing in it may sound like AI wrote it.
- **title**: Hinglish: Hindi written in Roman letters the way people type it on YouTube (not Devanagari), 40–70
  characters. Name one concrete, specific detail from the story that makes people need to know more
  ("₹500 ke note ke kinare kajal se likha tha ek shabd…"), and never give away the twist. Allowed: one "…" or "?". Not allowed: emoji, ALL CAPS, "shocking", "must watch", "you won't believe", "AI",
  and hashtags. Two **alt_titles** in a different angle (a question, a character's line from the story).
- **description**: Hinglish too, 3–5 short lines. A one-line teaser (no spoiler), the moral line from the script, one plain line that
  asks people to subscribe for more kahaniyan, then a final line of 3–5 hashtags starting with #shorts (for example
  #shorts #hindikahani #moralstory). Use no other hashtags and no links.
- **tags**: 15–25 YouTube tags, all lower case, at most 450 characters together. Mix these:
  - the story's own words (the place, the object, the hero's job);
  - the kind (moral story, horror story, raja ki kahani, prerak prasang);
  - broad searches: hindi kahani, hindi story, animated story, kahani in hindi, short story.
  Use Devanagari and Roman spellings both, for example "हिंदी कहानी" and "hindi kahani". No other channels' or
  brands' names, and nothing that isn't in the video.

The workflow tells you which run this is:
- **preview**: steps 1–7 for a new reel.
- **changes**: `reels/<name>` exists. Apply the user's changes to the shots (or the timing), re-check the stills for
  what you touched, and make a fresh preview (step 7). Don't render.
- **render**: the user approved the preview. Do steps 8, 10 and 11 (and the final stills check in step 9) without
  changing the shots, unless the stills show something broken. Don't run `reel.sh render`.

## Writing scripts (a run with requests/<id>/request.json)
Read `.claude/skills/desi-stick-reels/references/script-writing.md`, the kind's examples (`examples/*/script.json`)
and the titles in earlier `requests/*/scripts.json` so you don't repeat them. Write `requests/<id>/scripts.json`:
`{"scripts": [{"title": "...", "name": "lowercase-dash-slug", "kind": "moral|horror|raja|teaching", "pitch": "one English line: the story, the twist and why it works", "script": "[tag] line one…\n[tag] line two…"}]}`.
Make as many as the request asks (default 3), each a different story.
- About 1 minute: 800–900 characters including the tags (count them; never over 950), usually 10–11 lines.
  The hook line comes first and must make people stop scrolling: a contradiction, a mystery or a number.
- Every line starts with an emotion tag; never `[whispers]`. The last line is the moral or teaching, short and quotable.
- Hindi in Devanagari. Keep common English words in Latin script.
- Not "same-same": each script needs real tension and a turn the viewer doesn't see coming. Avoid the predictable
  "the stranger was actually good" shape unless the reveal is fresh. Old tales (raja, teaching) are traditional
  stories retold in your own words.
- If the request includes the user's own idea or draft, build on it.

## Progress for the studio page
The page shows the user which step is running and the time left. Report each step as you start it (it takes a second):
- frames run: `bash tools/progress.sh <name> frames 3` before step 5 (designing), `frames 4` before step 6 (checking
  the stills), `frames 5` before step 7 (the preview). The workflow reports steps 1–2 itself.
- render run: the workflow reports every step itself.

## The look (what the user has asked for)
- **Full scenes, never empty.** Dress every set densely: props, furniture, crowds of 2D extras (crowdPass), garlands
  and banners in courts. Outdoors, the horizon is **deep forest**: rings of trees out to the edge, hills, and hazy
  mountains beyond. Add a **good sky**: a gradient, cartoon clouds, a sun disc at dawn and dusk, a moon and stars at night.
- **Cartoon worlds**: toon-shaded (MeshToonMaterial with a 3-band gradient), saturated and clean. Jungles are very
  green with flowers; jails are cartoon stone. Fresh fruit looks vivid; rotten fruit looks dull and matte.
- **Night is readable blue darkness**, never black. Use a blue hemisphere and moon, warm practical lights (lamps,
  bulbs, fires), and lift the exposure on exteriors.
- **Realistic, detailed hero objects** when the story centres on one: the train had a livery, louvres, handrails,
  twin headlights, bogies and a number board.
- Textured surfaces (mud plaster, thatch, wood grain, stone, brass): every texture is drawn in code.

## Still-frame checklist (the user checks these, so check them first)
- **Nothing glitches**: no props popping in or out, no jumps between frames of one shot, no camera inside a wall, a
  tree or a canopy. Prefer clean cuts or a continuous camera move; use whip pans sparingly.
- **Layering is right**: whatever is in front is drawn in front. Use `fgPass` for fences, bushes, car bodies, desks and
  cell bars in front of people. Nobody walks through a log or a wall. Fruit hangs inside the canopy, never in mid-air.
- **Upright and grounded**: people stand or sit upright on real seats (chair, log, bench, stool, throne) at the right
  height (palY for cross-legged, side-on sitting for chairs). No big leans or lying down unless the story needs it.
  Nobody floats or perches on a desk.
- **No overlaps**: stage people side by side with clear gaps, and frame two-shots front-on so they don't merge.
  Arms never cross the body (folded namaste hands are fine) and never poke into someone else's face.
- **Cameras far enough**: in tight interiors, cut a wall away (a dollhouse view) rather than jamming the lens against
  a face. Keep the key action inside x 100–980 and y 220–1500, and make sure faces are readable.
- **Good direction**: every shot moves (crane, orbit, tracking, push-in, slow drift), there's one clear idea per shot,
  the shot changes on the line it belongs to, and cue words get a visible beat.

## Sound
- **One score, not a medley.** Use the theme moods so one melody runs through the reel: for example
  `mystic` → `royal` → `wisdom` → `finale`, or `mystic` → `tense` → `thriller` → `wisdom` → `finale` for an action beat.
  Allow at most one or two hits (a `sting` on the shock, a `resolve` on the relief). Use `MUSIC_DB = -19` (about
  -18.5 for action), and start `music.py` with the fallback line from desi-score's SKILL.md.
- **Cinematic, layered effects, but not cluttered.** Build each effect from real layers (an engine is a rumble plus a
  whine plus a clatter), filter and quieten it by distance, pan it, and give outdoor sounds a field reverb
  (`examples/laltain/cues.py`). Pick a few effects that matter for each beat, with a light ambience under them,
  normalised to about -30 to -36 dB.
- Cut the music to silence under a big sound moment (brakes, a scream) and resolve after it.

## The user's standing rules
- Length: at most 1:10 (70 s); a few seconds over is fine. Don't over-tighten natural pauses.
- No captions, no end card, no ding: fade to black on the moral line.
- Tense or sad moments use the simple SAD face; never goofy grimaces. Keep the original eye style.
- Light 2D people with the scene (stickLit/shadeLayer, multiply and overlay), never a grey wash.
- Music: desi-score's real instruments, ducked under the voice. Never call the ElevenLabs API.

## Repo layout
`inbox/` inputs · `reels/` working reels (sources are committed; renders are not, see .gitignore) ·
`examples/` six finished reels' sources from this channel · `tools/` start_reel.sh, align.py (local alignment),
tighten.py, ci_setup.sh, studio.py · `portal/` the online studio (Vercel).
