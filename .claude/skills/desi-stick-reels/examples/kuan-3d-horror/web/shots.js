// ---------- shots: "कुआँ" — a 3D village under 2D stick people ----------
// Every shot: setMood → cam3 → draw3D → stick3D people → (drawFG3D) → grade.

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

// ---- 3D helpers for this reel ----
const hh3 = (t, a = .03) => { const h = shake(t * .35, a, 1, 2); return [h[0], h[1]]; };           // metres of drift on the look point
const L3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const add3 = (a, d) => [a[0] + d[0], a[1] + d[1], a[2] + (d[2] || 0)];
const bump = (t, a, b, f = .25) => clamp((t - a) / f) * (1 - clamp((t - b) / f));
function grade(ctx, k = 1, col = 'rgba(8,12,30,') {   // horror vignette, heavier than the house one
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createRadialGradient(540, 900, 380, 540, 960, 1150); g.addColorStop(0, col + '0)'); g.addColorStop(1, col + (.55 * k) + ')');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
function fadeIO(ctx, lt, dur, fin = .35, fout = 0) {
  const a = Math.max(fin ? 1 - clamp(lt / fin) : 0, fout ? clamp((lt - (dur - fout)) / fout) : 0);
  if (a > 0) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
}
const AH = 1.45, DH = 1.36;                     // Aarav's and Dadi's heights in metres
const WARN_ARM = (t) => ({ ik: [.4, -.84 + Math.sin(t * 5) * .01], bend: -1 });   // a raised warning finger
const LANT_W = [.95, PL + 1.75, DOOR_Z + .3];    // the porch lantern (for warm light on faces)
const RLANT_W = RP(-2.85, 1.4, -1.4);           // the room lantern
const SPLIT0 = 3.08, SPLIT5 = 30.02, SPLIT12 = 60.86;
// a person walking between world points a→b, t0..t1 (feet planted)
function walk3(lt, t0, t1, a, b, s = 560, hM = AH, o = {}) {
  const d = Math.hypot(b[0] - a[0], b[2] - a[2]), K = s / hM, w = walkTo(lt, t0, t1, 0, d * K, s, o), u = w.x / (d * K);
  return { p: L3(a, b, u), g: { legs: w.legs, arms: w.arms, bob: w.bob, lean: w.lean, headTilt: w.headTilt }, moving: w.moving };
}

// 0a — night: Dadi at the door under the lantern, finger raised — the rule
shotAt(0, SPLIT0, 'cut', (ctx, lt, t) => {
  setMood('night', t, { mist: .32 }); mistDrift(t);
  const k = ease(clamp(lt / 3.1)), h = hh3(t);
  cam3(L3([2.3, 1.25, 9.2], [1.55, 1.2, 7.7], k), [.35 + h[0], 1.38 + h[1], 2.6], 34);
  draw3D(ctx);
  stick3D(ctx, DADI, [1.0, PL, 2.78], DH, { flip: -1, arms: { L: [.25, -.1], R: WARN_ARM(t) }, face: { eyes: 'normal', mouth: 'flat', look: [.2, .1], browAng: -.12 } },
    { wash: 'rgba(14,22,58,.38)', warm: LANT_W, warmR: 700, warmCol: 'rgba(255,150,60,.4)' });
  grade(ctx); fadeIO(ctx, lt, SPLIT0, .5);
});
// 0b — the well at night, the camera creeping up on it; the bucket swings on "जवाब"
shotAt(SPLIT0, ST(1), 'cut', (ctx, lt, t) => {
  const sw = .05 + .14 * clamp((t - CUE.jawab + .1) / .4);
  setMood('night', t, { mist: .38, swing: sw, moon: [3.6, 2.0, -5.8] }); mistDrift(t);
  const k = ease(clamp(lt / 4.2)), h = hh3(t, .025);
  cam3(L3([3.0, .55, .7], [4.5, .72, -1.7], k), [WX + h[0], 1.25 + h[1], WZ], 36);
  draw3D(ctx); grade(ctx, 1.1);
});
// 1 — day: Aarav arrives with a bag, Dadi waves from the porch (camera tracks sideways)
shotAt(ST(1), ST(2), 'cut', (ctx, lt, t) => {
  setMood('day', t); mistDrift(t);
  const k = ease(clamp(lt / 3.6)), h = hh3(t, .02), cx = lerp(4.6, 2.4, k);
  cam3([cx, 1.5, 11.8], [cx - 2.9 + h[0], 1.3 + h[1], 3.5], 46);
  draw3D(ctx);
  stick3D(ctx, DADI, [-.95, PL, 2.8], DH, { arms: { L: [.25, -.1], R: { ik: [.32, -.92 + Math.sin(t * 9) * .04], bend: -1 } }, face: { eyes: 'happy', mouth: 'smile', look: [.6, 0] } }, DAY_LIT);
  const w = walk3(lt, 0, 2.9, [4.3, 0, 9.6], [1.4, 0, 4.6], 560);
  const o = stick3D(ctx, AARAV, w.p, AH, Object.assign({}, w.g, { flip: -1, arms: Object.assign({}, w.g.arms, { R: [.18, -.08] }), face: { eyes: w.moving ? 'normal' : 'happy', mouth: 'smile', look: [.4, -.1] } }), DAY_LIT);
  // the bag in his hand
  const bx = o.x - o.s * .2, by = o.y - o.s * .3 + (w.g.bob || 0) * o.s;
  ctx.save(); ctx.translate(bx, by); rrect(ctx, -o.s * .1, 0, o.s * .2, o.s * .13, o.s * .025); fillStroke(ctx, '#7a3a2a', o.s * .012);
  ctx.beginPath(); ctx.arc(0, 0, o.s * .04, Math.PI, 0); ctx.lineWidth = o.s * .012; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
  grade(ctx, .4, 'rgba(40,20,10,');
});
// 2 — day: a crane over the roof down to the old well, ending looking into the dark shaft
shotAt(ST(2), ST(3), 'cut', (ctx, lt, t) => {
  setMood('day', t, { swing: .02 });
  const d = ST(3) - ST(2), k = ease(clamp(lt / d)), h = hh3(t, .02);
  cam3(L3([1.6, 8.6, 6.8], [WX - .15, 3.5, WZ + 1.85], k), L3([WX, .5, WZ], [WX + h[0], -2.2, WZ + .15], ease(clamp(lt / d * 1.05))), 40);
  draw3D(ctx); grade(ctx, .6 + .6 * k, 'rgba(10,10,14,');
});
// 3 — night, inside: Dadi chains the door ("कुंडी") and turns to warn Aarav
shotAt(ST(3), ST(4), 'cut', (ctx, lt, t) => {
  const kt = at('kundi3', 3), chainK = clamp((lt - kt + .2) / .5), turned = lt > at('kundi3', 3) + 2.2;
  setMood('room', t, { rlamp: 1, beam: 18, seam: .5, chain: lerp(Math.sin(t * 2) * .2, -.05, chainK) });
  const k = ease(clamp(lt / 5.9)), h = hh3(t, .02);
  cam3(L3(RP(1.7, 1.3, 2.7), RP(1.35, 1.25, 2.0), k), RP(.25 + h[0], 1.0 + h[1], -3), 52);
  draw3D(ctx);
  const lit = ROOM_LIT(RLANT_W);
  stick3D(ctx, AARAV, RP(1.25, 0, -1.85), AH, { flip: -1, face: { eyes: 'normal', mouth: turned ? 'smirk' : 'flat', look: [.3, 0] } }, lit);
  const reach = turned ? null : { R: { p: RP(-.02, 1.05, -2.86), bend: -1 } };
  stick3D(ctx, DADI, RP(-.62, 0, -2.5), DH, { arms: turned ? { L: [.25, -.1], R: WARN_ARM(t) } : { L: [.25, -.1], R: [.3, -.1] }, ik: reach, face: { eyes: 'normal', mouth: 'flat', look: turned ? [.8, .1] : [1, -.3], browAng: turned ? -.12 : 0 } }, lit);
  grade(ctx, 1.0); fadeIO(ctx, lt, 6, .3);
});
// 4 — Aarav laughs it off by the moonlit window; Dadi watches
shotAt(ST(4), ST(5), 'cut', (ctx, lt, t) => {
  setMood('room', t, { rlamp: 1, beam: 22, seam: .5 });
  const h = hh3(t, .02);
  cam3(L3(RP(.1, 1.3, 2.6), RP(.3, 1.28, 2.0), ease(clamp(lt / 4.4))), RP(.6 + h[0], .95 + h[1], -1.6), 52);
  draw3D(ctx);
  const lit = ROOM_LIT(RLANT_W), laughing = lt < 1.5;
  stick3D(ctx, DADI, RP(-.45, 0, -2.3), DH, { arms: POSE.hips.arms, face: { eyes: 'normal', mouth: 'flat', look: [.8, 0], browAng: -.1 } }, lit);
  stick3D(ctx, AARAV, RP(1.2, 0, -1.0), AH, { flip: -1, arms: laughing ? laughArms(t) : { L: [1.1, -1.0], R: [1.1, -1.0] }, bob: laughing ? Math.abs(Math.sin(t * 11)) * -.01 : 0, headTilt: laughing ? -.08 : .05,
    face: { eyes: laughing ? 'happy' : 'smug', mouth: laughing ? 'grin' : 'smirk', look: [.4, 0] } }, lit);
  grade(ctx, .9);
});
// 5a — the third night: the clock strikes twelve ("बारह")
shotAt(ST(5), SPLIT5, 'cut', (ctx, lt, t) => {
  const twelve = t >= CUE.barah;
  setMood('room', t, { rlamp: .45, beam: 14, seam: .8, clock: twelve ? [12, 0] : [11, 59] });
  const k = ease(clamp(lt / 2.9)), h = hh3(t, .008);
  cam3(L3(RP(-.95, 1.5, -.7), RP(-1.1, 1.52, -1.55), k), RP(-1.15 + h[0], 1.48 + h[1], -2.95), 36);
  draw3D(ctx); grade(ctx, 1.2); fadeIO(ctx, lt, 3, .45);
});
// 5b — Aarav awake in the dark, facing the door; a shadow passes the gap; the door rattles on "दरवाज़ा"
shotAt(SPLIT5, ST(6), 'cut', (ctx, lt, t) => {
  const rt = t - CUE.darwaza5, rattle = rt > -.05 ? Math.exp(-Math.max(0, rt) * 2.2) : 0;
  setMood('room', t, { rlamp: .4, beam: 14, seam: .9 * (1 - .85 * bump(t, 31.3, 32.5, .3)), rattle, chain: rattle * Math.sin(t * 40) * .4 });
  const k = ease(clamp(lt / 4.5)), h = hh3(t, .015);
  cam3(L3(RP(1.6, 1.32, 1.7), RP(1.25, 1.28, .8), k), RP(.1 + h[0], 1.0 + h[1], -3), 50);
  draw3D(ctx);
  stick3D(ctx, AARAV, RP(.8, 0, -1.1), AH, { flip: -1, arms: { L: [.25, -.3], R: [.25, -.3] }, face: Object.assign({}, SAD, { look: [.6, -.1] }) }, ROOM_LIT(RLANT_W));
  if (rattle > .1) { const p = scr(RP(.55, 1.5, -1.1)); sweat(ctx, p[0], p[1], 22, clamp(rattle * 2)); }
  grade(ctx, 1.25);
});
// 6 — close-up: it was his mother's voice (a thought bubble with Maa)
shotAt(ST(6), ST(7), 'cut', (ctx, lt, t) => {
  setMood('room', t, { rlamp: .4, beam: 14, seam: .9 });
  cam3(RP(1.2, 1.3, .2), RP(-.1, 1.1, -3), 40); draw3D(ctx, { blur: 9 });
  stickLit(ctx, C2(AARAV, { x: 600, y: 2290, s: 1450, flip: -1, arms: { L: [.2, -.1], R: [.2, -.1] }, face: { eyes: 'normal', mouth: 'o', look: [.5, -.2], browAng: .32 } }), ROOM_LIT(RLANT_W));
  sweat(ctx, 300, 1120, 30, clamp(lt * 2));
  const a = clamp((lt - .25) / .3);
  if (a > 0) {
    thoughtBubble(ctx, 380, 560, 420, 340, [470, 900], a);
    ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.ellipse(380, 560, 175, 140, 0, 0, TAU); ctx.clip();
    drawStick(ctx, C2(MAA, { x: 380, y: 860, s: 440, shadow: false, face: { eyes: 'normal', mouth: 'smile' } })); ctx.restore();
  }
  grade(ctx, 1.1);
});
// 7 — but Maa was in the city, 300 km away: the camera cranes up over the dark village
shotAt(ST(7), ST(8), 'cut', (ctx, lt, t) => {
  setMood('night', t, { lamp: .8, mist: .32, key: 1.8, hemi: .8 }); mistDrift(t);
  const k = ease(clamp(lt / 3.5));
  cam3(L3([3.5, 2.4, 10], [2.5, 12, 14], k), L3([0, 1.3, 1], [0, 0, -3], k), 40);
  draw3D(ctx); grade(ctx, 1.0);
  mapCard(ctx, lt, clamp((lt - .45) / .3));
});
// 8 — the well again; the voice cries from inside; cold light rises; fingers hook over the rim on "कुएँ"
shotAt(ST(8), ST(9), 'cut', (ctx, lt, t) => {
  const hk = clamp((t - CUE.kuen8 + .05) / .45);
  setMood('night', t, { mist: .42, swing: .1, wellGlow: (2 + 7 * clamp((lt - .8) / 4)) * (1 + .15 * Math.sin(t * 9)), moon: [1.6, .9, -3.6] }); mistDrift(t);
  const k = ease(clamp(lt / 6)), h = hh3(t, .02);
  cam3(L3([WX - 1.9, 1.35, WZ + 4.6], [WX - 1.1, 1.55, WZ + 3.2], k), [WX + h[0], .55 + h[1], WZ], 38);
  draw3D(ctx);
  if (hk > 0) {   // thin grey fingertips curling over the front rim, facing us
    const dir = [-.33, .94], rim = [WX + dir[0] * 1.07, .91, WZ + dir[1] * 1.07], p = scr(rim), q = scr([rim[0] + .3, .91, rim[2]]), u = Math.abs(q[0] - p[0]) / .3;
    ctx.save(); ctx.translate(p[0], p[1]); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < 4; i++) {
      const fx = (-.045 + i * .03) * u, len = [.05, .062, .06, .046][i] * u * easeOut(hk), wob = Math.sin(t * 7 + i) * .002 * u;
      ctx.beginPath(); ctx.moveTo(fx - .004 * u, -.03 * u); ctx.quadraticCurveTo(fx + .006 * u, -.004 * u, fx + .002 * u + wob, .012 * u);
      ctx.quadraticCurveTo(fx + wob, len * .7, fx - .006 * u + wob, len);
      ctx.lineWidth = .02 * u; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = .012 * u; ctx.strokeStyle = '#8f9a9c'; ctx.stroke();
      circle(ctx, fx - .006 * u + wob, len - .002 * u, .0035 * u); ctx.fillStyle = '#2a2e30'; ctx.fill();
    }
    ctx.restore();
  }
  grade(ctx, 1.15);
});
// 9 — his hand reaches the chain ("कुंडी")... Dadi grabs his wrist from behind ("कलाई")
shotAt(ST(9), ST(10), 'cut', (ctx, lt, t) => {
  const tg = at('kalai', 9), grab = lt >= tg - .1;
  setMood('room', t, { rlamp: .5, beam: 14, seam: .9, chain: grab ? Math.sin(t * 30) * .15 * Math.exp(-(lt - tg) * 3) : .04 });
  const k = ease(clamp(lt / 4.9)), h = hh3(t, .015);
  cam3(L3(RP(1.35, 1.32, 1.3), RP(1.15, 1.3, .6), k), RP(.3 + h[0], 1.05 + h[1], -3), 46);
  draw3D(ctx);
  const lit = ROOM_LIT(RLANT_W), latch = RP(.02, 1.05, -2.86), rest = RP(.42, .78, -2.25);
  const rk = ease(clamp((lt - .5) / 1.6)) * (grab ? .9 : 1), hand = L3(rest, latch, rk);
  stick3D(ctx, AARAV, RP(.55, 0, -2.3), AH, { flip: -1, ik: { R: { p: hand, bend: 1 } }, face: grab ? Object.assign({}, SAD, { look: [-.8, 0] }) : { eyes: 'half', mouth: 'flat', look: [.6, -.2] } }, lit);
  const w = walk3(lt, tg - 1.0, tg - .15, RP(2.0, 0, -1.4), RP(1.2, 0, -1.8), 600, DH);
  stick3D(ctx, DADI, w.p, DH, Object.assign({}, w.g, { flip: -1, ik: lt > tg - .35 ? { R: { p: L3(RP(.7, 1.0, -2.0), hand, clamp((lt - tg + .35) / .25)), bend: 1 } } : null,
    face: { eyes: 'normal', mouth: 'flat', look: [.7, 0], browAng: -.1 } }), lit);
  grade(ctx, 1.1);
});
// 10 — Dadi, quietly: "your mother called this evening" — the call log on her old phone
shotAt(ST(10), ST(11), 'cut', (ctx, lt, t) => {
  setMood('room', t, { rlamp: .6, beam: 14, seam: .9 });
  const h = hh3(t, .015);
  cam3(L3(RP(-1.5, 1.3, 1.0), RP(-1.25, 1.28, .5), ease(clamp(lt / 3.4))), RP(.35 + h[0], 1.0 + h[1], -2.2), 50);
  draw3D(ctx);
  const lit = ROOM_LIT(RLANT_W), ph = clamp((t - CUE.phone + .3) / .35);
  stick3D(ctx, AARAV, RP(.85, 0, -2.25), AH, { flip: -1, face: SAD }, lit);
  const hand = RP(.18, 1.02, -1.6);
  const o = stick3D(ctx, DADI, RP(-.2, 0, -1.65), DH, { ik: ph > 0 ? { R: { p: hand, bend: -1 } } : null, face: { eyes: 'normal', mouth: 'flat', look: [.8, 0], browAng: .12 } }, lit);
  if (ph > 0) { const p = scr(hand); oldPhone(ctx, p[0] + o.s * .02, p[1] - o.s * .05, o.s * .1 * (.8 + .2 * backOut(ph)), ['माँ', 'शाम 7:12', 'कॉल'], ph); }
  grade(ctx, 1.0);
});
// 11 — outside: everything goes still; the cold light in the well dies on "शांत"
shotAt(ST(11), ST(12), 'cut', (ctx, lt, t) => {
  const dead = clamp((t - CUE.shant + .3) / .8);
  setMood('night', t, { lamp: .7, mist: .4, key: 2.2, hemi: 1.0, fog: .03, swing: .06 * (1 - dead), wellGlow: 6 * (1 - dead), moon: [-.6, .35, -1] }); mistDrift(t);
  const k = ease(clamp(lt / 3.6));
  cam3(L3([8.4, 2.4, 10.6], [9.6, 3.3, 12.2], k), [2.8, 1.2, -1.8], 40);
  draw3D(ctx); grade(ctx, 1.2); fadeIO(ctx, lt, ST(12) - ST(11), 0, .5);
});
// 12a — morning mist: Aarav walks to the well
shotAt(ST(12), SPLIT12, 'cut', (ctx, lt, t) => {
  setMood('morn', t, { swing: 0 }); mistDrift(t);
  const k = ease(clamp(lt / 2.3)), h = hh3(t, .02);
  const w = walk3(lt, .1, 2.1, [5.5, 0, .4], [6.3, 0, -3.0], 600);
  cam3(L3([3.4, 1.5, 2.6], [4.0, 1.45, .9], k), [lerp(5.4, 6.2, k) + h[0], 1.0 + h[1], lerp(-1.0, -3.6, k)], 40);
  draw3D(ctx);
  stick3D(ctx, AARAV, w.p, AH, Object.assign({}, w.g, { face: { eyes: 'normal', mouth: 'flat', look: [.5, 0] } }), MORN_LIT);
  grade(ctx, .7, 'rgba(30,34,40,'); fadeIO(ctx, lt, 2.3, .5);
});
// 12b — small footprints in the wet mud ("निशान"); Aarav at the edge of frame, looking down
shotAt(SPLIT12, ST(13), 'cut', (ctx, lt, t) => {
  setMood('morn', t, { swing: 0 }); mistDrift(t);
  const k = ease(clamp(lt / 3.5)), h = hh3(t, .012);
  cam3(L3([4.2, 1.05, -1.4], [4.65, .85, -2.25], k), [5.35 + h[0], 0 + h[1], -3.55], 40);
  draw3D(ctx);
  stick3D(ctx, AARAV, [6.35, 0, -2.75], AH, { flip: -1, face: Object.assign({}, SAD, { look: [.4, .9] }) }, MORN_LIT);
  grade(ctx, .8, 'rgba(30,34,40,');
});
// 13 — the trail: the camera follows the prints from the well round the corner to the front door... none go back
shotAt(ST(13), SENT[13][1] + .4, 'cut', (ctx, lt, t) => {
  setMood('morn', t, { swing: 0, mist: .65 }); mistDrift(t);
  const u = clamp(lt / 3.3), e = ease(u), p0 = TRAIL.getPointAt(Math.min(.92, e * .92 + .02)), p1 = TRAIL.getPointAt(Math.min(1, e * .92 + .14));
  const tg = TRAIL.getTangentAt(Math.min(1, e * .92 + .02)), follow = [p0.x - tg.x * 1.1 + tg.z * .5, .85, p0.z - tg.z * 1.1 - tg.x * .5];
  const blend = ease(clamp((lt - 2.6) / 1.6)), h = hh3(t, .015);
  const pos = L3(follow, [1.75, 1.15, 7.0 - .5 * clamp((lt - 4) / 2.5)], blend), look = L3([p1.x, .1, p1.z], [0, 1.15, DOOR_Z], blend);
  cam3(pos, add3(look, h), 40);
  draw3D(ctx);
  const w = walk3(lt, 3.2, 4.6, [2.4, 0, 5.4], [.62, 0, 4.3], 600);
  if (lt > 3.0) stick3D(ctx, AARAV, w.p, AH, Object.assign({}, w.g, { flip: -1, face: w.moving ? { eyes: 'normal', mouth: 'flat', look: [.6, -.1] } : Object.assign({}, SAD, { look: [.6, -.2] }) }), MORN_LIT);
  grade(ctx, .8 + .4 * clamp((lt - 4.5) / 1.5), 'rgba(20,22,28,');
});
// 14 — end card (dark, one line)
shotAt(SENT[13][1] + .4, EN(13), 'cut', (ctx, lt, t) => endCardDark(ctx, t, lt, 'कुछ आवाज़ों का जवाब नहीं दिया जाता।'));
