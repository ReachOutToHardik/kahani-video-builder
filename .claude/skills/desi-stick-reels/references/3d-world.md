# 3D backgrounds, 2D characters

The user's favourite look since the "कुआँ" and "टिफ़िन" reels: a real three.js set (toon outlines, soft shadows, fog,
day/night moods) rendered into the canvas, with the flat stick people drawn on top at the screen point their 3D
feet project to. People stay 2D, sets are 3D.

## Set up a 3D reel
1. `bash "$R" new <name>` as usual.
2. Copy `addons/3d/three.iife.js` to `web/three.iife.js`. Then copy a world file to `web/lib/97-three-world.js`: start
   from `97-three-world-pune.js` (old Pune building, rented room, Aunty's home) and rebuild the sets for the new story.
   Every story gets new places.
3. In `web/index.html` add `<script src="three.iife.js"></script><script src="lib/97-three-world.js"></script>`
   just before `lib/98-end-card.js`. `lib/85-rig-plus.js` is already in the template.
4. Write `web/shots.js` with the helpers block from `examples/tiffin-3d/web/shots.js` (who, walk3, stairs3, handXY,
   grade, fadeIO, KE, props).

`examples/tiffin-3d` is the reference reel and uses the current rig. `examples/kuan-3d-horror` is older: its world has
its own stick3D and has none of the arm fixes. Read it for the village, the well, the mist and the night moods only.

## The world file's contract
- `setMood(name, t, overrides)`: sky, fog, sun and hemisphere light, practical lights, and the state of props.
  Examples: doors (`door`, `nDoor`), the tiffin's position, steam, flame, fairy lights, `sunAt` (move the shadow
  camera to an interior that sits at x = 200 / 400).
- `cam3(pos, look, fov)`: 9:16 has a narrow horizontal view. Interiors need fov 46–58. Keep the camera 2–3 m from
  people, or they fill the frame.
- `draw3D(ctx, {blur})` renders the set. `drawFG3D(ctx)` redraws the foreground layer (railings, the dining table)
  over the people. Call it only when the camera is on the far side of those objects from the people.
- `scr(p)`: world point → screen [x, y, depth].
- `pose3D(preset, feet, heightM, opts)` works out a pose without drawing. `stick3D(ctx, …, lit)` poses and draws.
  `stickLit(ctx, opts, lit)` draws a pose you already have. `handWorld(opts, 'L'|'R')` gives the hand's world point,
  for props that hang from the hand.
- `opts.ik = { near: {p, hand}, far: {p}, L: {p}, R: {p} }`: reach for world points. `near` uses the hand on the
  target's side, so arms never cross the body.
- Interiors live far from the outdoor set (x = 200, 400), each with a helper like `NRP(x, y, z)` for local points.
- Lighting on people: pass a `lit` wash (`LIT.morning`, `{wash, warm, warmR, warmCol}`) so they sit in the scene's light.

## The rig (lib/85-rig-plus.js), the user's rules
- **Arms are smooth rubber-hose curves.** The elbow bends out and down automatically; never fold an arm across the
  chest. If a still shows crossed arms, the target is on the wrong side: use `near`.
- Hands: `hands: {L, R}` with 'relaxed' | 'open' | 'point' | 'fist' | 'wave' | 'hold' | 'thumb'.
- Faces: pass `t` (who() does it) for auto-blink and breathing. Eyes: normal, wide, happy, soft, shy, squint.
  Mouths: smile, soft, shy, talk (open 0..1), laugh, bigSmile, o, pout, wobble, frown, flat.
  Also: `blush`, `tear`, `lids`, `browAng`, `browUp`, and `browL` / `browR` (each brow on its own).
- Motion: `poseAt(t, keys)` (keyframes with a soft overshoot), `talkArms(t, energy)`, `talkMouth(t)`, `idleArms(t)`.
- Women: the `NEHA` preset (long hair, kurti, dupatta, earrings, lashes, bindi) and the `AUNTY` preset (saree, bun with
  gajra, glasses, bangles). Build new characters the same way: `hairBack`, `hair`, `behindHead`, `outfit`, `tw`.
- Sitting: side-on, `legs: PROFILE_SIT, legLen: 1.55`, on a real 3D chair. At a table, the table goes in the FG layer
  and hides the legs.

## Gotchas
- `three.iife.js` is three.cjs wrapped as `(function (exports) {...})(window.THREE = {})`. Loaded raw, its names clash
  with lib.js. New top-level names must not clash with the library either (`GROUND` did).
- Steel needs low metalness (about .35) plus a little emissive: there is no environment map, so high metalness renders black.
- Canvas textures with Devanagari text: redraw them on the first `setMood`, because the font may not be loaded yet.
- Ground-level shots through walls or railings: a 2D person is always drawn over the 3D set, so a camera outside a
  railing needs `drawFG3D`.
- Check stills at the busiest moments for: crossed arms, people too big or cut off, props not in hands, and
  floating feet.
