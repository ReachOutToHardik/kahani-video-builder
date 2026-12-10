// ---------- shots: "रूम नंबर 13" — a 3D hostel at night under 2D stick people ----------
// Every shot: setMood → cam3 → draw3D → people (who) → props → grade.

// ---- helpers ----
const LEAD = .12;
const ST = i => (i === 0 ? 0 : SENT[i][0] - LEAD);
const EN = i => (i === SENT.length - 1 ? SENT[i][1] + 2.4 : ST(i + 1));
const SHOTS = [];
const shotAt = (start, end, tr, draw) => SHOTS.push({ start, end, tr, draw });
const SAD = { eyes: 'normal', mouth: 'frown', look: [0, .6], browAng: .32 };
const SCARED = { eyes: 'wide', mouth: 'o', browUp: 1, browAng: -.15 };
const L3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const add3 = (a, d) => [a[0] + d[0], a[1] + d[1], a[2] + (d[2] || 0)];
const hh3 = (t, a = .02) => { const h = shake(t * .35, a, 1, 2); return [h[0], h[1], 0]; };
const shake3 = (t, a) => { const h = shake(t * 2.2, a, 1, 5); return [h[0], h[1], 0]; };   // a nervous, running camera
const bump = (t, a, b, f = .25) => clamp((t - a) / f) * (1 - clamp((t - b) / f));
const KE = (lt, a, b) => ease(clamp((lt - a) / (b - a)));
function grade(ctx, k = 1, col = 'rgba(6,10,26,') {   // a heavy horror vignette
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createRadialGradient(540, 900, 360, 540, 960, 1150); g.addColorStop(0, col + '0)'); g.addColorStop(1, col + (.62 * k) + ')');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
function tint(ctx, col, a) { if (a <= 0) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = col; ctx.globalAlpha = a; ctx.fillRect(0, 0, W, H); ctx.restore(); }
function bars(ctx) {   // thin letterbox bars for the cinematic look
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 70); ctx.fillRect(0, H - 70, W, 70); ctx.restore();
}
function fadeIO(ctx, lt, dur, fin = .35, fout = 0, col = '0,0,0') {
  const a = Math.max(fin ? 1 - clamp(lt / fin) : 0, fout ? clamp((lt - (dur - fout)) / fout) : 0);
  if (a > 0) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(${col},${a})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
}
const GRAIN = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), id = g.createImageData(256, 256), R = rng(77); for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (R() - .5) * 200; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); return c; })();
function grain(ctx, a = .07) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = a; const f = Math.floor(_T * 30), ox = (f * 97) % 256, oy = (f * 61) % 256; for (let x = -ox; x < W; x += 256) for (let y = -oy; y < H; y += 256) ctx.drawImage(GRAIN, x, y); ctx.restore(); }
function finish(ctx, k = 1, col) { grade(ctx, k, col); tint(ctx, '#2a5a7a', .25); grain(ctx); bars(ctx); }
const RH = 1.5, VH = 1.48, WH = 1.5;   // Rohan, Vikas, the warden (m)
let _T = 0;
const who = (ctx, preset, p, hM, o, lit) => stick3D(ctx, preset, p, hM, Object.assign({ t: _T }, o), lit);
function handXY(o, k) {
  const p = o._hands[k][2], L = o.lean || 0, py = p[1] + (o.bob || 0);
  const rx = p[0] * Math.cos(L) - py * Math.sin(L), ry = p[0] * Math.sin(L) + py * Math.cos(L);
  return [o.x + rx * o.s * (o.flip || 1), o.y + ry * o.s * (o.squash || 1)];
}
function walk3(lt, t0, t1, a, b, s = 560, hM = RH, o = {}) {
  const d = Math.hypot(b[0] - a[0], b[2] - a[2]), K = s / hM, w = walkTo(lt, t0, t1, 0, d * K, s, o), u = w.x / (d * K);
  return { p: L3(a, b, u), g: { legs: w.legs, arms: w.arms, bob: w.bob, lean: w.lean, headTilt: w.headTilt }, moving: w.moving, u };
}
const A_REST = { L: { ik: [-.19, -.28], bend: 1 }, R: { ik: [.19, -.28], bend: -1 } };
const ikA = (x, y, bend) => ({ ik: [x, y], bend });
const PALTHI = { L: [-1.3, 2.8], R: [1.3, -2.8] };   // cross-legged, seen side-on: thighs forward, shins folded back under them
const SITP = (flip, arms) => ({ flip, legs: PALTHI, shadow: false, arms: arms || { L: ikA(-.2, -.33, 1), R: ikA(.2, -.33, -1) } });

// ---- 2D props ----
function wallClock(ctx, c, r, hh = 12, mm = 0, glow = 0) {
  ctx.save();
  if (glow) { const g = ctx.createRadialGradient(c[0], c[1], r * .5, c[0], c[1], r * 2.2); g.addColorStop(0, `rgba(160,190,255,${.25 * glow})`); g.addColorStop(1, 'rgba(160,190,255,0)'); ctx.fillStyle = g; ctx.fillRect(c[0] - r * 2.2, c[1] - r * 2.2, r * 4.4, r * 4.4); }
  circle(ctx, c[0], c[1], r); fillStroke(ctx, '#e8e4d8', r * .1); ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(ctx, c[0] + Math.cos(a) * r * .76, c[1] + Math.sin(a) * r * .76, c[0] + Math.cos(a) * r * .88, c[1] + Math.sin(a) * r * .88, r * (i % 3 ? .03 : .06)); }
  const ah = (hh % 12 + mm / 60) / 12 * TAU - Math.PI / 2, am = mm / 60 * TAU - Math.PI / 2;
  line(ctx, c[0], c[1], c[0] + Math.cos(ah) * r * .48, c[1] + Math.sin(ah) * r * .48, r * .09); line(ctx, c[0], c[1], c[0] + Math.cos(am) * r * .72, c[1] + Math.sin(am) * r * .72, r * .06);
  circle(ctx, c[0], c[1], r * .06); ctx.fillStyle = INK; ctx.fill(); ctx.restore();
}
function bottle2D(ctx, h, S, rot = 0) {   // a steel water bottle in the hand
  ctx.save(); ctx.translate(h[0], h[1]); ctx.rotate(rot);
  rrect(ctx, -S * .028, -S * .02, S * .056, S * .16, S * .02); fillStroke(ctx, '#c8d0d8', S * .008);
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-S * .016, 0, S * .01, S * .12);
  rrect(ctx, -S * .018, -S * .045, S * .036, S * .03, S * .008); fillStroke(ctx, '#3a6ab0', S * .007); ctx.restore();
}
function duffel2D(ctx, h, S) {   // a hostel duffel bag hanging from the hand
  ctx.save(); ctx.translate(h[0], h[1] + S * .1);
  ctx.beginPath(); ctx.moveTo(-S * .06, -S * .1); ctx.quadraticCurveTo(0, -S * .14, S * .06, -S * .1); ctx.lineWidth = S * .01; ctx.strokeStyle = INK; ctx.stroke();
  rrect(ctx, -S * .13, -S * .08, S * .26, S * .14, S * .05); fillStroke(ctx, '#7a2a2a', S * .01);
  ctx.fillStyle = '#e8c04a'; ctx.fillRect(-S * .12, -S * .03, S * .24, S * .018); ctx.restore();
}
function phone2D(ctx, h, S, glow = 1) {   // Vikas's phone, the screen lighting his face
  ctx.save(); ctx.translate(h[0], h[1]);
  if (glow) { const g = ctx.createRadialGradient(0, -S * .05, 0, 0, -S * .05, S * .35); g.addColorStop(0, `rgba(170,200,255,${.35 * glow})`); g.addColorStop(1, 'rgba(170,200,255,0)'); ctx.fillStyle = g; ctx.fillRect(-S * .4, -S * .4, S * .8, S * .7); }
  rrect(ctx, -S * .035, -S * .065, S * .07, S * .12, S * .012); fillStroke(ctx, '#1a1a20', S * .008);
  rrect(ctx, -S * .027, -S * .055, S * .054, S * .1, S * .006); ctx.fillStyle = `rgba(190,215,255,${.6 + .4 * glow})`; ctx.fill(); ctx.restore();
}
function darkMask(ctx, holes, a = .92) {   // darkness with soft pools of light cut out of it
  const c = darkMask.c || (darkMask.c = document.createElement('canvas')); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = `rgba(2,3,8,${a})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out';
  for (const [x, y, r, k] of holes) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${k ?? 1})`); gr.addColorStop(.6, `rgba(0,0,0,${.6 * (k ?? 1)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c, 0, 0); ctx.restore();
}
function sheet2D(ctx, top, S, w) {   // the sheet across the sleeper, its top edge at screen y top
  ctx.save(); ctx.beginPath(); ctx.moveTo(top[0] - w, top[1] + S * .05); ctx.quadraticCurveTo(top[0] - w * .5, top[1] - S * .03, top[0], top[1]); ctx.quadraticCurveTo(top[0] + w * .5, top[1] - S * .03, top[0] + w, top[1] + S * .05);
  ctx.lineTo(top[0] + w * 1.2, H + 50); ctx.lineTo(top[0] - w * 1.2, H + 50); ctx.closePath();
  const g = ctx.createLinearGradient(0, top[1], 0, top[1] + S); g.addColorStop(0, '#cfcdc4'); g.addColorStop(1, '#8a8a88'); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = S * .012; ctx.strokeStyle = INK; ctx.stroke();
  ctx.strokeStyle = 'rgba(80,80,90,.35)'; ctx.lineWidth = S * .008; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(top[0] - w * .8 + i * w * .4, top[1] + S * .1); ctx.quadraticCurveTo(top[0] - w * .7 + i * w * .4, top[1] + S * .5, top[0] - w * .9 + i * w * .45, top[1] + S * 1.1); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(top[0] - w, top[1] + S * .05); ctx.quadraticCurveTo(top[0], top[1] - S * .02, top[0] + w, top[1] + S * .05); ctx.lineWidth = S * .03; ctx.strokeStyle = '#e8e6de'; ctx.stroke();
  ctx.restore();
}
function headOnly(ctx, preset, x, y, S, face, rot = 0) {   // a figure's head alone (lying on a pillow)
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath(); ctx.arc(0, 0, S * .25, 0, TAU); ctx.clip();
  drawStick(ctx, C2(preset, { x: 0, y: S * .765, s: S, shadow: false, face })); ctx.restore();
}
function reachArm(ctx, from, hand, kind = 'open', lw = 30) {   // an arm reaching in from the edge of frame
  const mid = [(from[0] + hand[0]) / 2 + 60, (from[1] + hand[1]) / 2 + 40];
  ctx.save(); ctx.beginPath(); ctx.moveTo(...from); ctx.quadraticCurveTo(mid[0], mid[1], hand[0], hand[1]); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(...from); const u = .45; ctx.quadraticCurveTo(lerp(from[0], mid[0], u), lerp(from[1], mid[1], u), lerp(lerp(from[0], mid[0], u), lerp(mid[0], hand[0], u), u), lerp(lerp(from[1], mid[1], u), lerp(mid[1], hand[1], u), u));
  ctx.lineWidth = lw * 2.1; ctx.stroke(); ctx.lineWidth = lw * 1.5; ctx.strokeStyle = ROHAN.cols[0]; ctx.stroke();
  const b = Math.atan2(hand[1] - mid[1], hand[0] - mid[0]);
  ctx.translate(hand[0], hand[1]); ctx.scale(lw / .028, lw / .028); drawHand(ctx, [0, 0], b, kind, 1, INK, .017); ctx.restore();
}
function titleCard(ctx, lt, str) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const a = clamp((lt - .2) / .6) * (.85 + .15 * flick(lt * 2, 3));
  ctx.globalAlpha = a; text(ctx, str, 540, 940, 92, '#d8dce8', INK, 0, 'Poppins', 700);
  ctx.globalAlpha = a * .6; ctx.fillStyle = '#8a2a2a'; ctx.fillRect(470, 1010, 140, 5); ctx.restore();
}

// ---- places ----
const P12 = [DX(12) + .1, 0, .75];         // in front of door 12 (corridor)
const R_BED = RA(-1.3, .14, -1.25), V_BED = RA(1.3, .14, -1.2);   // sitting cross-legged on the mattresses (hips at mattress height)   // seated on the edges of the two beds (room 12)
const COR_LIT = { amb: '#6f80a8', key: [0, 2.6, .3], keyCol: 'rgba(200,235,220,.22)' }, ROOM_LIT = { amb: '#6a6c98', key: RA(.03, .95, -1.9), keyCol: 'rgba(255,165,80,.42)', shade: 'rgba(4,4,20,.5)' };
const DARK_LIT = { amb: '#3e4a78', key: RA(.2, 1.6, -2.4), keyCol: 'rgba(140,170,255,.25)', shade: 'rgba(0,0,10,.55)' };
const DEAD_LIT = { amb: '#5a6e86', key: RB(-.1, 2.2, -.4), keyCol: 'rgba(255,200,140,.32)', shade: 'rgba(0,4,12,.55)' };

// ======================= S0 — the corridor: 12, then straight to 14 =======================
const S0B = 3.95;
shotAt(0, S0B, 'cut', (ctx, lt, t) => {
  _T = t; setMood('night', t, { flick: { 13: .6 } });
  const k = KE(lt, 0, S0B + .4), h = hh3(t, .015);
  const cx = lerp(-10.5, -2.2, k);
  cam3([cx, 1.45, 2.2], add3([cx + 4.2, 1.25, -.2], h), 50, -.03);
  draw3D(ctx); finish(ctx, 1.05); fadeIO(ctx, lt, S0B, .7);
});
shotAt(S0B, ST(1), 'cut', (ctx, lt, t) => {
  _T = t; const ky = CUE.kyun;
  const ghost = bump(t, ky - .05, ky + .12, .03) * .35;
  setMood('night', t, { flick: { 13: 1, 14: .3 }, off: t > ky - .08 && t < ky + .18 ? [13] : [], d13: ghost });
  const k = KE(lt, 0, ST(1) - S0B), h = hh3(t, .01);
  cam3([0, 1.35, lerp(2.45, 1.75, k)], add3([0, 1.3, 0], h), 46, lerp(0, .05, k));
  draw3D(ctx); finish(ctx, 1.1);
});

// ======================= S1 — Rohan arrives; Vikas, his roommate; they talk late =======================
const S1B = 10.35;
shotAt(ST(1), S1B, 'cut', (ctx, lt, t) => {
  _T = t; const op = KE(t, CUE.vikas1 - .55, CUE.vikas1 - .05);
  setMood('night', t, { open: { 12: op * 1.3 } });
  const k = KE(lt, 0, 3.8), h = hh3(t, .015);
  cam3([lerp(.6, .1, k), 1.25, 2.35], add3([lerp(-6.5, -5.6, k), 1.0, .45], h), 46);
  draw3D(ctx);
  const a = [-11.0, 0, 1.3], b = [DX(12) - 1.05, 0, 1.0], w = walk3(lt, .1, 2.5, a, b, 560, RH);
  const vk = t > CUE.vikas1 - .3, wave = Math.sin(t * 10);
  if (op > .3) who(ctx, VIKAS, [DX(12) - .05, 0, .35], VH, { flip: -1, arms: vk ? { L: ikA(-.3, -.95 + wave * .03, 1), R: ikA(.19, -.28, -1) } : A_REST, hands: { L: vk ? 'wave' : 'relaxed' },
    face: vk ? { eyes: 'happy', mouth: 'bigSmile' } : { eyes: 'normal', mouth: 'smile', look: [-.6, 0] } }, COR_LIT);
  const ro = who(ctx, ROHAN, w.p, RH, Object.assign({}, w.g, { flip: 1, arms: Object.assign({}, w.g.arms || {}, { R: [.25, -.05] }), hands: { R: 'hold' },
    face: vk ? { eyes: 'happy', mouth: 'smile', look: [.6, -.1] } : { eyes: 'normal', mouth: 'soft', look: [.6, -.2], browUp: .3 } }), COR_LIT);
  duffel2D(ctx, handXY(ro, 'R'), ro.s);
  finish(ctx, .9); fadeIO(ctx, lt, S1B - ST(1), .3);
});
shotAt(S1B, ST(2), 'cut', (ctx, lt, t) => {
  _T = t; setMood('room', t, { sunAt: 200, lamp: 1, cut: ['front'] });
  const k = KE(lt, 0, ST(2) - S1B), h = hh3(t, .01);
  cam3(RA(lerp(-.2, 0, k), 1.4, lerp(6.6, 6.0, k)), add3(RA(0, .85, -1.3), h), 46);
  draw3D(ctx);
  const laugh = t > CUE.baatein1 + .2;
  const ta = talkArms(t, .35, 1), tb = talkArms(t, .3, 4);
  who(ctx, ROHAN, R_BED, RH, Object.assign(SITP(1, laugh ? { L: ikA(-.1, -.4, 1), R: ikA(.12, -.42, -1) } : { L: ikA(-.18, -.33, 1), R: ta.arms.R }), {
    hands: laugh ? { L: 'fist', R: 'fist' } : { R: ta.hands.R }, bob: laugh ? -Math.abs(Math.sin(t * 9)) * .006 : 0,
    face: laugh ? { eyes: 'happy', mouth: 'laugh' } : Object.assign({ eyes: 'normal', look: [.7, 0] }, talkMouth(t, 'smile', 2)) }), ROOM_LIT);
  who(ctx, VIKAS, V_BED, VH, Object.assign(SITP(-1, { L: tb.arms.R, R: ikA(.18, -.33, -1) }), {
    hands: { L: tb.hands.R }, bob: laugh ? -Math.abs(Math.sin(t * 8 + 1)) * .006 : 0,
    face: laugh ? { eyes: 'happy', mouth: 'laugh' } : { eyes: 'normal', mouth: 'smile', look: [.7, 0], browUp: .3 } }), ROOM_LIT);
  finish(ctx, .85, 'rgba(12,8,20,');
});

// ======================= S2 — midnight: Rohan goes for water; a door between 12 and 14 =======================
const S2B = 15.05, S2C = 17.0;
shotAt(ST(2), S2B, 'cut', (ctx, lt, t) => {
  _T = t; setMood('room', t, { sunAt: 200, lamp: 0, vlump: true, fan: 5 });
  const k = KE(lt, 0, S2B - ST(2)), h = hh3(t, .006);
  cam3(RA(.6, 1.6, lerp(.2, -.05, k)), add3(RA(1.79, 2.2, .3), h), lerp(40, 34, k), .06);
  draw3D(ctx);
  const tick = t > CUE.barah2 - .05;
  const mm = tick ? 0 : 59, hh = tick ? 12 : 11;
  const c = scr(R12CLOCK), r = scr(add3(R12CLOCK, [0, .16, 0]));
  wallClock(ctx, c, Math.abs(c[1] - r[1]), hh, mm, .8);
  finish(ctx, 1.1);
});
shotAt(S2B, S2C, 'cut', (ctx, lt, t) => {
  _T = t; const op = KE(lt, 1.15, 1.65);
  setMood('room', t, { sunAt: 200, lamp: 0, vlump: true, fan: 5, cut: ['front'] });
  const h = hh3(t, .01), kk = KE(lt, 0, S2C - S2B);
  cam3(RA(lerp(.6, .45, kk), 1.3, lerp(5.0, 4.6, kk)), add3(RA(-.1, .85, -.6), h), 44);
  draw3D(ctx);
  // he gets up from his bed with the bottle and walks to the door
  const w = walk3(lt, .3, 1.9, RA(-.8, 0, -.9), RA(.45, 0, 1.6), 560, RH);
  const o = Object.assign({}, w.g, { flip: 1 });
  const ro = who(ctx, ROHAN, w.p, RH, Object.assign(o, { arms: Object.assign({}, o.arms || {}, { R: ikA(.25, -.32, -1) }), hands: { R: 'fist' },
    face: { eyes: 'normal', lids: .5, mouth: 'flat', look: [.5, .1] } }), DARK_LIT);
  bottle2D(ctx, handXY(ro, 'R'), ro.s, .1);
  finish(ctx, 1.15);
});
shotAt(S2C, ST(3), 'cut', (ctx, lt, t) => {
  _T = t; const dz = CUE.darwaza;
  const d13 = KE(t, dz - .5, dz + .35);
  setMood('night', t, { open: { 12: .9 }, d13, flick: { 13: .8, 14: .4 } });
  const w = walk3(lt, 0, dz - S2C - .25, [DX(12) + .6, 0, .75], [1.05, 0, .7], 560, RH);
  const hx = w.p[0], h = hh3(t, .015), turn = t > dz - .3;
  const k = KE(t, dz - .1, dz + .9);
  cam3([lerp(hx - 1.4, 2.0, k), lerp(1.25, 1.1, k), 2.5], add3([lerp(hx + .5, -.2, k), 1.1, .3], h), lerp(62, 56, k));
  draw3D(ctx);
  const ro = who(ctx, ROHAN, w.p, RH, Object.assign({}, w.g, { flip: turn ? -1 : 1, arms: Object.assign({}, w.g.arms || {}, { R: ikA(.22, -.3, -1) }), hands: { R: 'fist' },
    face: turn ? { eyes: 'wide', mouth: 'flat', look: [.8, 0], browUp: .7 } : { eyes: 'normal', lids: .4, mouth: 'flat', look: [.5, .1] } }), COR_LIT);
  bottle2D(ctx, handXY(ro, 'R'), ro.s, .1);
  finish(ctx, 1.05);
});

// ======================= S3 — on it: 13 =======================
shotAt(ST(3), ST(4), 'cut', (ctx, lt, t) => {
  _T = t; setMood('night', t, { d13: 1, flick: { 13: 1 } });
  const k = KE(lt, 0, ST(4) - ST(3)), h = hh3(t, .004), hit = t > CUE.terah - .05;
  cam3([lerp(.1, .05, k), 1.7, lerp(.95, .62, k)], add3([0, 1.72, .1], h), lerp(34, 30, k), lerp(-.06, -.12, k));
  draw3D(ctx);
  if (hit) { const g = clamp((t - CUE.terah) / .3) * (1 - clamp((t - CUE.terah - .4) / .5)); const q = scr([0, 1.72, .11]); const gr = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], 260); gr.addColorStop(0, `rgba(255,220,150,${.3 * g})`); gr.addColorStop(1, 'rgba(255,220,150,0)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); }
  finish(ctx, 1.15);
});

// ======================= S4 — inside: a bed, and someone asleep under a sheet =======================
const S4B = CUE.palang + .75;
shotAt(ST(4), S4B, 'cut', (ctx, lt, t) => {
  _T = t; const op = KE(lt, 0, .9);
  setMood('dead', t, { sunAt: 400, r13door: op * 1.2, swing: .08 });
  const h = hh3(t, .008);
  cam3(RB(-.75, .55, -.9), add3(RB(.65, 1.05, 2.2), h), 56, .04);
  draw3D(ctx);
  const w = walk3(lt, .7, 1.6, RB(.72, 0, 2.5), RB(.55, 0, 1.6), 560, RH, { sneak: true });
  if (op > .4) who(ctx, ROHAN, w.p, RH, Object.assign({}, w.g, { flip: -1, face: { eyes: 'normal', mouth: 'flat', look: [-.5, .2], browUp: .6 } }), { amb: '#2e3850', key: RB(.7, 1.3, 2.9), keyCol: 'rgba(190,210,255,.35)', shade: 'rgba(0,0,6,.7)' });
  finish(ctx, 1.1);
});
shotAt(S4B, ST(5), 'cut', (ctx, lt, t) => {
  _T = t; setMood('dead', t, { sunAt: 400, swing: .08, breath: 1.6, cut: ['front'] });
  const k = KE(lt, 0, ST(5) - S4B), h = hh3(t, .008);
  cam3(RB(lerp(.6, .3, k), lerp(1.7, 1.5, k), lerp(4.2, 3.4, k)), add3(RB(-.9, .55, -1.1), h), 42, -.03);
  draw3D(ctx);
  const w = walk3(lt, .3, 2.6, RB(.45, 0, 1.3), RB(-.3, 0, -.55), 560, RH, { sneak: true });
  who(ctx, ROHAN, w.p, RH, Object.assign({}, w.g, { flip: -1, face: { eyes: 'normal', mouth: 'o', look: [-.8, .4], browUp: .8 } }), DEAD_LIT);
  finish(ctx, 1.15);
});

// ======================= S5 — he pulls the sheet back… the face is his own =======================
const S5B = 29.55, S5C = CUE.apna + .05;
shotAt(ST(5), S5B, 'cut', (ctx, lt, t) => {
  _T = t; setMood('dead', t, { sunAt: 400, r13door: 1.2, swing: .06, breath: 1.2, cut: ['right'] });
  const k = KE(lt, 0, S5B - ST(5)), h = hh3(t, .006);
  cam3(RB(lerp(4.3, 3.9, k), 1.45, lerp(-.8, -1.05, k)), add3(RB(-.85, .78, -1.6), h), 36);
  draw3D(ctx);
  const pull = KE(t, CUE.hatai - .15, CUE.hatai + .3), reach = KE(lt, .3, 1.2);
  const tgt = L3(RB(-.7, .95, -1.45), RB(-1.12, .64, -1.72), reach), grab = L3(tgt, RB(-.72, .8, -1.55), pull);
  who(ctx, ROHAN, RB(-.66, 0, -1.4), RH, { flip: -1, lean: -.05 * reach, ik: { near: { p: grab, hand: pull > .1 ? 'fist' : 'open' } },
    face: { eyes: 'normal', mouth: 'flat', look: [-.8, .6], browUp: .8, browAng: -.1 } }, DEAD_LIT);
  finish(ctx, 1.15);
});
shotAt(S5B, S5C, 'cut', (ctx, lt, t) => {
  _T = t; setMood('dead', t, { sunAt: 400, r13door: 1.2, swing: .05, sleepHead: false, breath: 0 });
  const k = KE(t, CUE.chehra - .2, S5C), h = hh3(t, .004), hard = KE(t, CUE.apna - .25, CUE.apna);
  cam3(RB(lerp(-1.0, -1.15, k), lerp(1.85, 1.6, k), lerp(-1.0, -1.25, k)), add3(RB(-1.3, .6, -1.84), h), lerp(42, 30, hard) - 6 * k);
  draw3D(ctx);
  const head = scr(RB(-1.3, .66, -1.86)), side = scr(RB(-1.2, .66, -1.86)), S = Math.hypot(side[0] - head[0], side[1] - head[1]) / .1 * .17 / .19;
  const sh = KE(lt, 0, .45), edge = [head[0], lerp(head[1] - S * .3, head[1] + S * .26, sh)];
  litDraw(ctx, c => { headOnly(c, ROHAN, head[0], head[1], S, { eyes: 'normal', blink: 1, mouth: 'flat', browAng: 0 }, -.05); sheet2D(c, edge, S * 1.6, S * .55);
    if (lt < .5) reachArm(c, [W + 80, edge[1] + 520], [edge[0] + S * .25, edge[1] + 10], 'fist', S * .05); }, DEAD_LIT, head[0], head[1], S);
  finish(ctx, 1.2 + hard * .3);
});
shotAt(S5C, ST(6), 'cut', (ctx, lt, t) => {
  _T = t; setMood('dead', t, { sunAt: 400, r13door: 1.2, swing: .1, bulbFlick: true });
  const h = shake3(t, .02), k = KE(lt, 0, .8);
  cam3(RB(-1.05, .95, .35), add3(RB(-.42, 1.2, -1.35), h), lerp(50, 44, k), .08);
  draw3D(ctx);
  who(ctx, ROHAN, RB(-.42, 0, -1.35), RH, { flip: -1, lean: .06, bob: -.01, arms: { L: ikA(-.12, -.62, 1), R: ikA(.12, -.6, -1) }, hands: { L: 'open', R: 'open' },
    face: Object.assign({}, SCARED, { look: [-.6, .5] }) }, DEAD_LIT);
  finish(ctx, 1.25);
});

// ======================= S6 — by the pillow, an old register… रोहन वर्मा… 1998 =======================
const S6B = 33.0;
shotAt(ST(6), S6B, 'cut', (ctx, lt, t) => {
  _T = t; setMood('dead', t, { sunAt: 400, r13door: 1.2, swing: .05, kerosene: 1, sleepHead: true });
  const k = KE(lt, 0, S6B - ST(6)), h = hh3(t, .005);
  cam3(L3(RB(.35, 1.35, -.7), RB(.1, 1.2, -1.0), k), add3(L3(RB(-1.1, .65, -1.8), RB(-.45, .68, -1.93), k), h), 44);
  draw3D(ctx); finish(ctx, 1.1);
});
shotAt(S6B, ST(7), 'cut', (ctx, lt, t) => {
  _T = t; setMood('dead', t, { sunAt: 400, r13door: 1.2, swing: .03, kerosene: 1 });
  const k = KE(lt, 0, ST(7) - S6B), h = hh3(t, .003), yr = KE(t, CUE.attha - .5, CUE.attha);
  cam3(L3(RB(-.45, 1.62, -1.4), RB(-.42, 1.32, -1.58), k), add3(L3(RB(-.45, .68, -1.92), RB(-.43, .68, -1.86), k), h), lerp(36, 32, yr));
  draw3D(ctx);
  // a phone torch pool sliding down the names, stopping on the last one, then on the date
  const rows = REG_ROWS.length, scan = KE(t, CUE.register + .3, CUE.verma - .1);
  const vRow = lerp(regRowY(0), regRowY(rows - 1), scan) / REG_H;
  const uName = lerp(.3, .62, yr), p = scr(regPt(uName, vRow));
  const name = clamp((t - CUE.verma + .1) / .3);
  darkMask(ctx, [[p[0], p[1], 360 + 60 * name, 1], [W * .5, H * .35, 900, .25]], .88);
  if (name > 0) { const a = scr(regPt(.16, regRowY(rows - 1) / REG_H + .045)), b = scr(regPt(lerp(.42, .42, yr), regRowY(rows - 1) / REG_H + .045)); ctx.save(); ctx.globalAlpha = name * (1 - yr * .5); line(ctx, a[0], a[1], lerp(a[0], b[0], name), lerp(a[1], b[1], name), 7, 'rgba(170,30,30,.85)'); ctx.restore(); }
  if (yr > 0) { const c = scr(regPt(.645, regRowY(rows - 1) / REG_H)); ctx.save(); ctx.globalAlpha = yr; ctx.beginPath(); ctx.ellipse(c[0], c[1], 150, 62, -.05, 0, TAU * yr); ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(170,30,30,.85)'; ctx.stroke(); ctx.restore(); }
  finish(ctx, 1.0);
});

// ======================= S7 — he runs back to his room: "विकास, उठ!" =======================
const S7B = 40.25;
shotAt(ST(7), S7B, 'cut', (ctx, lt, t) => {
  _T = t; setMood('night', t, { d13: 1, open: { 13: 1.2, 12: 1.0 }, flick: { 12: 1, 13: 1, 14: .8, 11: .6 } });
  const h = shake3(t, .045);
  const w = walk3(lt, .05, 1.65, [.3, 0, .9], [DX(12) + .35, 0, 1.1], 700, RH);
  cam3([-6.8, 1.05, 2.0], add3([lerp(-1, -3.6, KE(lt, 0, 1.7)), 1.05, .7], h), 50, .05);
  draw3D(ctx);
  who(ctx, ROHAN, w.p, RH, Object.assign({}, w.g, { flip: -1, lean: (w.g.lean || 0) - .14, arms: w.moving ? { L: ikA(-.32, -.45 + Math.sin(t * 14) * .08, 1), R: ikA(.32, -.45 - Math.sin(t * 14) * .08, -1) } : A_REST,
    hands: { L: 'fist', R: 'fist' }, face: Object.assign({}, SCARED, { look: [-.8, .1] }) }), COR_LIT);
  finish(ctx, 1.1);
});
shotAt(S7B, ST(8), 'cut', (ctx, lt, t) => {
  _T = t; const op = KE(lt, 0, .25);
  setMood('room', t, { sunAt: 200, lamp: 1, r12door: op * 1.4, cut: ['back'] });
  const h = shake3(t, .02);
  cam3(RA(-.75, 1.5, -1.7), add3(RA(.55, .8, .7), h), 62);
  draw3D(ctx);
  const w = walk3(lt, .1, .7, RA(.7, 0, 2.3), RA(.5, 0, .75), 640, RH);
  const shout = t > CUE.uth - .5, ta = talkArms(t, .7, 2);
  const ro = who(ctx, ROHAN, w.p, RH, Object.assign({}, w.moving ? w.g : {}, { flip: 1, lean: w.moving ? -.08 : .02,
    arms: w.moving ? w.g.arms : ta.arms, hands: w.moving ? {} : ta.hands,
    face: { eyes: 'wide', look: [.7, .1], browUp: .9, browAng: -.15, mouth: Math.sin(t * 13) > -.3 ? 'o' : 'wobble' } }), ROOM_LIT);
  const vo = who(ctx, VIKAS, V_BED, VH, Object.assign(SITP(-1, { L: ikA(-.08, -.5, 1), R: ikA(.12, -.42, -1) }), { hands: { L: 'hold' },
    face: { eyes: 'normal', mouth: 'flat', look: [-.2, .6] } }), ROOM_LIT);
  phone2D(ctx, handXY(vo, 'L'), vo.s, 1);
  finish(ctx, .95, 'rgba(12,8,20,');
});

// ======================= S8 — Vikas looks right through him… as if no one were there =======================
const S8B = 45.0;
shotAt(ST(8), S8B, 'cut', (ctx, lt, t) => {
  _T = t; setMood('room', t, { sunAt: 200, lamp: 1, cut: ['front'] });
  const k = KE(lt, 0, S8B - ST(8)), h = hh3(t, .006);
  cam3(RA(lerp(-.4, -.25, k), 1.2, lerp(3.1, 2.7, k)), add3(RA(.85, .95, -1.3), h), 44);
  draw3D(ctx);
  const wave = Math.sin(t * 7);
  who(ctx, ROHAN, RA(.35, 0, -1.35), RH, { flip: 1, lean: .08, arms: { L: ikA(-.2, -.3, 1), R: ikA(.42 + wave * .08, -.62, -1) }, hands: { R: 'open' },
    face: { eyes: 'wide', look: [.8, .2], browUp: .8, browAng: -.15, mouth: Math.sin(t * 12) > -.3 ? 'o' : 'wobble' } }, ROOM_LIT);
  const vo = who(ctx, VIKAS, V_BED, VH, Object.assign(SITP(-1, { L: ikA(-.08, -.5, 1), R: ikA(.12, -.42, -1) }), { hands: { L: 'hold' },
    face: { eyes: 'normal', mouth: 'flat', look: [-.05, .05], pupil: .32 } }), ROOM_LIT);
  phone2D(ctx, handXY(vo, 'L'), vo.s, 1);
  finish(ctx, 1.0, 'rgba(12,8,20,');
});
shotAt(S8B, ST(9), 'cut', (ctx, lt, t) => {
  _T = t; setMood('room', t, { sunAt: 200, lamp: 1, r12door: 1.4 });
  const k = KE(lt, 0, ST(9) - S8B), h = hh3(t, .004);
  cam3(RA(lerp(-.45, -.25, k), 1.15, lerp(.45, .15, k)), add3(RA(1.3, 1.15, -1.2), h), lerp(36, 31, k));
  draw3D(ctx, { blur: 2 });
  const fade = KE(t, CUE.koi - .3, CUE.koi + .5), wave = Math.sin(t * 7);
  const vo = who(ctx, VIKAS, V_BED, VH, Object.assign(SITP(-1, { L: ikA(-.08, -.5, 1), R: ikA(.12, -.42, -1) }), { hands: { L: 'hold' },
    face: { eyes: 'normal', mouth: 'flat', look: [-.1, lerp(.05, .55, fade)], pupil: .32 } }), ROOM_LIT);
  phone2D(ctx, handXY(vo, 'L'), vo.s, 1);
  // Rohan's waving hand in front of Vikas's face, fading thin
  const hd = [vo.x, vo.y - vo.s * .77];
  litDraw(ctx, c => reachArm(c, [-60, hd[1] + 420], [hd[0] - vo.s * .32 + wave * 40, hd[1] + 30], 'open', vo.s * .03), Object.assign({}, ROOM_LIT, { alpha: lerp(1, .28, fade) }), hd[0], hd[1], vo.s);
  finish(ctx, 1.1, 'rgba(12,8,20,');
});

// ======================= S9 — the next morning: Vikas to the warden =======================
const S9B = 49.45;
shotAt(ST(9), S9B, 'cut', (ctx, lt, t) => {
  _T = t; setMood('morning', t, { open: { 12: 1.0 } });
  const k = KE(lt, 0, S9B - ST(9)), h = hh3(t, .012);
  cam3([lerp(4.6, 3.9, k), 1.3, 2.35], add3([lerp(-1.5, -2.2, k), 1.05, .4], h), 50);
  draw3D(ctx);
  const w = walk3(lt, .0, 2.0, [DX(12) + .2, 0, .9], [DX(12) + 2.3, 0, 1.2], 560, VH);
  who(ctx, VIKAS, w.p, VH, Object.assign({}, w.g, { flip: 1, face: Object.assign({}, SAD, { look: [.4, .3] }) }), { amb: '#e4dccf', key: [DX(12) + 2, 2.5, 5], keyCol: 'rgba(255,230,190,.25)', shade: 'rgba(40,30,30,.25)', shadowA: .35 });
  finish(ctx, .6, 'rgba(30,24,20,');
});
shotAt(S9B, ST(10), 'cut', (ctx, lt, t) => {
  _T = t; setMood('morning', t, { sunAt: 600 });
  const k = KE(lt, 0, ST(10) - S9B), h = hh3(t, .008);
  cam3(RO(lerp(-1.4, -1.2, k), 1.35, lerp(1.95, 1.7, k)), add3(RO(-.15, 1.0, -.95), h), 48);
  draw3D(ctx);
  const ta = talkArms(t, .3, 5), talking = t > 49.55;
  who(ctx, WARDEN, RO(.3, -.28, -1.55), WH, { flip: -1, shadow: false, arms: { L: ikA(-.16, -.38, 1), R: ikA(.18, -.36 + .01 * Math.sin(t * 9), -1) }, hands: { R: 'fist' },
    face: { eyes: 'normal', mouth: 'flat', look: [-.6, .5], browAng: .05 } }, LIT.day);
  drawFG3D(ctx);
  who(ctx, VIKAS, RO(-.8, 0, -.45), VH, { flip: 1, arms: talking ? { L: ikA(-.17, -.29, 1), R: ta.arms.R } : A_REST, hands: { R: ta.hands.R },
    face: Object.assign({ eyes: 'normal', look: [.6, -.1], browAng: .4, browUp: .25, sweat: 1 }, talking ? { mouth: Math.sin(t * 11) > 0 ? 'wobble' : 'frown' } : { mouth: 'frown' }) }, LIT.day);
  finish(ctx, .6, 'rgba(30,24,20,');
});

// ======================= S10 — the warden goes quiet… "रोहन वर्मा? …died in '98, in this hostel" =======================
const S10B = 55.4;
shotAt(ST(10), S10B, 'cut', (ctx, lt, t) => {
  _T = t; setMood('morning', t, { sunAt: 600 });
  const k = KE(lt, 0, S10B - ST(10)), h = hh3(t, .004), stop = t > CUE.chup - .2, lookUp = KE(t, CUE.chup, CUE.chup + .6), speak = t > 54.35;
  cam3(RO(lerp(-.2, -.1, k), 1.3, lerp(1.0, .7, k)), add3(RO(.3, 1.1, -1.55), h), lerp(40, 35, k));
  draw3D(ctx);
  who(ctx, WARDEN, RO(.3, -.28, -1.55), WH, { flip: -1, shadow: false, arms: { L: ikA(-.16, -.38, 1), R: ikA(.18, stop ? -.38 : -.36 + .01 * Math.sin(t * 9), -1) }, hands: { R: 'fist' },
    headTilt: speak ? -.06 : 0,
    face: Object.assign({ eyes: 'normal', look: [lerp(-.6, -.1, lookUp), lerp(.5, 0, lookUp)], browAng: lerp(.05, .28, lookUp) }, speak ? talkMouth(t, 'flat', 3) : { mouth: 'flat' }) }, LIT.day);
  drawFG3D(ctx);
  finish(ctx, .75, 'rgba(30,24,20,');
});
shotAt(S10B, ST(11), 'cut', (ctx, lt, t) => {
  _T = t; setMood('morning', t, { sunAt: 600 });
  const k = KE(lt, 0, ST(11) - S10B), h = hh3(t, .003), m = KE(t, CUE.maut - .3, CUE.maut + .4);
  cam3(RO(lerp(.7, 1.15, k), 1.55, lerp(-.15, -.5, k)), add3(RO(1.78, 1.86, -.55), h), lerp(42, 32, m));
  draw3D(ctx);
  // incense smoke curling up past the frame
  const base = scr(RO(1.7, 1.33, -.45)); const R = rng(5);
  ctx.save(); for (let i = 0; i < 10; i++) { const ph = (t * .25 + i / 10) % 1, x = base[0] + Math.sin(t * 1.1 + i * 2) * 30 * (1 + ph * 2) + (R() - .5) * 20, y = base[1] - ph * 520, r = 18 + ph * 60;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(220,220,230,${.25 * Math.sin(ph * Math.PI)})`); g.addColorStop(1, 'rgba(220,220,230,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); } ctx.restore();
  tint(ctx, '#2a3a5a', m * .5);
  finish(ctx, .8 + m * .5, 'rgba(14,12,20,');
});

// ======================= S11 — so who was Vikas talking to, all semester? =======================
const S11B = 63.15, END = EN(11);
shotAt(ST(11), S11B, 'cut', (ctx, lt, t) => {
  _T = t; const ap = t > CUE.kisse - .1;
  setMood('room', t, { sunAt: 200, lamp: ap ? .4 + .6 * flick(t, 9, 1.4) : 1 });
  const k = KE(lt, 0, S11B - ST(11)), h = hh3(t, .005);
  cam3(RA(lerp(.85, .35, k), 1.15, lerp(-.15, -.55, k)), add3(RA(-1.35, .95, -1.15), h), lerp(48, 40, k));
  draw3D(ctx);
  // the empty, neatly made bed… then, for a moment, someone sitting on it, looking at us
  const g = clamp((t - CUE.kisse) / .5) * (1 - clamp((t - 62.6) / .25)) * (.5 + .5 * flick(t, 4, 2));
  if (g > .02) who(ctx, ROHAN, R_BED, RH, Object.assign(SITP(1), { face: { eyes: 'normal', mouth: 'flat', look: [.2, 0], pupil: .3 } }), { amb: '#6a88b8', key: RA(.03, .95, -1.9), keyCol: 'rgba(150,190,255,.3)', floor: false, alpha: g * .8 });
  finish(ctx, 1.2, 'rgba(8,8,20,'); fadeIO(ctx, lt, S11B - ST(11), .25, .35);
});
shotAt(S11B, END, 'cut', (ctx, lt, t) => titleCard(ctx, lt, 'रूम नंबर 13'));
