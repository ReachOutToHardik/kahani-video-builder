# Shots cookbook

A shot: `shotAt(start, end, 'whip' | 'cut', (ctx, lt, t) => { … })`. `lt` is seconds inside the shot, `t` is reel time.
Time shots to the voice: `ST(i)`/`EN(i)` for sentence edges, `at('cue', i)` for a key word inside shot i. Split a long
sentence into two setups at a cue (`const SPLIT = CUE.word - .2`).

## The standard setup
```js
shotAt(ST(3), ST(4), 'whip', (ctx, lt, t) => {
  const hh = handheld(t, 3), cam = { x: 540 + hh[0], y: 1240 + hh[1], z: 1.15 + lt * .03, r: 0 };
  drawPlace(ctx, cam, 'kitchen', paintKitchen); applyCam(ctx, cam, 1);       // place, then switch to the people layer
  drawStick(ctx, C2(MAA, { x: 620, y: 1740, s: 620, face: { eyes: 'normal', mouth: 'smile' } }));
  sunWarmth(ctx, .2);                                                          // optional grade
});
```

## Patterns
- **Walk in:** `const w = walkTo(lt, 0, 1.6, 1200, 700, 620);` then `x: w.x, legs: w.legs, arms: w.arms, bob: w.bob, lean: w.lean`
  (`flip: -1` when walking left). The feet stay planted.
- **Sit on a chair, front-on:** put the chair and the person behind a desk/counter front drawn after them
  (`SIT.legs`, `shadow: false`, `y = seatY + .3 * s`). **Side-on on a visible chair:** `officeChair(ctx, x, seatY, .85, 1)` +
  `legs: PROFILE_SIT, flip: -1`. Never on top of furniture.
- **Behind a counter:** draw the person (`shadow: false`, a bit higher, y≈1640), then the counter (`kiranaCounter`, `loanDesk`,
  `meetingDesk`) over the legs.
- **Hold a prop:** reach with IK, `arms: { R: { ik: [.3, -.5], bend: -1 } }`, then draw the prop at the hand
  (body units × s from the feet: hand x ≈ x + .3·s·flip, y ≈ y − .5·s).
- **Phone message:** `phoneScreen(ctx, x, y, s, a, t, msg)`: a big phone beside the face; add a `buzz` in cues.py.
- **Things piling up:** `notifStack(ctx, x, y, n, amount, a, t)` with `n` growing on cue words.
- **The reveal / shock:** cut to a close-up (s ≈ 1400, y ≈ 2350, `blurBG(ctx, 10, () => drawPlace(...))`) with the `SAD` face
  and `sweat()`; a `sting` in the music.
- **Comparison card:** `cutVsOpen(...)` style: two white cards side by side with Hindi titles.
- **Stamp moment:** `rubberStamp(ctx, x, y, s, 'APPROVED', '#3f9a2a', a)` popping in on a cue, `stamp_hit` sfx.
- **Time passes:** `monthsCard(ctx, t, a)` (calendar pages) or a whip to the same place at night (`paintApartment(c, 1)`).
- **Happy ending:** walk out into `paintPark` or the new house, `confetti`/`petals`, `resolve` in the music.
- **End card:** last shot `shotAt(ST(n), EN(n), 'cut', (ctx, lt, t) => endCard(ctx, t, lt, { title: 'moral line' }))`.

## Pacing
- 45–65 s reels: 9–14 setups, most 2.5–5 s. A new place or a new angle on every beat; the hook line gets action on frame 1.
- Whip between beats; `'cut'` into the end card.
- Keep camera moves slow (push-ins of .02–.05 zoom per second) with the `handheld` drift on, so stills never look frozen.

## Checking
Render stills at the busiest moment of each shot (`reel.sh stills`). Look for: floating feet (y should be the floor),
legs splayed over chairs, props not in hands, clipped text, anything outside x 100–980 / y 220–1500.
