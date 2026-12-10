// ---------- rig plus: real hands, richer faces, gestures, and the women of this story ----------
// Replaces drawStick and drawFace (later files win). Everything the old rig took still works.
//  new drawStick options: hands: {L, R} each 'relaxed' | 'open' | 'point' | 'fist' | 'wave' | 'hold' | 'thumb'
//                         hairBack(ctx, hx, hy, hr, lw, o) drawn behind the body (long hair); tw: torso width;
//                         t (seconds) turns on auto-blink and breathing; lashes: true; earrings: colour
//  new face options:      browL / browR (angle each), browUpL / browUpR, blush (0..1), lids (0..1 upper lids),
//                         tear (0..1 shine), mouth: 'soft' | 'shy' | 'talk' (open 0..1) | 'laugh' | 'pout' | 'wobble' | 'bigSmile'
const SKIN = '#f6f2ea';
function autoBlink(t, seed = 0) {   // a blink every ~3 s, 0.14 s long
  const p = 2.6 + (seed % 5) * .37, u = ((t + seed * 1.37) % p) / p * p;
  return u < .14 ? Math.sin(u / .14 * Math.PI) : 0;
}
function drawHand(ctx, p, b, kind, side, ink, lw) {
  const [x, y] = p; const dir = Math.atan2(Math.cos(b), side * Math.sin(b));
  ctx.save(); ctx.translate(x, y);
  const fillOut = () => { ctx.fillStyle = SKIN; ctx.fill(); ctx.lineWidth = lw * .72; ctx.strokeStyle = ink; ctx.lineJoin = 'round'; ctx.stroke(); };
  if (kind === 'wave') {          // palm to camera, fingers up
    ctx.rotate(Math.sin(dir) * 0); for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + (i - 1.5) * .28; ctx.beginPath(); ctx.ellipse(Math.cos(a) * .036, Math.sin(a) * .036 - .006, .011, .022, a + Math.PI / 2, 0, TAU); fillOut(); }
    ctx.beginPath(); ctx.ellipse(.03 * side, .004, .01, .019, side * .9, 0, TAU); fillOut();
    ctx.beginPath(); ctx.ellipse(0, 0, .03, .028, 0, 0, TAU); fillOut(); ctx.restore(); return;
  }
  ctx.rotate(dir);
  if (kind === 'fist' || kind === 'hold') {
    ctx.beginPath(); ctx.ellipse(.018, 0, .027, .025, 0, 0, TAU); fillOut();
    ctx.beginPath(); ctx.moveTo(.012, -.016 * side); ctx.quadraticCurveTo(.03, -.024 * side, .036, -.008 * side); ctx.lineWidth = lw * .55; ctx.strokeStyle = ink; ctx.stroke();
  } else if (kind === 'point') {
    ctx.beginPath(); ctx.ellipse(.044, 0, .026, .0095, 0, 0, TAU); fillOut();
    ctx.beginPath(); ctx.ellipse(.016, 0, .025, .023, 0, 0, TAU); fillOut();
  } else if (kind === 'thumb') {
    ctx.beginPath(); ctx.ellipse(.016, 0, .026, .024, 0, 0, TAU); fillOut();
    ctx.save(); ctx.rotate(-dir); ctx.beginPath(); ctx.ellipse(0, -.034, .009, .019, 0, 0, TAU); fillOut(); ctx.restore();
  } else if (kind === 'open') {
    for (let i = 0; i < 4; i++) { const a = (i - 1.5) * .3; ctx.beginPath(); ctx.ellipse(.03 + Math.cos(a) * .022, Math.sin(a) * .022, .019, .0085, a, 0, TAU); fillOut(); }
    ctx.beginPath(); ctx.ellipse(.012, -.022 * side, .016, .008, -side * .9, 0, TAU); fillOut();
    ctx.beginPath(); ctx.ellipse(.016, 0, .022, .021, 0, 0, TAU); fillOut();
  } else {                         // relaxed mitten with a thumb
    ctx.beginPath(); ctx.ellipse(.012, -.02 * side, .013, .0075, -side * .7, 0, TAU); fillOut();
    ctx.beginPath(); ctx.ellipse(.02, .002 * side, .028, .021, 0, 0, TAU); fillOut();
  }
  ctx.restore();
}
function drawStick(ctx, o) {
  const s = o.s || 400, flip = o.flip || 1;
  const sil = o.sil, lw = .017, limbW = .028, ink = sil || INK, bounce = o.bob || 0;
  const tt = o.t;   // time for blink + breathing
  ctx.save(); ctx.translate(o.x, o.y); if (o.alpha != null) ctx.globalAlpha = o.alpha;
  if (o.shadow !== false && !sil) { ctx.save(); ctx.scale(s, s); ellipse(ctx, 0, 0, .2 * (o.shadowScale || 1), .035 * (o.shadowScale || 1)); ctx.fillStyle = 'rgba(40,20,30,.22)'; ctx.fill(); ctx.restore(); }
  const breath = tt != null ? 1 + .006 * Math.sin(tt * 2.3 + (o.seed || 0)) : 1;
  ctx.scale(s * flip, s * (o.squash || 1) * breath); ctx.rotate(o.lean || 0); ctx.translate(0, bounce);
  const legs = o.legs || { L: [.12, -.05], R: [.12, -.05] };
  const arms = o.arms || { L: [.32, -.18], R: [.32, -.18] };
  const hands = o.hands || {};
  const hipY = -.3, shY = -.535, hr = .19, hx = 0, hy = -.765;
  if (!sil && o.hairBack) { ctx.save(); ctx.translate(hx, hy); ctx.rotate(o.headTilt || 0); ctx.translate(-hx, -hy); o.hairBack(ctx, hx, hy, hr, lw, o); ctx.restore(); }
  const legP = {};
  for (const [k, side] of [['L', -1], ['R', 1]]) {
    const [a1, a2] = legs[k]; const ll = o.legLen || 1, p = limbPts(side * .055, hipY, side, a1, a2, .155 * ll, .155 * ll); legP[k] = p;
    ctx.beginPath(); ctx.moveTo(...p[0]); ctx.lineTo(...p[1]); ctx.lineTo(...p[2]);
    ctx.lineWidth = limbW; ctx.strokeStyle = o.legCol && !sil ? o.legCol : ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    ellipse(ctx, p[2][0] + side * .022, p[2][1] + .004, .042, .022, 0); ctx.fillStyle = o.shoeCol && !sil ? o.shoeCol : ink; ctx.fill();
    if (o.shoeCol && !sil) { ctx.lineWidth = .008; ctx.strokeStyle = INK; ctx.stroke(); }
  }
  const tw = o.tw || .25, tTop = -.62, tBot = -.27;
  const torso = () => { ctx.beginPath(); ctx.roundRect(-tw / 2, tTop, tw, tBot - tTop, [.1, .1, .12, .12]); };
  const cols = o.cols || PAL.red;
  if (sil) { torso(); ctx.fillStyle = sil; ctx.fill(); }
  else {
    torso(); ctx.fillStyle = cols[0]; ctx.fill();
    if (cols[1] !== cols[0]) { ctx.save(); torso(); ctx.clip(); ctx.fillStyle = cols[1]; for (let i = 0; i < 6; i++) ctx.fillRect(-tw, tTop + .035 + i * .07, tw * 2, .035); ctx.restore(); }
    if (o.belt !== false) { ctx.save(); torso(); ctx.clip(); ctx.fillStyle = '#4a2c1c'; ctx.fillRect(-tw, -.34, tw * 2, .035); ctx.fillStyle = '#e8c04a'; ctx.fillRect(-.022, -.343, .044, .041); ctx.restore(); }
    shadeShape(ctx, torso, 1, .18, .38, [-tw / 2, tTop, tw, tBot - tTop]);
    torso(); fillStroke(ctx, null, lw);
  }
  if (!sil && o.outfit) o.outfit(ctx, legP, lw, o);
  const handP = {};
  for (const [k, side] of [['L', -1], ['R', 1]]) {
    const al = o.armLen || 1; let a1, a2;
    if (arms[k].ik) {   // both elbow solutions, keep the one with the elbow out and down (never folded across the body)
      const sx = side * (tw * .4), A = ik(side, sx, shY, arms[k].ik[0], arms[k].ik[1], .14 * al, .13 * al, 1), B = ik(side, sx, shY, arms[k].ik[0], arms[k].ik[1], .14 * al, .13 * al, -1);
      const sc = q => Math.sin(q[0]) + .7 * Math.cos(q[0]);
      [a1, a2] = sc(A) >= sc(B) ? A : B;
    } else [a1, a2] = arms[k];
    const p = limbPts(side * (tw * .4), shY, side, a1, a2, .14 * al, .13 * al); handP[k] = p;
    if (o.propBehind) o.propBehind(ctx, k, p[2], p[3], side);
    // a smooth, rubber-hose arm: one curve from shoulder to hand, bent around the elbow (no sharp angle)
    const mid = [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2], cp = [p[1][0] + (p[1][0] - mid[0]) * .45, p[1][1] + (p[1][1] - mid[1]) * .45];
    const at = u => [(1 - u) * (1 - u) * p[0][0] + 2 * (1 - u) * u * cp[0] + u * u * p[2][0], (1 - u) * (1 - u) * p[0][1] + 2 * (1 - u) * u * cp[1] + u * u * p[2][1]];
    const tan = u => Math.atan2(2 * (1 - u) * (cp[1] - p[0][1]) + 2 * u * (p[2][1] - cp[1]), 2 * (1 - u) * (cp[0] - p[0][0]) + 2 * u * (p[2][0] - cp[0]));
    ctx.beginPath(); ctx.moveTo(...p[0]); ctx.quadraticCurveTo(cp[0], cp[1], p[2][0], p[2][1]);
    ctx.lineWidth = limbW; ctx.strokeStyle = ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    if (o.sleeve && !sil) { const u1 = o.sleeve * .5, c1 = [lerp(p[0][0], cp[0], u1), lerp(p[0][1], cp[1], u1)], e1 = at(u1);   // the first part of the same curve
      ctx.beginPath(); ctx.moveTo(...p[0]); ctx.quadraticCurveTo(c1[0], c1[1], e1[0], e1[1]); ctx.lineWidth = limbW * 2.1; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = limbW * 1.45; ctx.strokeStyle = cols[0]; ctx.stroke(); }
    if (o.bangles && !sil) { const q = at(.86); const fa = tan(.86); ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(fa); for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.ellipse(-i * .014, 0, .006, .02, 0, 0, TAU); ctx.lineWidth = .009; ctx.strokeStyle = o.bangles; ctx.stroke(); } ctx.restore(); }
    if (o.prop) o.prop(ctx, k, p[2], p[3], side);
    if (sil) { circle(ctx, p[2][0], p[2][1], .03); ctx.fillStyle = ink; ctx.fill(); }
    else drawHand(ctx, p[2], p[3], hands[k] || 'relaxed', side, ink, lw);
  }
  o._hands = handP;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(o.headTilt || 0); ctx.translate(-hx, -hy);
  if (!sil && o.earrings) for (const sd of [-1, 1]) { circle(ctx, hx + sd * hr * .97, hy + hr * .35, .016); fillStroke(ctx, o.earrings, .008); circle(ctx, hx + sd * hr * .97, hy + hr * .5, .011); fillStroke(ctx, o.earrings, .007); }
  if (!sil && o.behindHead) o.behindHead(ctx, hx, hy, hr, lw, o);
  if (sil) { circle(ctx, hx, hy, hr); ctx.fillStyle = sil; ctx.fill(); }
  else {
    circle(ctx, hx, hy, hr); ctx.fillStyle = HEAD; ctx.fill();
    ctx.save(); circle(ctx, hx, hy, hr); ctx.clip(); ctx.beginPath(); ctx.arc(hx, hy, hr + .01, 0, TAU); ctx.arc(hx - .045, hy - .04, hr * 1.0, 0, TAU, true); ctx.fillStyle = HEAD_SH; ctx.fill(); ctx.restore();
  }
  const hat = o.hat || 'bandana';
  if (!sil) { if (hat === 'bandana') drawBandana(ctx, hx, hy, hr, o.hatCol || '#d8312b', o.dotCol || '#fff', lw); else if (hat === 'sailor') drawSailorHat(ctx, hx, hy, hr, lw); else if (hat === 'captain') drawCaptainHat(ctx, hx, hy, hr, lw); }
  if (!sil) { circle(ctx, hx, hy, hr); fillStroke(ctx, null, lw); }
  const face = Object.assign({}, o.face || {});
  if (tt != null && face.blink == null) face.blink = autoBlink(tt, o.seed || 0);
  const blushA = face.blush ?? (o.blush ? .6 : 0);
  if (!sil && blushA > 0) { for (const sd of [-1, 1]) { const g = ctx.createRadialGradient(hx + sd * .105, hy + .06, 0, hx + sd * .105, hy + .06, .05); g.addColorStop(0, `rgba(240,110,120,${.55 * blushA})`); g.addColorStop(1, 'rgba(240,110,120,0)'); ctx.fillStyle = g; ctx.fillRect(hx + sd * .105 - .06, hy, .12, .12); } }
  if (!sil && o.hair) o.hair(ctx, hx, hy, hr, lw, o);
  drawFace(ctx, hx, hy, hr, face, o, sil);
  if (!sil && o.headExtra) o.headExtra(ctx, hx, hy, hr, lw, o);
  ctx.restore(); ctx.restore();
}
function drawFace(ctx, hx, hy, hr, f, o, sil) {
  const turn = f.turn || 0, ex = .072, ey = hy - .005, er = f.eyeR || .042, look = f.look || [0, 0], kind = f.eyes || 'normal';
  if (sil) return;
  for (const side of [-1, 1]) {
    const x = hx + side * ex + turn * .06, y = ey, blink = clamp(f.blink || 0);
    const k = (f.eyesL && side < 0) ? f.eyesL : (f.eyesR && side > 0) ? f.eyesR : kind;
    ctx.lineWidth = .015; ctx.strokeStyle = INK; ctx.lineCap = 'round';
    if (k === 'squint') { ctx.beginPath(); ctx.moveTo(x - side * .035, y - .03); ctx.lineTo(x + side * .03, y); ctx.lineTo(x - side * .035, y + .03); ctx.stroke(); continue; }
    if (k === 'happy' || k === 'soft') {   // closed, curved up; 'soft' is gentler with lashes
      ctx.beginPath(); ctx.arc(x, y + (k === 'soft' ? .022 : .015), k === 'soft' ? .03 : .032, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      if (o.lashes) { const a = side > 0 ? Math.PI * 1.88 : Math.PI * 1.12; const px = x + Math.cos(a) * .03, py = y + .022 + Math.sin(a) * .03; line(ctx, px, py, px + side * .014, py - .012, .009); }
      continue;
    }
    if (k === 'shy') {                    // looking down, lids half down
      const r = er * .95; ellipse(ctx, x, y + .006, r, r * .62); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = .012; ctx.stroke();
      ctx.save(); ellipse(ctx, x, y + .006, r, r * .62); ctx.clip(); circle(ctx, x + look[0] * r * .3, y + r * .28, r * .44); ctx.fillStyle = INK; ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.moveTo(x - r * 1.05, y - .004); ctx.quadraticCurveTo(x, y - r * .5, x + r * 1.05, y - .004); ctx.lineWidth = .016; ctx.stroke();
      if (o.lashes) line(ctx, x + side * r, y - .006, x + side * (r + .014), y - .016, .009);
      continue;
    }
    if (k === 'x') { line(ctx, x - .03, y - .03, x + .03, y + .03, .018); line(ctx, x + .03, y - .03, x - .03, y + .03, .018); continue; }
    const r = k === 'wide' ? er * 1.25 : er, pr = k === 'wide' ? r * .32 : (f.pupil || .46) * r;
    const lids = clamp(Math.max(blink, f.lids || 0));
    ctx.save();
    ellipse(ctx, x, y, r, r * (1 - blink * .92)); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = .013; ctx.strokeStyle = INK; ctx.stroke();
    ellipse(ctx, x, y, r, r * (1 - blink * .92)); ctx.clip();
    const px = x + look[0] * r * .45, py = y + look[1] * r * .45;
    circle(ctx, px, py, pr); ctx.fillStyle = INK; ctx.fill();
    if (pr > .012) { circle(ctx, px - pr * .35, py - pr * .35, pr * .3 * (1 + (f.tear || 0) * .6)); ctx.fillStyle = '#fff'; ctx.fill(); }
    if (f.tear) { ctx.fillStyle = `rgba(150,210,255,${.5 * f.tear})`; ctx.fillRect(x - r, y + r * .35, r * 2, r); circle(ctx, px + pr * .3, py + pr * .4, pr * .16); ctx.fillStyle = '#fff'; ctx.fill(); }
    if (lids > .02 && blink < .9) { ctx.fillStyle = HEAD; ctx.fillRect(x - r - .01, y - r - .01, r * 2 + .02, (r * 2 + .01) * lids * .55); line(ctx, x - r, y - r + (r * 2) * lids * .55 - .004, x + r, y - r + (r * 2) * lids * .55 - .004, .013); }
    if (k === 'smug' || k === 'half') { ctx.fillStyle = HEAD; ctx.fillRect(x - r - .01, y - r - .01, r * 2 + .02, r * (k === 'half' ? .9 : 1.05)); line(ctx, x - r, y - r * (k === 'half' ? .1 : -.05), x + r, y - r * (k === 'half' ? .1 : -.05), .014); }
    ctx.restore();
    if (o.lashes && blink < .6) { const a0 = side > 0 ? -.35 : Math.PI + .35; const lx = x + Math.cos(a0) * r, ly = y + Math.sin(a0) * r; line(ctx, lx, ly, lx + side * .016, ly - .012, .009); line(ctx, lx - side * .004, ly - .008, lx + side * .008, ly - .022, .008); }
    if (f.tear > .5) { ctx.beginPath(); ctx.moveTo(x + side * r * .4, y + r * .9); ctx.quadraticCurveTo(x + side * r * .55, y + r * 1.4, x + side * r * .4, y + r * 1.6); ctx.lineWidth = .01; ctx.strokeStyle = 'rgba(120,190,240,.85)'; ctx.stroke(); ctx.strokeStyle = INK; }
  }
  if (f.brow !== false) {
    for (const side of [-1, 1]) {
      const x = hx + side * ex + turn * .06;
      const ba = side < 0 ? (f.browL ?? f.browAng ?? 0) : (f.browR ?? f.browAng ?? 0);
      const up = (side < 0 ? (f.browUpL ?? f.browUp ?? 0) : (f.browUpR ?? f.browUp ?? 0)) + ((f.browOne && side === f.browOne) ? 1 : 0);
      const by = ey - .07 - up * .03;
      ctx.save(); ctx.translate(x, by); ctx.rotate(side * ba);
      ctx.beginPath(); ctx.moveTo(-.03, .006); ctx.quadraticCurveTo(0, -.012, .03, .006); ctx.lineWidth = o.lashes ? .012 : .014; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
    }
  }
  const mx = hx + turn * .06, my = hy + .085, m = f.mouth || 'smile';
  ctx.lineWidth = .014; ctx.strokeStyle = INK; ctx.lineCap = 'round';
  const lip = o.lip || '#c8505a';
  if (m === 'smile') { ctx.beginPath(); ctx.arc(mx, my - .04, .045, .5, Math.PI - .5); ctx.stroke(); }
  else if (m === 'soft') { ctx.beginPath(); ctx.arc(mx, my - .028, .032, .55, Math.PI - .55); ctx.stroke(); }
  else if (m === 'shy') { ctx.beginPath(); ctx.moveTo(mx - .028, my - .002); ctx.quadraticCurveTo(mx - .012, my + .01, mx, my + .002); ctx.quadraticCurveTo(mx + .012, my + .01, mx + .028, my - .004); ctx.stroke(); }
  else if (m === 'flat') { line(ctx, mx - .03, my, mx + .03, my, .014); }
  else if (m === 'frown') { ctx.beginPath(); ctx.arc(mx, my + .04, .04, Math.PI + .6, -.6); ctx.stroke(); }
  else if (m === 'wobble') { ctx.beginPath(); ctx.moveTo(mx - .032, my + .008); for (let i = 1; i <= 6; i++) ctx.lineTo(mx - .032 + i * .0107, my + .008 - Math.abs(Math.sin(i * 1.7)) * .007 - (i > 1 && i < 6 ? .006 : 0)); ctx.stroke(); }
  else if (m === 'smirk') { ctx.beginPath(); ctx.moveTo(mx - .035, my + .005); ctx.quadraticCurveTo(mx + .01, my + .02, mx + .045, my - .02); ctx.stroke(); }
  else if (m === 'pout') { ellipse(ctx, mx, my + .004, .016, .012); fillStroke(ctx, lip, .011); }
  else if (m === 'o') { ellipse(ctx, mx, my + .005, .02, .026); fillStroke(ctx, '#5a1e24', .012); }
  else if (m === 'talk' || m === 'laugh' || m === 'bigSmile') {
    const op = m === 'talk' ? clamp(f.open ?? .5) : m === 'laugh' ? .9 : .55, w = m === 'talk' ? .034 + op * .01 : .05, h = .008 + op * .042;
    const mp = () => { ctx.beginPath(); ctx.moveTo(mx - w, my - .006); ctx.quadraticCurveTo(mx, my + (m === 'talk' ? -.002 : .004), mx + w, my - .006); ctx.quadraticCurveTo(mx + w * .7, my + h, mx, my + h * 1.05); ctx.quadraticCurveTo(mx - w * .7, my + h, mx - w, my - .006); ctx.closePath(); };
    mp(); ctx.fillStyle = '#6e2430'; ctx.fill(); ctx.save(); mp(); ctx.clip();
    if (m !== 'talk' || op > .45) { ctx.fillStyle = '#fff'; ctx.fillRect(mx - w, my - .02, w * 2, .02 + h * .18); }
    ellipse(ctx, mx, my + h * 1.0, w * .55, h * .42); ctx.fillStyle = '#e07a84'; ctx.fill(); ctx.restore();
    mp(); ctx.lineWidth = .012; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
  }
  else if (m === 'grin') {
    const w = .058, h = .042;
    const mp = () => { ctx.beginPath(); ctx.moveTo(mx - w, my - .015); ctx.quadraticCurveTo(mx, my - .005, mx + w, my - .015); ctx.quadraticCurveTo(mx + w * .8, my + h * 1.5, mx, my + h * 1.3); ctx.quadraticCurveTo(mx - w * .8, my + h * 1.5, mx - w, my - .015); ctx.closePath(); };
    mp(); ctx.fillStyle = '#7a2630'; ctx.fill(); ctx.save(); mp(); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(mx - w, my - .03, w * 2, .03); ellipse(ctx, mx, my + h * 1.25, w * .5, h * .45); ctx.fillStyle = '#e8707a'; ctx.fill(); ctx.restore();
    mp(); ctx.lineWidth = .013; ctx.strokeStyle = INK; ctx.stroke();
  }
}

// ---- motion helpers ----
const backSoft = t => { const c1 = 1.15, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };   // gentle overshoot
function mixArm(a, b, k) {
  if (a.ik && b.ik) return { ik: [lerp(a.ik[0], b.ik[0], k), lerp(a.ik[1], b.ik[1], k)], bend: b.bend || a.bend || 1 };
  const A = a.ik ? null : a, B = b.ik ? null : b;
  if (A && B) return [lerp(A[0], B[0], k), lerp(A[1], B[1], k)];
  return k < .5 ? a : b;
}
// keyframed body pose: keys = [[time, {arms:{L,R}, hands:{L,R}, headTilt, lean, face}], ...]; eases with a little overshoot
function poseAt(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, A] = keys[i], [t1, B] = keys[i + 1];
    if (t <= t1) {
      const u = clamp((t - t0) / Math.max(.001, t1 - t0)), k = (B.ease || backSoft)(u);
      const out = Object.assign({}, A, B);
      if (A.arms && B.arms) out.arms = { L: mixArm(A.arms.L, B.arms.L, k), R: mixArm(A.arms.R, B.arms.R, k) };
      out.headTilt = lerp(A.headTilt || 0, B.headTilt || 0, k); out.lean = lerp(A.lean || 0, B.lean || 0, k);
      out.hands = u < .5 ? (A.hands || B.hands) : (B.hands || A.hands); out.face = u < .5 ? (A.face || B.face) : (B.face || A.face);
      return out;
    }
  }
  return keys[keys.length - 1][1];
}
// natural talking gestures: forearms come up and beat with the phrase; energy 0..1
function talkArms(t, energy = .6, seed = 0) {
  const n = (f, p) => Math.sin(t * f + p + seed) * .6 + Math.sin(t * f * 1.73 + p * 2 + seed) * .4;
  const beatR = Math.max(0, n(2.1, 0)), beatL = Math.max(0, n(1.7, 2));
  return {
    arms: { L: [.3 + energy * (.35 + .3 * beatL), -(.25 + energy * (1.1 + .4 * n(1.3, 1)))], R: [.3 + energy * (.45 + .45 * beatR), -(.25 + energy * (1.25 + .45 * n(1.1, 3)))] },
    hands: { L: beatL > .35 ? 'open' : 'relaxed', R: beatR > .25 ? 'open' : 'relaxed' },
  };
}
function talkMouth(t, base = 'soft', seed = 0) {   // lip flap for a character who is speaking
  const v = Math.abs(Math.sin(t * 9.5 + seed)) * .7 + Math.abs(Math.sin(t * 5.3 + seed * 2)) * .3;
  return v > .32 ? { mouth: 'talk', open: v } : { mouth: base };
}
// idle sway so a standing person is never frozen
const idleArms = (t, seed = 0) => ({ L: [.24 + .03 * Math.sin(t * 1.1 + seed), -.16 - .03 * Math.sin(t * 1.3 + seed)], R: [.24 + .03 * Math.sin(t * 1.2 + seed + 1), -.16 - .03 * Math.sin(t * 1.4 + seed)] });

// ---- the women of this story ----
function longHairBack(col) {   // the hair mass falling behind the shoulders
  return (ctx, hx, hy, hr, lw) => {
    ctx.beginPath(); ctx.moveTo(hx - hr * 1.02, hy - hr * .1);
    ctx.bezierCurveTo(hx - hr * 1.18, hy + hr * .9, hx - hr * 1.0, hy + hr * 1.75, hx - hr * .55, hy + hr * 2.05);
    ctx.quadraticCurveTo(hx, hy + hr * 2.2, hx + hr * .55, hy + hr * 2.05);
    ctx.bezierCurveTo(hx + hr * 1.0, hy + hr * 1.75, hx + hr * 1.18, hy + hr * .9, hx + hr * 1.02, hy - hr * .1); ctx.closePath();
    fillStroke(ctx, col, lw);
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = .008;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(hx + i * hr * .3, hy + hr * .3); ctx.quadraticCurveTo(hx + i * hr * .36, hy + hr * 1.2, hx + i * hr * .28, hy + hr * 1.95); ctx.stroke(); }
    ctx.restore();
  };
}
function sideFringe(col) {   // a cap of hair with a soft side-swept fringe and a parting
  return (ctx, hx, hy, hr, lw) => {
    ctx.beginPath(); ctx.arc(hx, hy, hr + .012, Math.PI * 1.02, Math.PI * 1.98);
    ctx.quadraticCurveTo(hx + hr * 1.02, hy - hr * .05, hx + hr * .9, hy + hr * .25);
    ctx.quadraticCurveTo(hx + hr * .72, hy - hr * .32, hx + hr * .18, hy - hr * .5);
    ctx.quadraticCurveTo(hx - hr * .45, hy - hr * .55, hx - hr * .9, hy - hr * .1);
    ctx.quadraticCurveTo(hx - hr * 1.0, hy + hr * .15, hx - hr * .98, hy + hr * .32); ctx.closePath();
    fillStroke(ctx, col, lw);
    ctx.beginPath(); ctx.moveTo(hx + hr * .2, hy - hr * 1.0); ctx.quadraticCurveTo(hx + hr * .25, hy - hr * .75, hx + hr * .18, hy - hr * .52); ctx.lineWidth = .008; ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(hx - hr * .4, hy - hr * .78, hr * .22, hr * .06, -.4, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fill();
  };
}
function kurti(body, pattern, dupatta, legCol) {   // an A-line kurti to the knee, block print dots, a dupatta over one shoulder
  return (ctx, legP, lw, o) => {
    const top = -.6, hem = -.15, tw = (o.tw || .25) / 2;
    const shape = () => { ctx.beginPath(); ctx.moveTo(-tw, top + .03); ctx.quadraticCurveTo(-tw - .005, -.4, -tw - .06, hem); ctx.quadraticCurveTo(0, hem + .025, tw + .06, hem); ctx.quadraticCurveTo(tw + .005, -.4, tw, top + .03); ctx.quadraticCurveTo(0, top - .03, -tw, top + .03); ctx.closePath(); };
    shape(); ctx.fillStyle = body; ctx.fill();
    ctx.save(); shape(); ctx.clip(); ctx.fillStyle = pattern;
    for (let r = 0; r < 9; r++) for (let c = -4; c <= 4; c++) { circle(ctx, c * .045 + (r % 2) * .022, top + .05 + r * .05, .008); ctx.fill(); }
    ctx.fillStyle = pattern; ctx.fillRect(-.2, hem - .025, .4, .016);
    ctx.fillStyle = 'rgba(30,10,40,.16)'; ctx.fillRect(tw * .25, top, .2, .6);
    ctx.restore(); shape(); fillStroke(ctx, null, lw);
    // neckline
    ctx.beginPath(); ctx.moveTo(-.04, top); ctx.quadraticCurveTo(0, top + .05, .04, top); ctx.lineWidth = lw * .8; ctx.strokeStyle = INK; ctx.stroke();
    // dupatta: across the chest from the right shoulder, falling behind the left
    if (dupatta) {
      ctx.beginPath(); ctx.moveTo(tw - .01, top + .01); ctx.quadraticCurveTo(0, -.45, -tw - .02, -.38); ctx.lineTo(-tw - .04, -.33); ctx.quadraticCurveTo(0, -.38, tw + .02, top + .07); ctx.closePath();
      fillStroke(ctx, dupatta, lw * .8);
      ctx.beginPath(); ctx.moveTo(tw - .005, top + .02); ctx.quadraticCurveTo(tw + .05, -.42, tw + .03, -.25); ctx.lineTo(tw + .065, -.25); ctx.quadraticCurveTo(tw + .07, -.45, tw + .02, top + .01); ctx.closePath(); fillStroke(ctx, dupatta, lw * .8);
    }
  };
}
const NEHA = {
  cols: ['#2f8f8a', '#2f8f8a'], hat: 'none', belt: false, tw: .23, lashes: true, earrings: '#e2b23a', bangles: null, legCol: '#2b2d4a', shoeCol: '#b2496a',
  hairBack: longHairBack('#1f1a1e'), hair: sideFringe('#1f1a1e'),
  headExtra: (ctx, hx, hy, hr) => { circle(ctx, hx, hy - hr * .42, .011); ctx.fillStyle = '#b8203a'; ctx.fill(); },
  outfit: kurti('#2f8f8a', '#f4d27a', '#f08a5d'), sleeve: .55, seed: 3,
};
function bunGajra(col) {   // a low bun with a ring of white jasmine (gajra)
  return (ctx, hx, hy, hr, lw) => {
    circle(ctx, hx + hr * .62, hy - hr * .5, hr * .4); fillStroke(ctx, col, lw);
    for (let i = 0; i < 9; i++) { const a = -1.4 + i * .36; circle(ctx, hx + hr * .62 + Math.cos(a) * hr * .44, hy - hr * .5 + Math.sin(a) * hr * .44, .016); fillStroke(ctx, '#ffffff', .006); }
  };
}
function greyCap(col, streak) {   // hair parted in the middle, a grey streak
  return (ctx, hx, hy, hr, lw) => {
    ctx.beginPath(); ctx.arc(hx, hy, hr + .01, Math.PI * 1.04, Math.PI * 1.96);
    ctx.quadraticCurveTo(hx + hr * .95, hy - hr * .25, hx + hr * .92, hy + hr * .1);
    ctx.quadraticCurveTo(hx + hr * .6, hy - hr * .45, hx, hy - hr * .62);
    ctx.quadraticCurveTo(hx - hr * .6, hy - hr * .45, hx - hr * .92, hy + hr * .1);
    ctx.quadraticCurveTo(hx - hr * .95, hy - hr * .25, hx - hr * .99, hy - hr * .15); ctx.closePath(); fillStroke(ctx, col, lw);
    ctx.beginPath(); ctx.moveTo(hx, hy - hr * 1.0); ctx.lineTo(hx, hy - hr * .62); ctx.lineWidth = .012; ctx.strokeStyle = '#c63a3a'; ctx.stroke();   // sindoor in the parting
    ctx.beginPath(); ctx.moveTo(hx - hr * .5, hy - hr * .9); ctx.quadraticCurveTo(hx - hr * .75, hy - hr * .55, hx - hr * .85, hy - hr * .05); ctx.lineWidth = .016; ctx.strokeStyle = streak; ctx.stroke();
  };
}
const AUNTY = {
  cols: ['#8a2a3a', '#8a2a3a'], hat: 'none', belt: false, tw: .29, earrings: '#e2b23a', bangles: '#d4a020', seed: 7,
  hair: greyCap('#3a3236', '#b9b4b0'), behindHead: bunGajra('#3a3236'),
  headExtra: (ctx, hx, hy, hr, lw, o) => {
    circle(ctx, hx, hy - hr * .42, .02); ctx.fillStyle = '#c0182a'; ctx.fill();          // a round red bindi
    if (o.specs !== false) {                                                               // reading glasses
      for (const sd of [-1, 1]) { ctx.beginPath(); ctx.roundRect(hx + sd * .072 - .05, hy - .045, .1, .075, .03); ctx.lineWidth = .011; ctx.strokeStyle = '#5a3a2a'; ctx.stroke(); }
      line(ctx, hx - .022, hy - .02, hx + .022, hy - .02, .009, '#5a3a2a');
    }
  },
  outfit: makeSaree('#a8324a', '#e2b23a', '#8a2a3a', '#7a1f30'),
};
const AUNTY_DAUGHTER = { cols: ['#e07a2f', '#e07a2f'], hat: 'none', belt: false, tw: .23, lashes: true, earrings: '#e2b23a', hairBack: longHairBack('#2a2024'), hair: sideFringe('#2a2024'), outfit: kurti('#e07a2f', '#ffffff', null), sleeve: .5 };
