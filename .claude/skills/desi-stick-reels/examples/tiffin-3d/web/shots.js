// ---------- shots: "दरवाज़े पर टिफ़िन" — a 3D Pune building under 2D stick people ----------
// Every shot: setMood → cam3 → draw3D → people (who) → props → (drawFG3D) → grade.

// ---- helpers ----
const LEAD = .12;
const ST = i => (i === 0 ? 0 : SENT[i][0] - LEAD);
const EN = i => (i === SENT.length - 1 ? SENT[i][1] + 2.4 : ST(i + 1));
const SHOTS = [];
const shotAt = (start, end, tr, draw) => SHOTS.push({ start, end, tr, draw });
const SAD = { eyes: 'normal', mouth: 'frown', look: [0, .6], browAng: .32 };
const L3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const add3 = (a, d) => [a[0] + d[0], a[1] + d[1], a[2] + (d[2] || 0)];
const hh3 = (t, a = .02) => { const h = shake(t * .35, a, 1, 2); return [h[0], h[1], 0]; };
const bump = (t, a, b, f = .25) => clamp((t - a) / f) * (1 - clamp((t - b) / f));
const KE = (lt, a, b) => ease(clamp((lt - a) / (b - a)));
function grade(ctx, k = 1, col = 'rgba(60,30,12,') {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createRadialGradient(540, 900, 420, 540, 960, 1180); g.addColorStop(0, col + '0)'); g.addColorStop(1, col + (.4 * k) + ')');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
function fadeIO(ctx, lt, dur, fin = .35, fout = 0, col = '0,0,0') {
  const a = Math.max(fin ? 1 - clamp(lt / fin) : 0, fout ? clamp((lt - (dur - fout)) / fout) : 0);
  if (a > 0) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(${col},${a})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
}
const NH = 1.5, KH = 1.45;   // Neha's and Sharma Aunty's heights (m)
let _T = 0;                   // the current time, so every person blinks and breathes
const who = (ctx, preset, p, hM, o, lit) => stick3D(ctx, preset, p, hM, Object.assign({ t: _T }, o), lit);
function handXY(o, k) {       // screen position of a drawn person's hand
  const p = o._hands[k][2], L = o.lean || 0, py = p[1] + (o.bob || 0);
  const rx = p[0] * Math.cos(L) - py * Math.sin(L), ry = p[0] * Math.sin(L) + py * Math.cos(L);
  return [o.x + rx * o.s * (o.flip || 1), o.y + ry * o.s * (o.squash || 1)];
}
const flipFor = (a, b) => (scr(b)[0] < scr(a)[0] ? -1 : 1);
function walk3(lt, t0, t1, a, b, s = 560, hM = NH, o = {}) {
  const d = Math.hypot(b[0] - a[0], b[2] - a[2]), K = s / hM, w = walkTo(lt, t0, t1, 0, d * K, s, o), u = w.x / (d * K);
  return { p: L3(a, b, u), g: { legs: w.legs, arms: w.arms, bob: w.bob, lean: w.lean, headTilt: w.headTilt }, moving: w.moving, u };
}
function stairs3(lt, t0, t1, u0, u1, s = 560, hM = KH) {   // walking on the outside stairs (u: 0 bottom .. 1 top)
  const a = stairPt(u0), b = stairPt(u1), d = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.15, K = s / hM;
  const w = walkTo(lt, t0, t1, 0, d * K, s, {}), u = lerp(u0, u1, w.x / (d * K));
  return { p: stairPt(u), g: { legs: w.legs, arms: w.arms, bob: w.bob, lean: w.lean, headTilt: w.headTilt }, moving: w.moving };
}
// arm poses (local units; feet at 0,0, head at -.77)
const A_REST = { L: { ik: [-.19, -.28], bend: 1 }, R: { ik: [.19, -.28], bend: -1 } };
const ikA = (x, y, bend) => ({ ik: [x, y], bend });
const TP = [2.72, Y1, .5];                  // where the tiffin sits on Neha's doormat
const NEHA_DOOR = [2.28, Y1, .14];          // Neha standing in her doorway
const ROOMLIT = { wash: 'rgba(255,236,200,.06)' }, NIGHTROOM = { wash: 'rgba(40,50,110,.22)', warm: NRP(1.8, 2.3, -.5), warmR: 600, warmCol: 'rgba(255,190,120,.25)' };

// ---- 2D props drawn in screen space ----
function suitcase(ctx, o, k, tilt = .25) {   // a trolley bag pulled by the hand
  const h = handXY(o, k), S = o.s, f = o.flip || 1;
  const bx = h[0] - f * S * .2, by = o.y - S * .02;
  ctx.save(); ctx.translate(bx, by); ctx.rotate(-f * tilt);
  rrect(ctx, -S * .1, -S * .3, S * .2, S * .3, S * .03); fillStroke(ctx, '#3a6ab0', S * .012);
  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-S * .07, -S * .27, S * .02, S * .24);
  ctx.restore();
  const top = [bx - Math.sin(-f * tilt) * S * .3, by - Math.cos(f * tilt) * S * .3];
  line(ctx, top[0], top[1], h[0], h[1], S * .014, '#2a2a30');
  circle(ctx, bx - S * .06, by, S * .022); fillStroke(ctx, '#222', S * .008); circle(ctx, bx + S * .06, by, S * .022); fillStroke(ctx, '#222', S * .008);
}
function bowl2D(ctx, x, y, S, food = 'maggi') {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.ellipse(0, 0, S * .075, S * .022, 0, 0, TAU); ctx.fillStyle = food === 'maggi' ? '#f0c040' : '#c78a3a'; ctx.fill();
  if (food === 'maggi') { ctx.strokeStyle = '#d89a20'; ctx.lineWidth = S * .005; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-S * .04 + i * S * .02, 0, S * .012, 0, Math.PI); ctx.stroke(); } }
  ctx.beginPath(); ctx.moveTo(-S * .08, 0); ctx.quadraticCurveTo(-S * .07, S * .07, 0, S * .075); ctx.quadraticCurveTo(S * .07, S * .07, S * .08, 0); ctx.ellipse(0, 0, S * .08, S * .024, 0, 0, Math.PI, true);
  fillStroke(ctx, '#e8eef2', S * .01); ctx.restore();
}
function chit2D(ctx, x, y, S, rot, a = 1) {    // the folded note: "खाना खा लेना"
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath(); ctx.rect(-S * .17, -S * .1, S * .34, S * .2); fillStroke(ctx, '#fffaf0', S * .008);
  ctx.strokeStyle = 'rgba(120,150,200,.35)'; ctx.lineWidth = S * .003; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-S * .15, -S * .1 + i * S * .05); ctx.lineTo(S * .15, -S * .1 + i * S * .05); ctx.stroke(); }
  ctx.fillStyle = '#2a3a8a'; ctx.font = `700 ${S * .055}px Poppins`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('खाना खा लेना', 0, -S * .012);
  ctx.save(); ctx.translate(S * .1, S * .06); ctx.scale(S * .0011, S * .0011); ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(-14, -6, -6, -16, 0, -8); ctx.bezierCurveTo(6, -16, 14, -6, 0, 6); ctx.fillStyle = '#d8303a'; ctx.fill(); ctx.restore();
  ctx.restore();
}
function cup2D(ctx, x, y, S) {   // a small glass of chai (cutting)
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.moveTo(-S * .03, -S * .05); ctx.lineTo(S * .03, -S * .05); ctx.lineTo(S * .024, S * .03); ctx.lineTo(-S * .024, S * .03); ctx.closePath(); fillStroke(ctx, 'rgba(230,240,245,.9)', S * .008);
  ctx.beginPath(); ctx.moveTo(-S * .027, -S * .025); ctx.lineTo(S * .027, -S * .025); ctx.lineTo(S * .024, S * .028); ctx.lineTo(-S * .024, S * .028); ctx.closePath(); ctx.fillStyle = '#a8642e'; ctx.fill();
  ctx.restore();
}
function roti2D(ctx, x, y, S) { ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.ellipse(0, 0, S * .07, S * .028, 0, 0, TAU); fillStroke(ctx, '#e0b070', S * .008); ctx.fillStyle = 'rgba(140,80,30,.5)'; for (const [a, b] of [[-.03, 0], [.02, -.006], [.035, .008]]) { circle(ctx, a * S, b * S, S * .007); ctx.fill(); } ctx.restore(); }
function smoke2D(ctx, base, t, k, S) {   // grey smoke curling up from the burnt pan
  if (k <= 0) return; const R = rng(5);
  ctx.save(); for (let i = 0; i < 9; i++) {
    const ph = (t * .45 + i / 9) % 1, x = base[0] + Math.sin(t * 1.3 + i * 2) * S * .05 * (1 + ph * 2) + (R() - .5) * S * .04, y = base[1] - ph * S * .9, r = S * (.04 + ph * .12);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(90,90,96,${.55 * k * Math.sin(ph * Math.PI)})`); g.addColorStop(1, 'rgba(90,90,96,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  } ctx.restore();
}
function wallClock(ctx, c, r, hh = 5, mm = 0) {
  ctx.save(); circle(ctx, c[0], c[1], r); fillStroke(ctx, '#fbf6ec', r * .1); ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(ctx, c[0] + Math.cos(a) * r * .78, c[1] + Math.sin(a) * r * .78, c[0] + Math.cos(a) * r * .88, c[1] + Math.sin(a) * r * .88, r * .05); }
  const ah = (hh % 12 + mm / 60) / 12 * TAU - Math.PI / 2, am = mm / 60 * TAU - Math.PI / 2;
  line(ctx, c[0], c[1], c[0] + Math.cos(ah) * r * .45, c[1] + Math.sin(ah) * r * .45, r * .09); line(ctx, c[0], c[1], c[0] + Math.cos(am) * r * .7, c[1] + Math.sin(am) * r * .7, r * .06);
  ctx.restore();
}
function calendar2D(ctx, c, S, num, flip = 0) {   // a tear-off calendar on the wall
  ctx.save(); ctx.translate(c[0], c[1]);
  ctx.beginPath(); ctx.rect(-S * .5, -S * .62, S, S * 1.25); fillStroke(ctx, '#ffffff', S * .04);
  ctx.fillStyle = '#d8303a'; ctx.fillRect(-S * .48, -S * .6, S * .96, S * .3);
  ctx.fillStyle = '#222'; ctx.font = `700 ${S * .62}px Poppins`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(num), 0, S * .22);
  if (flip > 0 && flip < 1) { ctx.save(); ctx.globalAlpha = 1 - flip; ctx.translate(0, -S * .62); ctx.scale(1, 1 - flip); ctx.fillStyle = '#fff'; ctx.fillRect(-S * .5, 0, S, S * 1.25); ctx.fillStyle = '#222'; ctx.fillText(String(num - 1), 0, S * .84); ctx.restore(); }
  ctx.restore();
}
function thought(ctx, x, y, r, a, t) {    // a thought bubble: Aunty's daughter far away, in a city, waving
  if (a <= 0) return; const e = backSoft(clamp(a));
  ctx.save(); ctx.globalAlpha = clamp(a * 1.5);
  for (const [dx, dy, rr] of [[-r * .9, r * 1.25, r * .09], [-r * .62, r * .98, r * .14]]) { circle(ctx, x + dx, y + dy, rr * e); fillStroke(ctx, '#ffffff', 5); }
  ctx.translate(x, y); ctx.scale(e, e);
  const blob = () => { ctx.beginPath(); for (let i = 0; i <= 40; i++) { const an = i / 40 * TAU, rr = r * (1 + .06 * Math.sin(an * 7)); ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr * .78); } ctx.closePath(); };
  blob(); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.save(); blob(); ctx.clip();
  const g = ctx.createLinearGradient(0, -r, 0, r); g.addColorStop(0, '#9cc8ee'); g.addColorStop(1, '#f4e2c4'); ctx.fillStyle = g; ctx.fillRect(-r, -r, 2 * r, 2 * r);
  const R = rng(3); for (let i = 0; i < 7; i++) { const bw = r * (.18 + R() * .15), bh = r * (.4 + R() * .6), bx = -r + i * r * .3; ctx.fillStyle = `rgb(${150 + R() * 40},${140 + R() * 30},${150 + R() * 40})`; ctx.fillRect(bx, r * .55 - bh, bw, bh); }
  ctx.fillStyle = '#b8a890'; ctx.fillRect(-r, r * .5, 2 * r, r);
  drawStick(ctx, C2(AUNTY_DAUGHTER, { x: 0, y: r * .72, s: r * 1.2, t, shadow: false, arms: { L: [.25, -.12], R: { ik: [.3, -.95 + Math.sin(t * 9) * .05], bend: -1 } }, hands: { R: 'wave' }, face: { eyes: 'happy', mouth: 'bigSmile' } }));
  ctx.restore(); blob(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  ctx.restore();
}
function tiffinArm(ctx, hand) {   // S0: a bangled arm and a saree edge reaching down from the top of frame
  const sh = [hand[0] + 300, -160], el = [lerp(sh[0], hand[0], .55) + 60, lerp(sh[1], hand[1], .5)];
  ctx.save();
  ctx.beginPath(); ctx.moveTo(sh[0] - 160, -40); ctx.quadraticCurveTo(sh[0] - 40, 120, sh[0] + 200, 160); ctx.lineTo(sh[0] + 400, -40); ctx.closePath(); fillStroke(ctx, '#a8324a', 6);
  ctx.beginPath(); ctx.moveTo(sh[0] - 160, -40); ctx.quadraticCurveTo(sh[0] - 40, 120, sh[0] + 200, 160); ctx.lineWidth = 22; ctx.strokeStyle = '#e2b23a'; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sh[0], sh[1]); ctx.lineTo(el[0], el[1]); ctx.lineTo(hand[0], hand[1]); ctx.lineWidth = 34; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  const fa = Math.atan2(hand[1] - el[1], hand[0] - el[0]);
  for (let i = 0; i < 3; i++) { const q = [lerp(el[0], hand[0], .7 - i * .06), lerp(el[1], hand[1], .7 - i * .06)]; ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(fa); ctx.beginPath(); ctx.ellipse(0, 0, 9, 30, 0, 0, TAU); ctx.lineWidth = 11; ctx.strokeStyle = i === 1 ? '#c8303a' : '#d4a020'; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore(); }
  ctx.save(); ctx.translate(hand[0], hand[1]); ctx.scale(1000, 1000); drawHand(ctx, [0, 0], 0, 'hold', 1, INK, .017); ctx.restore();
  ctx.restore();
}

// ======================= S0 — every morning, a tiffin at the door =======================
shotAt(0, ST(1), 'cut', (ctx, lt, t) => {
  _T = t;
  const drop = ease(clamp((lt - .9) / 2.2)), ty = Y1 + .6 * (1 - drop), steamK = clamp((lt - 3.4) / 1);
  setMood('morning', t, { tiffin: [TP[0], ty, TP[2]], steamAt: steamK > 0 ? [TP[0], Y1 + .24, TP[2]] : null, steam: steamK * .8 });
  const k = KE(lt, 3.9, 6.4), h = hh3(t, .012);
  cam3(L3([3.55, Y1 + .7, 1.45], [4.6, Y1 + 1.6, 1.45], k), add3(L3([2.72, Y1 + .2, .45], [2.5, Y1 + .75, .2], k), h), lerp(44, 50, k));
  draw3D(ctx);
  const hp = scr([TP[0], ty + .31, TP[2]]), away = KE(lt, 3.25, 3.9);
  if (lt < 3.95) tiffinArm(ctx, [hp[0] + away * 260, hp[1] - away * 900]);
  grade(ctx, .7); fadeIO(ctx, lt, ST(1), .6);
});

// ======================= S1 — Neha arrives in Pune; a small rented room =======================
const S1B = 9.8;
shotAt(ST(1), S1B, 'cut', (ctx, lt, t) => {
  _T = t; setMood('day', t);
  const k = KE(lt, 0, 3.3), h = hh3(t, .02);
  const a = [3.0, 0, 4.7], b = [7.4, 0, 2.4], w = walk3(lt, .0, 2.9, a, b, 560);
  cam3([lerp(2.2, 3.4, k), 1.35, 7.1], add3([lerp(w.p[0], 5.6, .35), lerp(1.1, 1.9, k), lerp(w.p[2], 1, .5)], h), 54);
  draw3D(ctx);
  const lookUp = KE(lt, 2.7, 3.2), f = flipFor(a, b);
  const o = who(ctx, NEHA, w.p, NH, Object.assign({}, w.g, { flip: f, arms: Object.assign({}, w.g.arms, { L: [.5, -.1] }), hands: { L: 'hold' },
    face: { eyes: 'normal', mouth: lookUp > .5 ? 'soft' : 'smile', look: [.5, -.6 * lookUp], browUp: .5 * lookUp } }), LIT.day);
  suitcase(ctx, o, 'L');
  grade(ctx, .5); fadeIO(ctx, lt, S1B - ST(1), .3);
});
shotAt(S1B, ST(2), 'cut', (ctx, lt, t) => {
  _T = t; const op = KE(lt, 0, .7);
  setMood('day', t, { sunAt: 200, nDoor: lerp(.15, 1.45, op), nlight: 2.5 });
  const h = hh3(t, .012), k = KE(lt, 0, 2.1);
  cam3(NRP(-1.15, 1.5, lerp(1.95, 1.75, k)), add3(NRP(.4, 1.15, -1.9), h), 52);
  draw3D(ctx);
  const w = walk3(lt, .35, 1.3, NRP(.54, 0, -2.7), NRP(.42, 0, -1.6), 560);
  const lk = t > CUE.kamra ? Math.sin((t - CUE.kamra) * 2.4) : 0;
  const pose = poseAt(t, [[CUE.kamra - .3, { arms: { L: ikA(-.22, -.27, 1), R: ikA(.19, -.28, -1) }, hands: { L: 'hold', R: 'relaxed' } }],
                          [CUE.kamra + .2, { arms: { L: ikA(-.22, -.27, 1), R: ikA(.3, -.5, -1) }, hands: { L: 'hold', R: 'open' } }]]);
  const o = who(ctx, NEHA, w.p, NH, Object.assign({}, w.g, w.moving ? { arms: Object.assign({}, w.g.arms, { L: [.5, -.1] }), hands: { L: 'hold' } } : pose,
    { flip: 1, headTilt: w.moving ? 0 : lk * .06, face: { eyes: 'normal', mouth: t > CUE.kamra ? 'soft' : 'flat', look: [lk * .8, -.15], browUp: t > CUE.kamra ? .4 : 0 } }), ROOMLIT);
  suitcase(ctx, o, 'L', .15);
  grade(ctx, .5);
});

// ======================= S2 — can't cook: burnt Maggi, then sleeping hungry =======================
const S2B = 14.4;
shotAt(ST(2), S2B, 'cut', (ctx, lt, t) => {
  _T = t; setMood('night', t, { sunAt: 200, nlight: 4, hot: 1, fairy: true });
  const h = hh3(t, .015);
  cam3(NRP(.6, 1.5, 1.4), add3(NRP(-1.1, .95, -1.1), h), 52);
  draw3D(ctx);
  const handle = NRP(-1.15, .92, -1.1);
  const wave = Math.sin(lt * 9), cough = Math.sin(lt * 5) > .3;
  const o = who(ctx, NEHA, NRP(-.88, 0, -1.0), NH, { flip: -1, ik: { near: { p: handle, hand: 'fist' } },
    arms: { L: ikA(-.28 + wave * .06, -.78 + wave * .04, 1) }, hands: { L: 'open' }, lean: -.03 + (cough ? .02 : 0), bob: cough ? .006 : 0,
    face: { eyes: cough ? 'squint' : 'normal', mouth: cough ? 'o' : 'wobble', look: [.6, .2], browAng: .3 } }, NIGHTROOM);
  const pan = scr(NRP(-1.45, .93, -1.1)); smoke2D(ctx, pan, t, clamp(lt / .5), o.s * 1.3);
  grade(ctx, 1, 'rgba(10,14,40,');
});
shotAt(S2B, ST(3), 'cut', (ctx, lt, t) => {
  _T = t; const dim = clamp((t - CUE.bhukhe - .2) / .9);
  setMood('night', t, { sunAt: 200, nlight: lerp(3.5, .5, dim), fairy: true });
  const h = hh3(t, .012), k = KE(lt, 0, 2.6);
  cam3(NRP(lerp(-.45, -.55, k), 1.2, lerp(1.0, .8, k)), add3(NRP(-1.05, .82, -1.25), h), 48);
  draw3D(ctx);
  const push = KE(t, CUE.bhukhe, CUE.bhukhe + .5), eat = t < CUE.bhukhe ? Math.max(0, Math.sin((lt - .15) * 4.4)) : 0;
  const bowlP = L3(NRP(-1.22, .78, -1.35), NRP(-1.45, .78, -1.4), push), bp = scr(bowlP);
  const feet = NRP(-.82, 0, -1.25), mouth = NRP(-.93, 1.06, -1.25);
  const sit = { flip: -1, legs: PROFILE_SIT, legLen: 1.55, shadow: false, arms: { L: { ik: [-.2, -.33] }, R: { ik: [.2, -.33] } } };
  const o = who(ctx, NEHA, feet, NH, Object.assign({}, sit, {
    ik: t < CUE.bhukhe ? { near: { p: L3(add3(bowlP, [.02, .05, 0]), mouth, eat), hand: 'fist' } }
                       : { near: { p: L3(add3(bowlP, [.06, .03, 0]), NRP(-1.12, .8, -1.3), push), hand: 'open' } },
    headTilt: lerp(0, -.14, push), lean: lerp(0, -.06, push),
    face: t < CUE.bhukhe ? { eyes: 'normal', lids: .45, mouth: eat > .8 ? 'o' : 'flat', look: [-.4, .5], browAng: .18 } : Object.assign({}, SAD, { lids: .3, look: [-.3, .7] }) }),
    { wash: `rgba(30,40,100,${.2 + .25 * dim})`, warm: NRP(1.8, 2.3, -.5), warmR: 700, warmCol: 'rgba(255,180,140,.2)' });
  bowl2D(ctx, bp[0], bp[1], o.s * .9);
  grade(ctx, 1 + dim * .6, 'rgba(10,14,40,');
});

// ======================= S3 — one morning: a steel tiffin at the door =======================
const S3B = 20.4;
shotAt(ST(3), S3B, 'cut', (ctx, lt, t) => {
  _T = t; const op = KE(lt, .35, 1.1);
  setMood('morning', t, { door: op * 1.25, tiffin: TP, steamAt: [TP[0], Y1 + .24, TP[2]], steam: .7 });
  const h = hh3(t, .012), seen = clamp((t - CUE.tiffin3) / .25), push = KE(lt, 2.2, 3.4);
  cam3(L3([3.1, Y1 + 1.35, 3.9], [2.95, Y1 + 1.3, 3.3], push), add3([2.55, Y1 + .75, .25], h), 40);
  draw3D(ctx);
  if (op > .45) {
    const pose = poseAt(lt, [[.9, { arms: { L: ikA(-.3, -.95, 1), R: ikA(.3, -.95, -1) }, hands: { L: 'fist', R: 'fist' } }],
                             [1.7, { arms: A_REST, hands: { L: 'relaxed', R: 'relaxed' } }],
                             [CUE.tiffin3 - ST(3), { arms: A_REST }],
                             [CUE.tiffin3 - ST(3) + .3, { arms: { L: ikA(-.14, -.72, 1), R: ikA(.14, -.72, -1) }, hands: { L: 'open', R: 'open' } }]]);
    const yawn = lt < 1.7;
    who(ctx, NEHA, NEHA_DOOR, NH, Object.assign({}, pose, { flip: 1, bob: -seen * .02 * Math.max(0, 1 - (t - CUE.tiffin3) * 3),
      face: seen > 0 ? { eyes: 'wide', mouth: 'o', look: [.5, .7], browUp: 1 } : yawn ? { eyes: 'happy', mouth: 'o' } : { eyes: 'normal', lids: .35, mouth: 'flat', look: [.3, .2] } }), LIT.morning);
  }
  drawFG3D(ctx);
  grade(ctx, .6);
});
shotAt(S3B, ST(4), 'cut', (ctx, lt, t) => {
  _T = t; setMood('morning', t, { sunAt: 200, openTiffin: OPENT_ON_BED, steam: 1, nlight: 2 });
  const k = KE(lt, 0, 2.6), h = hh3(t, .006);
  cam3(L3(NRP(.5, 1.25, .75), NRP(.72, 1.05, .6), k), add3(NRP(1.25, .58, .42), h), 40);
  draw3D(ctx);
  grade(ctx, .5);
});

// ======================= S4 — the next day, and the next; and a note =======================
const S4B = 25.5, S4FLASH = CUE.agle2 - .1;
shotAt(ST(4), S4B, 'cut', (ctx, lt, t) => {
  _T = t; const day2 = t > S4FLASH;
  const pop = day2 ? clamp((t - S4FLASH - .15) / .3) : clamp((lt - .15) / .3);
  setMood(day2 ? 'day' : 'morning', t, { tiffin: day2 ? [TP[0] - .08, Y1, TP[2] + .03] : TP, sunAt: day2 ? 2 : 0 });
  TIFFIN.scale.setScalar(Math.max(.001, backSoft(pop)));
  const h = hh3(t, .01);
  cam3([3.6, Y1 + 1.65, 1.45], add3([2.6, Y1 + .55, .3], h), 50);
  draw3D(ctx); TIFFIN.scale.setScalar(1);
  const c = scr([1.38, Y1 + 1.45, .04]); calendar2D(ctx, c, 64, day2 ? 14 : 13, day2 ? clamp((t - S4FLASH - .1) / .4) : 0);
  grade(ctx, .5);
  const fl = bump(t, S4FLASH - .08, S4FLASH + .05, .08); if (fl > 0) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(255,250,235,${fl})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
});
shotAt(S4B, ST(5), 'cut', (ctx, lt, t) => {
  _T = t; setMood('day', t, { sunAt: 200, nlight: 2.5 });
  const k = KE(lt, 0, 2.7), h = hh3(t, .008);
  cam3(NRP(.18, 1.3, lerp(.45, .25, k)), add3(NRP(.35, 1.12, -1.3), h), 42);
  draw3D(ctx, { blur: 5 });
  const happy = clamp((t - CUE.khana4) / .4), hug = KE(t, CUE.khana4 + .8, CUE.khana4 + 1.3);
  const ny = lerp(-.43, -.4, hug);
  const o = who(ctx, NEHA, NRP(.35, 0, -1.3), NH, { flip: 1, arms: { L: ikA(-.09, ny, 1), R: ikA(.09, ny, -1) }, hands: { L: 'hold', R: 'hold' },
    headTilt: .1 * happy, face: happy > 0 ? { eyes: 'happy', mouth: hug > .5 ? 'soft' : 'bigSmile', blush: happy } : { eyes: 'normal', mouth: 'soft', look: [0, .75], browUp: .3 } }, ROOMLIT);
  const L = handXY(o, 'L'), R = handXY(o, 'R');
  chit2D(ctx, (L[0] + R[0]) / 2, (L[1] + R[1]) / 2 - o.s * .03, o.s, -.06 + .04 * Math.sin(t * 1.5), 1);
  grade(ctx, .45);
});

// ======================= S5 — up early, hiding behind the door =======================
const S5B = 30.6;
shotAt(ST(5), S5B, 'cut', (ctx, lt, t) => {
  _T = t; setMood('dawn', t, { sunAt: 200, nlight: .7 });
  const h = hh3(t, .012);
  cam3(NRP(-1.3, 1.45, 1.95), add3(NRP(.32, 1.0, -.8), h), 58);
  draw3D(ctx);
  wallClock(ctx, scr(NRP(-.5, 2.25, -2.18)), 34, 5, 2 + lt * 2);
  const w = walk3(lt, 1.05, 2.3, NRP(.45, 0, .1), NRP(-.15, 0, -1.65), 560, NH, { sneak: true });
  const pose = poseAt(lt, [[0, { arms: { L: ikA(-.3, -1.0, 1), R: ikA(.3, -1.0, -1) }, hands: { L: 'fist', R: 'fist' } }], [.8, { arms: A_REST }]]);
  who(ctx, NEHA, w.p, NH, Object.assign({}, lt < 1.05 ? pose : w.g, { flip: lt < 1.05 ? 1 : -1,
    face: lt < .8 ? { eyes: 'happy', mouth: 'o' } : { eyes: 'normal', mouth: 'pout', look: [-.7, -.1], browUp: .6 } }), { wash: 'rgba(60,80,150,.22)' });
  grade(ctx, .8, 'rgba(14,20,50,');
});
shotAt(S5B, ST(6), 'cut', (ctx, lt, t) => {
  _T = t; setMood('dawn', t, { sunAt: 200, nlight: .7, nDoor: .26 });
  const h = hh3(t, .01), k = KE(lt, 0, 2.2);
  cam3(NRP(-1.25, 1.35, lerp(-.1, -.35, k)), add3(NRP(.05, 1.15, -2.05), h), 48);
  draw3D(ctx);
  const dip = bump(t, CUE.chupkar, CUE.chupkar + .6, .2);
  who(ctx, NEHA, NRP(-.18, 0, -1.95), NH, { flip: 1, lean: .06, headTilt: .14, squash: 1 - dip * .03,
    arms: { L: ikA(-.24, -.55, 1), R: ikA(.03, -.69, -1) }, hands: { L: 'open', R: 'point' },
    face: { eyes: 'normal', mouth: 'pout', look: [1, 0], browUp: .5 + .3 * dip } }, { wash: 'rgba(60,80,150,.2)', warm: NRP(.5, 1.2, -2.6), warmR: 500, warmCol: 'rgba(255,200,150,.25)' });
  grade(ctx, .8, 'rgba(14,20,50,');
});

// ======================= S6 — it was Sharma Aunty, the landlady from downstairs =======================
const S6B = 35.3;
function auntyCarry(lt) {   // up the stairs, along the corridor, sets the tiffin down
  if (lt < 1.0) { const w = stairs3(lt, 0, 1.0, .5, 1.0); return { p: w.p, g: w.g, moving: true }; }
  return walk3(lt, 1.0, 2.0, [5.3, Y1, .65], [2.97, Y1, .26], 560, KH);
}
shotAt(ST(6), S6B, 'cut', (ctx, lt, t) => {
  _T = t; const stand = [2.78, Y1, .82];
  const w = lt < 1.0 ? (() => { const q = stairs3(lt, 0, 1.0, .5, 1.0); return { p: q.p, g: q.g }; })() : walk3(lt, 1.0, 2.0, [5.3, Y1, .9], stand, 560, KH);
  const place = KE(lt, 2.0, 2.45), up = KE(lt, 2.55, 3.0);
  setMood('morning', t, { tiffin: TP });
  const h = hh3(t, .012);
  cam3([-.2, Y1 + 1.4, 1.4], add3([lerp(w.p[0], 3.6, .3), w.p[1] + .75, .7], h), 44);
  const o = Object.assign({ hands: { R: 'hold' } }, w.g, { flip: -1,
    face: up > 0 ? { eyes: 'happy', mouth: 'smile' } : { eyes: 'normal', mouth: 'soft', look: [-.3, .2 + .5 * place], browUp: .2 } });
  if (lt >= 2.0) { delete o.legs; o.bob = 0; o.squash = 1 - .18 * place * (1 - up); o.lean = .1 * place * (1 - up); }
  const holding = up < .05;
  if (holding) {
    o.arms = Object.assign({}, o.arms || {}, { R: { ik: [.2, -.3] } });
    if (place > 0) o.ik = { R: { p: add3(TP, [0, .31 + .25 * (1 - place), 0]) } };
  } else o.arms = A_REST;
  const pose = pose3D(AUNTY, w.p, KH, o);
  if (holding) { const hw = handWorld(pose, 'R'); TIFFIN.position.set(lerp(hw[0], TP[0], place), Math.max(Y1, hw[1] - .31), lerp(hw[2], TP[2], place)); }
  draw3D(ctx);
  stickLit(ctx, pose, LIT.morning);
  grade(ctx, .55);
});
shotAt(S6B, ST(7), 'cut', (ctx, lt, t) => {
  _T = t; const op = KE(lt, .3, .9);
  setMood('morning', t, { door: op * 1.2, tiffin: TP });
  const push = KE(t, CUE.aunty6 - .2, CUE.aunty6 + .9), h = hh3(t, .012);
  cam3(L3([2.75, Y1 + 1.3, 3.9], [2.95, Y1 + 1.3, 3.2], push), add3(L3([2.65, Y1 + .95, .25], [2.95, Y1 + 1.05, .3], push), h), lerp(40, 36, push));
  draw3D(ctx);
  const caught = clamp((lt - .55) / .2), jump = bump(lt, .55, .8, .1);
  if (op > .5) who(ctx, NEHA, NEHA_DOOR, NH, { flip: 1, arms: A_REST, face: lt < 1.4 ? { eyes: 'wide', mouth: 'o', look: [.8, .1], browUp: 1 } : { eyes: 'normal', mouth: 'soft', look: [.8, .1], browUp: .6 } }, LIT.morning);
  who(ctx, AUNTY, [3.0, Y1, .32], KH, { flip: -1, bob: -jump * .03,
    arms: caught > 0 ? { L: ikA(-.1, -.5, 1), R: ikA(.1, -.48, -1) } : A_REST, hands: caught > 0 ? { L: 'fist', R: 'open' } : {},
    face: caught > 0 ? { eyes: 'wide', mouth: t > CUE.aunty6 ? 'shy' : 'o', look: [-.8, 0], browUp: 1, blush: clamp((t - CUE.aunty6) / .5) * .6 } : { eyes: 'happy', mouth: 'smile' } }, LIT.morning);
  drawFG3D(ctx);
  grade(ctx, .55);
});

// ======================= S7 — Aunty, shy: "my daughter lives away too…"; Neha moved =======================
const S7B = 41.3;
shotAt(ST(7), S7B, 'cut', (ctx, lt, t) => {
  _T = t; setMood('morning', t, { tiffin: TP, door: 1.2 });
  const k = KE(lt, 0, 3.8), h = hh3(t, .01);
  cam3(L3([3.35, Y1 + 1.3, 3.4], [3.25, Y1 + 1.28, 3.0], k), add3([3.05, Y1 + 1.05, .32], h), 38);
  draw3D(ctx);
  const talk = t > CUE.beti - .6, ta = talkArms(t, .32, 2), shy = clamp((t - CUE.jhemp + .3) / .3);
  const shyPose = { arms: { L: ikA(-.06, -.47, 1), R: ikA(.13, -.86 + .02 * Math.sin(t * 3), -1) }, hands: { L: 'relaxed', R: 'open' } };
  const pose = talk ? { arms: { L: ikA(-.06, -.47, 1), R: ta.arms.R }, hands: { L: 'relaxed', R: ta.hands.R } } : shyPose;
  const face = talk ? Object.assign({ eyes: 'normal', look: [-.4, .35], browAng: .22, browUp: .3, blush: .45 }, talkMouth(t, 'soft', 1))
                    : { eyes: 'shy', mouth: 'shy', blush: .9 * shy, look: [-.3, .5], browAng: .15 };
  const o = who(ctx, AUNTY, [3.0, Y1, .32], KH, Object.assign({ flip: -1, headTilt: talk ? .04 * Math.sin(t * 1.7) : -.12 * shy }, pose, { face }), LIT.morning);
  const hd = [o.x, o.y - o.s * .77];
  const tr = o.s * .2; thought(ctx, hd[0] + o.s * .22, Math.max(tr * .9 + 40, hd[1] - o.s * .4), tr, clamp((t - CUE.beti) / .35) * (1 - clamp((t - S7B + .25) / .25)), t);
  drawFG3D(ctx);
  grade(ctx, .5);
});
shotAt(S7B, ST(8), 'cut', (ctx, lt, t) => {
  _T = t; setMood('morning', t, { tiffin: TP, door: 1.2 });
  const k = KE(lt, 0, 3.3), h = hh3(t, .008);
  cam3(L3([2.55, Y1 + 1.32, 3.0], [2.5, Y1 + 1.3, 2.7], k), add3([2.3, Y1 + 1.12, .14], h), 36);
  draw3D(ctx);
  const tear = clamp((lt - .3) / 1.0), heart = KE(lt, .9, 1.4), nod = Math.sin(lt * 3) * bump(lt, 2.0, 3.2, .3);
  who(ctx, NEHA, NEHA_DOOR, NH, { flip: 1, headTilt: .08 + nod * .05,
    arms: { L: ikA(-.17, -.29, 1), R: heart > 0 ? ikA(lerp(.17, -.03, heart), lerp(-.3, -.47, heart), -1) : ikA(.17, -.29, -1) }, hands: { R: heart > .5 ? 'open' : 'relaxed' },
    face: { eyes: 'normal', tear: tear * .95, mouth: lt < 1.6 ? 'wobble' : 'soft', look: [.7, -.05], browAng: .26, browUp: .35 } }, LIT.morning);
  drawFG3D(ctx);
  grade(ctx, .5);
});

// ======================= S8 — from that day, downstairs: they eat together =======================
const S8B = 46.9;
shotAt(ST(8), S8B, 'cut', (ctx, lt, t) => {
  _T = t; setMood('day', t);
  const h = hh3(t, .015), k = KE(lt, 0, 2.2);
  let p, g;
  if (lt < 1.45) { const w = stairs3(lt, 0, 1.45, 1, 0, 560, NH); p = w.p; g = w.g; }
  else { const w = walk3(lt, 1.45, 2.4, stairPt(0), [5.4, 0, 1.9], 560, NH); p = w.p; g = w.g; }
  cam3([lerp(6.8, 5.6, k), 1.8, 7.2], add3([lerp(p[0], 6.6, .3), p[1] + .9, .8], h), 50);
  draw3D(ctx);
  const f = flipFor([8, 0, .85], [5, 0, .85]);
  const hop = Math.abs(Math.sin(lt * 7)) * .015;
  who(ctx, NEHA, p, NH, Object.assign({}, g, { flip: f, bob: (g.bob || 0) - hop, face: { eyes: 'happy', mouth: 'bigSmile' } }), LIT.day);
  drawFG3D(ctx);
  grade(ctx, .45);
});
shotAt(S8B, ST(9), 'cut', (ctx, lt, t) => {
  _T = t; setMood('day', t, { sunAt: 400 });
  const k = KE(lt, 0, 2.3), h = hh3(t, .01);
  cam3(ARP(lerp(.25, .45, k), 1.3, lerp(2.15, 1.85, k)), add3(ARP(.42, 1.12, -1.0), h), 46);
  draw3D(ctx);
  const nP = ARP(.05, .04, -1.25), aP = ARP(.75, .04, -1.25), nPlate = ARP(.05, .79, -.52), aPlate = ARP(.75, .79, -.52);
  const bite = Math.max(0, Math.sin(lt * 3.6)), serve = bump(t, CUE.saath, CUE.saath + .7, .25), laugh = t > CUE.saath + 1.0;
  who(ctx, NEHA, nP, NH, { flip: 1, legs: SIT.legs, shadow: false, bob: laugh ? -Math.abs(Math.sin(t * 9)) * .006 : 0,
    ik: { R: { p: L3(add3(nPlate, [.06, .02, 0]), ARP(.07, 1.08, -1.2), bite) }, L: { p: add3(nPlate, [-.1, 0, 0]) } }, hands: { L: 'relaxed', R: 'fist' },
    face: laugh ? { eyes: 'happy', mouth: 'laugh' } : { eyes: 'normal', mouth: bite > .7 ? 'o' : 'smile', look: [.6, -.1] } }, ROOMLIT);
  const aO = who(ctx, AUNTY, aP, KH, { flip: -1, legs: SIT.legs, shadow: false, bob: laugh ? -Math.abs(Math.sin(t * 8)) * .006 : 0,
    ik: { L: { p: L3(add3(aPlate, [-.12, .02, 0]), add3(nPlate, [.06, .06, 0]), serve), bend: 1 } }, arms: { R: ikA(.12, -.3, -1) }, hands: { L: 'hold', R: 'relaxed' },
    face: laugh ? { eyes: 'happy', mouth: 'laugh' } : Object.assign({ eyes: 'normal', look: [-.6, .1] }, talkMouth(t, 'smile', 4)) }, ROOMLIT);
  if (serve > .05) { const hp = handXY(aO, 'L'); roti2D(ctx, hp[0], hp[1] + aO.s * .02, aO.s); }
  drawFG3D(ctx);
  grade(ctx, .45);
});

// ======================= S9 — every Sunday Neha makes Aunty's chai, strong =======================
const S9B = 52.6;
shotAt(ST(9), S9B, 'cut', (ctx, lt, t) => {
  _T = t; const pan = ARP(-1.77, 1.04, -2.62);
  setMood('day', t, { sunAt: 400, flame: 1, steamAt: add3(pan, [0, .02, 0]), steam: .9 });
  const k = KE(lt, 0, 3.3), h = hh3(t, .01);
  cam3(ARP(lerp(.7, .55, k), 1.5, lerp(-.5, -.7, k)), add3(ARP(-1.6, 1.0, -2.4), h), 46);
  draw3D(ctx);
  const stir = [pan[0] + Math.cos(t * 5) * .035, pan[1] + .1, pan[2] + Math.sin(t * 5) * .035];
  const add = bump(t, CUE.chai - .1, CUE.chai + .7, .25);
  who(ctx, NEHA, ARP(-1.55, 0, -2.08), NH, { flip: -1, ik: { R: { p: stir, bend: -1 }, L: { p: L3(ARP(-1.1, .95, -2.3), add3(pan, [.06, .3, 0]), add), bend: 1 } },
    hands: { R: 'fist', L: add > .5 ? 'fist' : 'relaxed' },
    face: { eyes: add > .3 ? 'normal' : 'soft', mouth: add > .3 ? 'smirk' : 'soft', look: [-.6, .5] } }, ROOMLIT);
  grade(ctx, .45);
});
shotAt(S9B, ST(10), 'cut', (ctx, lt, t) => {
  _T = t; setMood('day', t, { sunAt: 400 });
  const k = KE(lt, 0, 2.6), h = hh3(t, .008);
  cam3(ARP(lerp(.55, .5, k), 1.32, lerp(2.0, 1.75, k)), add3(ARP(.38, 1.12, -1.15), h), 46);
  draw3D(ctx);
  const sip = t < CUE.kadak, thumb = KE(t, CUE.kadak, CUE.kadak + .35), laugh = t > CUE.kadak + .9;
  const aO = who(ctx, AUNTY, ARP(.75, .04, -1.25), KH, { flip: -1, legs: SIT.legs, shadow: false, bob: laugh ? -Math.abs(Math.sin(t * 8)) * .006 : 0,
    arms: { R: sip ? ikA(.05, -.66, -1) : ikA(.16, -.42, -1), L: thumb > 0 ? ikA(lerp(-.14, -.28, thumb), lerp(-.45, -.78, thumb), 1) : ikA(-.15, -.4, 1) },
    hands: { R: 'hold', L: thumb > .4 ? 'thumb' : 'relaxed' },
    face: sip ? { eyes: 'soft', mouth: 'flat' } : laugh ? { eyes: 'happy', mouth: 'laugh' } : { eyes: 'happy', mouth: 'bigSmile', browUp: .4 } }, ROOMLIT);
  const cp = handXY(aO, 'R'); cup2D(ctx, cp[0], cp[1] - aO.s * .02, aO.s);
  who(ctx, NEHA, ARP(.12, 0, -1.08), NH, { flip: 1, bob: laugh ? -Math.abs(Math.sin(t * 9)) * .006 : 0,
    arms: laugh ? { L: ikA(-.1, -.5, 1), R: ikA(.1, -.5, -1) } : { L: ikA(-.05, -.5, 1), R: ikA(.05, -.5, -1) }, hands: { L: 'fist', R: 'fist' },
    face: laugh ? { eyes: 'happy', mouth: 'laugh' } : t > CUE.kadak ? { eyes: 'happy', mouth: 'bigSmile' } : { eyes: 'normal', mouth: 'shy', look: [.7, .2], browUp: .6 } }, ROOMLIT);
  drawFG3D(ctx);
  grade(ctx, .45);
});

// ======================= S10 — evening: a strange city became home =======================
const END0 = SENT[10][1] + .2;
shotAt(ST(10), END0, 'cut', (ctx, lt, t) => {
  _T = t; setMood('evening', t, { tube: 1 });
  const k = KE(lt, .2, END0 - ST(10)), h = hh3(t, .01);
  cam3(L3([-1.2, 1.35, 3.5], [1.2, 4.2, 13.5], k), add3(L3([-1.55, 1.15, .6], [.6, 3.0, 0], k), h), lerp(44, 50, k));
  draw3D(ctx);
  const lit = { wash: 'rgba(255,150,80,.12)', warm: [-1.6, 1.8, .6], warmR: 900, warmCol: 'rgba(255,170,90,.3)' };
  who(ctx, AUNTY, [-1.95, .14, .75], KH, { flip: 1, arms: { L: ikA(-.17, -.29, 1), R: ikA(.12, -.4, -1) }, face: Object.assign({ eyes: 'happy' }, lt < 2 ? talkMouth(t, 'smile', 2) : { mouth: 'smile' }) }, lit);
  who(ctx, NEHA, [-1.2, .14, .78], NH, { flip: -1, arms: { L: ikA(-.17, -.29, 1), R: ikA(.38, -.5, -1) }, hands: { R: 'open' }, headTilt: -.1,
    face: { eyes: lt > 2 ? 'happy' : 'normal', mouth: lt > 1 ? 'laugh' : 'smile', look: [.5, 0] } }, lit);
  grade(ctx, .6, 'rgba(60,24,10,'); fadeIO(ctx, lt, END0 - ST(10), 0, .45, '255,255,255');
});
shotAt(END0, EN(10), 'cut', (ctx, lt, t) => endCard(ctx, t, lt, { title: 'कभी-कभी एक टिफ़िन, एक अनजान शहर को घर बना देता है।', moral: true }));
