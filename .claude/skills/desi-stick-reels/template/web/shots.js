// ---------- shots: one entry per setup, timed in seconds of the voiceover ----------
// This starter is the LIBRARY PREVIEW reel (one shot per new place). For a real story, keep the helpers block
// and replace the shots. See references/shots-cookbook.md for patterns (walks, sitting, phones, reveals, sad faces).

// ---- helpers (keep these) ----
const handheld = (t, a = 4) => shake(t * .35, a, 1, 2);                  // gentle camera drift
const LEAD = .12;                                                         // cut a hair before the line starts
const ST = i => (i === 0 ? 0 : SENT[i][0] - LEAD);                        // start of sentence i
const EN = i => (i === SENT.length - 1 ? SENT[i][1] + 2.4 : ST(i + 1));   // end of sentence i (the last one holds 2.4 s)
const SHOTS = [];
const shotAt = (start, end, tr, draw) => SHOTS.push({ start, end, tr, draw });   // tr: 'whip' or 'cut' (transition out)
const at = (name, i) => CUE[name] - ST(i);                                // a cue word's time inside shot i
const blurBG = (ctx, px, fn) => { ctx.save(); ctx.filter = `blur(${px}px)`; fn(); ctx.restore(); };
const SAD = { eyes: 'normal', mouth: 'frown', look: [0, .6], browAng: .32 };   // the approved sad face for tense moments

// 0 — kitchen: Maa cooking, the pressure cooker on the stove
shotAt(0, ST(1), 'whip', (ctx, lt, t) => {
  const hh = handheld(t, 3), cam = { x: 560 + hh[0], y: 1240 + hh[1], z: 1.15 + lt * .03, r: 0 };
  drawPlace(ctx, cam, 'kitchen', paintKitchen); applyCam(ctx, cam, 1);
  drawStick(ctx, C2(MAA, { x: 620, y: 1740, s: 620, arms: { L: [.4, -.3], R: { ik: [.3, -.5 + Math.sin(t * 6) * .02], bend: -1 } }, face: { eyes: 'normal', mouth: 'smile', look: [.6, .2] } }));
  steam(ctx, 530, 690, t, 3, 1.2, .5);
});
// 1 — kirana: the shopkeeper behind the counter, a kid buying sweets
shotAt(ST(1), ST(2), 'whip', (ctx, lt, t) => {
  const hh = handheld(t, 3), cam = { x: 540 + hh[0], y: 1240 + hh[1], z: 1.15, r: 0 };
  drawPlace(ctx, cam, 'kirana', c => paintKirana(c)); applyCam(ctx, cam, 1);
  drawStick(ctx, C2(SHOPKEEPER, { x: 380, y: 1640, s: 560, shadow: false, arms: { L: [.3, -.2], R: [1.2, -.6] }, face: { eyes: 'happy', mouth: 'smile' } }));
  kiranaCounter(ctx, 420, 1420, 700);
  const w = walkTo(lt, 0, 1.6, 1200, 860, 440);
  drawStick(ctx, C2(KID, { x: w.x, y: 1760, s: 440, flip: -1, legs: w.legs, arms: w.arms, bob: w.bob, lean: w.lean, face: { eyes: 'normal', mouth: 'grin' } }));
});
// 2 — classroom: the teacher writes on the board
shotAt(ST(2), ST(3), 'whip', (ctx, lt, t) => {
  const hh = handheld(t, 2), cam = { x: 540 + hh[0], y: 1180 + hh[1], z: 1.12, r: 0 };
  drawPlace(ctx, cam, 'classroom', paintClassroom); applyCam(ctx, cam, 1);
  chalkWrite(ctx, 'आज का सबक:', 150, 560, 64, lt / 1.2); chalkWrite(ctx, 'बचत = सुकून', 150, 690, 72, (lt - 1.2) / 1.2);
  drawStick(ctx, C2(TEACHER, { x: 820, y: 1740, s: 620, arms: { L: [.3, -.2], R: { ik: [-.45, -.75], bend: 1 } }, face: { eyes: 'normal', mouth: 'smile', look: [-1, -.3] } }));
});
// 3 — bus stop: waiting, the bus arrives
shotAt(ST(3), ST(4), 'whip', (ctx, lt, t) => {
  const hh = handheld(t, 3), cam = { x: 540 + hh[0], y: 1280 + hh[1], z: 1.1, r: 0 };
  drawPlace(ctx, cam, 'busstop', paintBusStop); applyCam(ctx, cam, 1);
  drawBus(ctx, lerp(2200, 700, easeOut(clamp(lt / 2.2))), 1520, .7, t);
  drawStick(ctx, C2(HERO, { x: 420, y: 1800, s: 600, arms: { L: [.3, -.2], R: [.3, -.2] }, face: { eyes: 'normal', mouth: 'flat', look: [1, 0] } }));
});
// 4 — hospital: worried, waiting
shotAt(ST(4), ST(5), 'whip', (ctx, lt, t) => {
  const hh = handheld(t, 2), cam = { x: 520 + hh[0], y: 1240 + hh[1], z: 1.15 + lt * .04, r: 0 };
  drawPlace(ctx, cam, 'hospital', paintHospital); applyCam(ctx, cam, 1);
  drawStick(ctx, C2(PAPA, { x: 360, y: 1740, s: 620, arms: { L: [.5, -1.6], R: [.5, -1.6] }, face: SAD }));
  drawStick(ctx, C2(DOCTOR, { x: 860, y: 1740, s: 620, flip: -1, arms: { L: [.3, -.2], R: [.9, -.8] }, face: { eyes: 'normal', mouth: 'flat' } }));
});
// 5 — office meeting: host behind the desk, guest side-on in a visitor chair
shotAt(ST(5), ST(6), 'whip', (ctx, lt, t) => {
  const hh = handheld(t, 2), cam = { x: 560 + hh[0], y: 1180 + hh[1], z: 1.05, r: 0 };
  meetingScene(ctx, cam, t, { host: EXPERT, guest: HERO, screen: { rowState: lt > 1.4 ? 2 : 1, title: 'Hero • report' },
    hostPose: { arms: { L: [.4, -.3], R: [2.4, .3] }, face: { eyes: 'normal', mouth: 'smile', look: [.6, -.6] } },
    guestPose: { face: { eyes: lt > 1.4 ? 'happy' : 'normal', mouth: lt > 1.4 ? 'grin' : 'flat', look: [-.5, -.6] } } });
});
// 6 — end card (no brand set: a moral line)
shotAt(ST(6), EN(6), 'cut', (ctx, lt, t) => endCard(ctx, t, lt, { title: 'हर कहानी में एक सबक होता है।', sub: 'desi-stick-reels • library preview' }));
