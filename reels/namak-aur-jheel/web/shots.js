// ---------- shots: "नमक और झील" — a disciple who complains of everything; a glass of salt water; a fistful of salt in a great lake ----------
// Every shot: setMood → camera rig → draw3D → people (lit by the scene) → foreground → grade.

// ---- timing helpers ----
const LEAD = .12;
const ST = i => (i === 0 ? 0 : SENT[i][0] - LEAD);
const SHOTS = [];
const shotAt = (start, end, tr, draw) => SHOTS.push({ start, end, tr, draw: (ctx, lt, t) => { DOF = null; draw(ctx, lt, t); } });
const L3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const add3 = (a, d) => [a[0] + d[0], a[1] + d[1], a[2] + (d[2] || 0)];
const bump = (t, a, b, f = .25) => clamp((t - a) / f) * (1 - clamp((t - b) / f));
const KE = (lt, a, b) => ease(clamp((lt - a) / (b - a)));
const KS = (lt, a, b) => { const u = clamp((lt - a) / (b - a)); return u * u * u * (u * (u * 6 - 15) + 10); };
let _T = 0;

// ---- the camera: eased moves, a breathing hand-held drift, a lazy follow, a little roll when it swings, a jolt on impacts ----
const HAND = (t, a, sd = 0) => [
  a * (Math.sin(t * .83 + sd) * .55 + Math.sin(t * 2.1 + sd * 1.7) * .3 + Math.sin(t * 4.9 + sd * 2.3) * .15),
  a * .7 * (Math.sin(t * 1.07 + sd + 2) * .55 + Math.sin(t * 2.7 + sd) * .3 + Math.sin(t * 5.3 + sd * 1.1) * .15),
  a * (Math.sin(t * .61 + sd + 4) * .6 + Math.sin(t * 1.9 + sd * 3) * .4)];
function rig(t, A, B, k, o = {}) {
  const a = o.hand ?? .014, h = HAND(t, a, o.seed || 0), hl = HAND(t + 11, a * 1.8, (o.seed || 0) + 5);
  const sh = o.shake || 0, j = sh ? [Math.sin(t * 61) * sh, Math.sin(t * 47 + 1) * sh * .8, Math.sin(t * 53 + 2) * sh * .5] : [0, 0, 0];
  const p = L3(A[0], B[0], k), l = L3(A[1], B[1], k), f = lerp(A[2], B[2], k);
  const swing = (o.roll || 0) + h[0] * .5 + (o.bank || 0) * Math.sin(k * Math.PI) + j[0] * .3;
  cam3(add3(add3(p, h), j), add3(o.look || l, hl), f + Math.sin(t * .4) * .25, swing);
}
function rigPath(t, keys, u, o = {}) {   // through several [pos, look, fov] keys; u 0..1 along them, smootherstep inside each leg
  const n = keys.length - 1, x = clamp(u) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, k = f * f * f * (f * (f * 6 - 15) + 10);
  rig(t, keys[i], keys[i + 1], k, o);
}
const lag = (t, fn, d = .3) => L3(fn(t - d), fn(t), .35);

// ---- grading ----
function grade(ctx, k = 1, col = 'rgba(6,10,26,') {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createRadialGradient(540, 900, 360, 540, 960, 1150); g.addColorStop(0, col + '0)'); g.addColorStop(1, col + (.62 * k) + ')');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
function tint(ctx, col, a) { if (a <= 0) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = col; ctx.globalAlpha = a; ctx.fillRect(0, 0, W, H); ctx.restore(); }
function bars(ctx) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 70); ctx.fillRect(0, H - 70, W, 70); ctx.restore(); }
function fadeIO(ctx, lt, dur, fin = .35, fout = 0, col = '0,0,0') {
  const a = Math.max(fin ? 1 - clamp(lt / fin) : 0, fout ? clamp((lt - (dur - fout)) / fout) : 0);
  if (a > 0) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(${col},${a})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
}
function flashFrame(ctx, fl) { if (fl <= .05) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = `rgba(150,170,230,${Math.min(.45, fl * .3)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
const GRAIN = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), id = g.createImageData(256, 256), R = rng(77); for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (R() - .5) * 200; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); return c; })();
function grain(ctx, a = .07) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = a; const f = Math.floor(_T * 30), ox = (f * 97) % 256, oy = (f * 61) % 256; for (let x = -ox; x < W; x += 256) for (let y = -oy; y < H; y += 256) ctx.drawImage(GRAIN, x, y); ctx.restore(); }

// ---- faces ----
const blinkAt = (t, sd = 0) => { const per = 2.9 + (sd % 3) * .8, ph = ((t + sd * 1.37) % per + per) % per; return ph < .14 ? Math.sin(ph / .14 * Math.PI) : 0; };
const FACE = (t, sd, f) => Object.assign({ blink: blinkAt(t, sd) }, f);
const TALK = (t, f, sd = 0) => Object.assign({}, f, talkMouth(t, f.mouth || 'soft', sd));
const SAD = { eyes: 'normal', mouth: 'frown', look: [0, .6], browAng: .32 };
const WORRY = { eyes: 'normal', mouth: 'flat', browAng: .28, browUp: .35 };
const STERN = { eyes: 'normal', mouth: 'flat', browAng: -.3 };
const GRUMP = { eyes: 'normal', mouth: 'frown', browAng: -.36 };
const CAUGHT = { eyes: 'wide', mouth: 'o', browUp: .9, browAng: -.1 };
const RELIEF = { eyes: 'normal', mouth: 'soft', browAng: .12, browUp: .25 };
const KIND = { eyes: 'normal', mouth: 'soft', browAng: .22, browUp: .3 };
const HAPPY = { eyes: 'happy', mouth: 'smile' };
const LAUGH = { eyes: 'happy', mouth: 'laugh' };
const CRY = { eyes: 'normal', mouth: 'wobble', browAng: .42, browUp: .35, tear: 1, look: [0, .5] };
const ASLEEP = { blink: 1, mouth: 'soft' };
const ikA = (x, y, bend) => ({ ik: [x, y], bend });
const look = (f, l) => Object.assign({}, f, { look: l });

// ---- people on paths ----
function track(t, keys) {
  if (t <= keys[0][0]) return { p: keys[0][1], v: [0, 0, 0], dist: 0 };
  let dist = 0;
  for (let i = 0; i < keys.length - 1; i++) { const [ta, a] = keys[i], [tb, b] = keys[i + 1], seg = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (t < tb) { const u = (t - ta) / (tb - ta); return { p: L3(a, b, u), v: [b[0] - a[0], 0, b[2] - a[2]], dist: dist + seg * u }; }
    dist += seg; }
  return { p: keys[keys.length - 1][1], v: [0, 0, 0], dist };
}
function speedAt(t, keys) { const a = track(t - .25, keys).p, b = track(t + .25, keys).p; return Math.hypot(b[0] - a[0], b[2] - a[2]) / .5; }
function walker(ctx, preset, keys, hM, t, o = {}, lit) {
  const tr = track(t, keys), w = clamp(speedAt(t, keys) / .9);
  if (behindCam(tr.p, hM)) return null;
  let flip = o.flip;
  if (flip == null) { let vv = tr.v; if (!vv[0] && !vv[2]) vv = track(t - .3, keys).v; if (!vv[0] && !vv[2]) vv = [1, 0, 0]; const a = scr(tr.p), b = scr(add3(tr.p, [vv[0] * .05, 0, vv[2] * .05])); flip = (b[0] - a[0]) < 0 ? -1 : 1; }
  const S0 = 560, g = gait(tr.dist * S0 / hM, S0, { weight: w });
  const opts = Object.assign({ legs: g.legs, arms: g.arms, bob: g.bob, lean: g.lean, headTilt: g.headTilt, sway: .25 + w * .8 }, o);
  opts.flip = flip; if (o.armsFn) opts.arms = o.armsFn(g.arms, w);
  const L = typeof lit === 'function' ? lit(tr.p) : lit;
  const r = stick3D(ctx, preset, tr.p, hM, Object.assign({ t: _T }, opts), L); r._p = tr.p; return r;
}
function behindCam(p, hM) { const f = scr(p), h = scr([p[0], p[1] + hM, p[2]]); return f[2] > 1 || h[2] > 1 || f[1] - h[1] < 2; }
const who = (ctx, preset, p, hM, o, lit) => behindCam(p, hM) ? null : stick3D(ctx, preset, p, hM, Object.assign({ t: _T }, o), lit);
// someone lying down, seen from above: feet and the top of the head are world points on the mattress
function lieDown(ctx, preset, headW, feetW, o, lit) {
  const f = scr(feetW), h = scr(headW), dx = h[0] - f[0], dy = h[1] - f[1], len = Math.hypot(dx, dy); if (len < 4 || f[2] > 1) return;
  const s = len / .955, ang = Math.atan2(dx, -dy), opts = C2(preset, Object.assign({ t: _T, shadow: false }, o, { x: 0, y: 0, s, lean: 0, flip: 1 }));
  litDraw(ctx, c => { c.save(); c.translate(f[0], f[1]); c.rotate(ang); drawStick(c, opts); c.restore(); }, lit, (f[0] + h[0]) / 2, (f[1] + h[1]) / 2, s);
}
// water running off someone soaked: drops falling from the head, shoulders and hands
function drips(ctx, opts, t, n = 10, a = .8) { if (!opts) return; const s = opts.s, x0 = opts.x, y0 = opts.y; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < n; i++) { const u = (i + .5) / n, ph = (t * (1.6 + (i % 3) * .4) + i * .37) % 1, x = x0 + (u - .5) * .42 * s, y = y0 - (.95 - (i % 4) * .14) * s + ph * .45 * s;
    ctx.beginPath(); ctx.ellipse(x, y, s * .006, s * .016, 0, 0, TAU); ctx.fillStyle = `rgba(200,220,255,${a * (1 - ph)})`; ctx.fill(); } ctx.restore(); }

// ---- drawing order and the 3D foreground ----
const depth = p => _v.set(p[0], p[1], p[2]).applyMatrix4(CAM3.matrixWorldInverse).z;
function drawAll(list) { list.filter(Boolean).sort((a, b) => depth(a[0]) - depth(b[0])).forEach(e => e[1]()); }
function fgPass(ctx, list) { if (!list || !list.length) return; fgSet(list); drawLayer3D(ctx, FG); fgSet([]); }
const camZ = () => CAM3.position.z;
// ---- effects ----
function bokeh(ctx, t, n = 7, seed = 1, a = .5, cols = ['255,190,110', '255,150,80', '255,224,170']) { const R = rng(seed); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) { const x0 = R() < .5 ? R() * 240 : W - R() * 240, y0 = 200 + R() * (H - 400), r = 50 + R() * 100, c = cols[i % cols.length];
    const x = x0 + Math.sin(t * .3 + i) * 34, y = y0 + Math.cos(t * .25 + i * 2) * 22, g = ctx.createRadialGradient(x, y, r * .55, x, y, r);
    g.addColorStop(0, `rgba(${c},${a * .3})`); g.addColorStop(.85, `rgba(${c},${a * .48})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  ctx.restore(); }
function moths(ctx, t, pW, n = 6) { const c = scr(pW); if (c[2] > 1) return; const d = scr([pW[0], pW[1] + .3, pW[2]]), s = Math.abs(c[1] - d[1]); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = 'rgba(255,232,196,.85)';
  for (let i = 0; i < n; i++) { const a = t * (2 + i * .37) + i * 1.7, r = s * (.45 + .35 * Math.sin(t * 1.3 + i)), x = c[0] + Math.cos(a) * r, y = c[1] + Math.sin(a * 1.3) * r * .6;
    ctx.beginPath(); ctx.ellipse(x, y, Math.max(2, s * .035), Math.max(1.2, s * .02) * (.4 + .6 * Math.abs(Math.sin(t * 40 + i))), a, 0, TAU); ctx.fill(); } ctx.restore(); }
function finish(ctx, k = 1, col, tc = '#2a4a7a', ta = .2) { grade(ctx, k, col); tint(ctx, tc, ta); grain(ctx); bars(ctx); }
function crowdPass(ctx, items, lit, o = {}) {
  const list = items.map(it => [camDist(it[1]), it]).filter(e => e[0] > (o.near ?? 1.7)).sort((a, b) => b[0] - a[0]); if (!list.length) return;
  pb2.setTransform(1, 0, 0, 1, 0, 0); pb2.clearRect(0, 0, W, H);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const [d, [pr, p, hM, oo]] of list) { const f = scr(p), h = scr([p[0], p[1] + hM, p[2]]); if (f[2] > 1 || h[2] > 1) continue; const s = (f[1] - h[1]) / .96; if (s < 3) continue;
    if (!oo.seated) { ctx.filter = `blur(${Math.max(2, s * .02)}px)`; ctx.fillStyle = 'rgba(0,0,6,.36)'; ctx.beginPath(); ctx.ellipse(f[0], f[1], s * .16, s * .03, 0, 0, TAU); ctx.fill(); }
    drawStick(pb2, C2(pr, Object.assign({ t: _T }, oo, { x: f[0], y: f[1], s, shadow: false }))); }
  ctx.restore();
  pbx.setTransform(1, 0, 0, 1, 0, 0); pbx.globalCompositeOperation = 'source-over'; pbx.clearRect(0, 0, W, H); pbx.drawImage(PB2, 0, 0);
  shadeLayer(W / 2, H * .5, H * .7, Object.assign({ tex: .2, ao: 0 }, lit, { amb: o.amb || lit.amb }));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const bl = o.blur ?? 1.4; ctx.filter = `blur(${bl}px) saturate(${o.sat ?? .85}) brightness(${o.dim ?? .9})`; ctx.drawImage(PB, 0, 0); ctx.restore();
}
function sepia(ctx, k = 1) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'color'; ctx.fillStyle = `rgba(160,118,70,${.7 * k})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(255,220,160,${.4 * k})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
function softEdges(ctx, r = 14) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const g = ctx.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .62); g.addColorStop(0, 'rgba(255,240,210,0)'); g.addColorStop(1, 'rgba(255,240,210,.35)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }
// dust drifting in the window's light
function dust(ctx, t, n = 50, seed = 3, a = .5, box = [140, 300, 940, 1300]) { const R = rng(seed); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) { const x = box[0] + ((R() * (box[2] - box[0]) + t * (6 + R() * 10)) % (box[2] - box[0])), y = box[1] + ((R() * (box[3] - box[1]) + Math.sin(t * .4 + i) * 30 - t * (3 + R() * 6)) % (box[3] - box[1]) + (box[3] - box[1])) % (box[3] - box[1]), r = 1.2 + R() * 2.4;
    ctx.fillStyle = `rgba(255,244,220,${a * (.3 + .7 * Math.abs(Math.sin(t * 1.3 + i)))})`; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); } ctx.restore(); }


// ---- people ----
const sitSide = (flip, o = {}) => Object.assign({ flip, legs: PROFILE_SIT, legLen: 1.55, shadow: false }, o);
const PALTHI = { L: [-1.3, 2.8], R: [1.3, -2.8] };
const sitD = (o = {}) => Object.assign({ legs: PALTHI, shadow: false }, o);
const palY = (seat, h) => seat - .3 / .96 * h - .03;
const HK = 1.76, HH = 1.6, HS2 = 1.7, HSC = 1.66, HC = 1.6, HG = 1.76;
const END = 63.7;
const SOFT = { eyes: 'normal', mouth: 'soft' };
const STERNK = { eyes: 'normal', mouth: 'flat', browAng: -.3 };
const ASK = { eyes: 'normal', mouth: 'talk', browAng: .1, browUp: .3 };
const DISPLEASED = { eyes: 'normal', mouth: 'frown', browAng: -.25 };
const SERENE = { eyes: 'soft', mouth: 'smile' };
const CALMH = { eyes: 'normal', mouth: 'soft', browAng: .1 };
const PAIN = { eyes: 'normal', mouth: 'wobble', browAng: .4, browUp: .3, lids: .3 };
const CRYF = { eyes: 'normal', mouth: 'wobble', browAng: .42, browUp: .35, tear: 1, look: [0, .5] };
const KINDK = { eyes: 'normal', mouth: 'soft', browAng: .25, browUp: .3 };
const WONDER = { eyes: 'wide', mouth: 'o', browUp: .6 };
const HAPPYF = { eyes: 'happy', mouth: 'smile' };

// ---- light on them, grades ----
const COURTP = (p, o = {}) => Object.assign({ amb: '#f0e2cc', key: [8, 5, p[2]], keyCol: 'rgba(255,226,170,.5)', shade: 'rgba(40,24,20,.32)', warm: [p[0], 2, p[2] - 3], warmR: 1100, warmCol: 'rgba(255,200,130,.14)' }, o);
const FORP = (p, o = {}) => Object.assign({ amb: '#e8ecd8', key: [p[0] - 6, 12, p[2] + 4], keyCol: 'rgba(255,245,205,.48)', shade: 'rgba(20,34,20,.34)' }, o);
const SUNP = (p, o = {}) => Object.assign({ amb: '#f2d4c4', key: add3(p, [16, 5, -9]), keyCol: 'rgba(255,170,90,.6)', shade: 'rgba(60,24,40,.4)' }, o);
const FIRE_P = [FX - .8, .6, 2.6];
const NIGHTP = (p, o = {}) => Object.assign({ amb: '#7080c0', key: FIRE_P, keyCol: 'rgba(255,160,70,.62)', shade: 'rgba(8,10,40,.5)', warm: FIRE_P, warmR: 1000, warmCol: 'rgba(255,140,50,.3)', rim: .25 }, o);
const DAWNP = (p, o = {}) => Object.assign({ amb: '#f4e2dc', key: add3(p, [30, 4, -40]), keyCol: 'rgba(255,200,140,.55)', shade: 'rgba(50,30,50,.34)' }, o);
const finCourt = (ctx, k = .55) => finish(ctx, k, 'rgba(30,18,8,', '#ffd8a0', .12);
const finFor = (ctx, k = .5) => finish(ctx, k, 'rgba(10,20,8,', '#e8ffd0', .08);
const finSunset = (ctx, k = .6) => finish(ctx, k, 'rgba(40,14,20,', '#ffb070', .16);
const finNight = (ctx, k = .75) => finish(ctx, k, 'rgba(2,4,20,', '#3a5aff', .14);
const finDawn = (ctx, k = .5) => finish(ctx, k, 'rgba(40,20,30,', '#ffd0b0', .12);

// ---- camera moves; a whip-pan smear at the big cuts; shafts; fireflies; embers ----
function orbit(t, c, r, h, a0, a1, k, fov, lookY, o = {}) { const a = lerp(a0, a1, k); cam3(add3(add3(c, [Math.sin(a) * r, h, Math.cos(a) * r]), HAND(t, o.hand ?? .01)), [c[0], c[1] + lookY, c[2]], fov + Math.sin(t * .4) * .25, o.roll || 0); }
function smear(ctx, amt) { if (amt <= .02) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); for (let i = 1; i <= 6; i++) { ctx.globalAlpha = .22; ctx.drawImage(ctx.canvas, amt * i * 26, 0); ctx.globalAlpha = .22; ctx.drawImage(ctx.canvas, -amt * i * 26, 0); } ctx.restore(); }
const whipOut = (ctx, lt, dur, d = .22) => smear(ctx, clamp((lt - (dur - d)) / d) ** 2);
const whipIn = (ctx, lt, d = .18) => smear(ctx, (1 - clamp(lt / d)) ** 2);
function godRays(ctx, t, a = .14, col = '255,248,210') { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen'; ctx.filter = 'blur(26px)';
  for (let i = 0; i < 5; i++) { const x = 120 + i * 210 + Math.sin(t * .3 + i) * 30; ctx.fillStyle = `rgba(${col},${a * (.6 + .4 * Math.sin(t * .7 + i * 2))})`; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 70, 0); ctx.lineTo(x - 160, H); ctx.lineTo(x - 300, H); ctx.closePath(); ctx.fill(); } ctx.restore(); }
function fireflies(ctx, t, n = 16, seed = 5, box = [60, 600, 1020, 1600]) { const R = rng(seed); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) { const x = box[0] + (R() * (box[2] - box[0]) + Math.sin(t * .5 + i) * 60), y = box[1] + (R() * (box[3] - box[1]) + Math.cos(t * .4 + i * 2) * 40), a = Math.max(0, Math.sin(t * (1.3 + R()) + i * 3)) ** 2;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 18); g.addColorStop(0, `rgba(220,255,140,${.9 * a})`); g.addColorStop(1, 'rgba(220,255,140,0)'); ctx.fillStyle = g; ctx.fillRect(x - 18, y - 18, 36, 36); } ctx.restore(); }
function embers(ctx, t, pW, n = 18) { const c = scr(pW); if (c[2] > 1) return; const d = scr([pW[0], pW[1] + 1, pW[2]]), s = Math.abs(c[1] - d[1]), R = rng(11); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) { const ph = (t * (.4 + R() * .4) + R()) % 1, x = c[0] + (R() - .5) * s * .4 + Math.sin(t * 3 + i) * s * .08 * ph, y = c[1] - ph * s * 1.6; ctx.fillStyle = `rgba(255,${150 + R() * 80},60,${(1 - ph) * .9})`; ctx.beginPath(); ctx.arc(x, y, 1.5 + R() * 2, 0, TAU); ctx.fill(); } ctx.restore(); }
function butterflies(ctx, t, n = 5, seed = 3) { const R = rng(seed); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < n; i++) { const x = 100 + R() * 880 + Math.sin(t * .7 + i * 2) * 120, y = 700 + R() * 700 + Math.sin(t * 1.3 + i) * 80, f = Math.abs(Math.sin(t * 14 + i)), c = ['#ffd84a', '#ff7ab0', '#8ad8ff', '#ffffff', '#ffa040'][i % 5];
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + sd * 9 * f, y, 9 * f + 1, 7, sd * .4, 0, TAU); ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = INK; ctx.stroke(); } } ctx.restore(); }
function birdsSky(ctx, t, n = 6) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.strokeStyle = 'rgba(40,40,60,.7)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const x = ((t * 60 + i * 170) % 1300) - 100, y = 260 + i * 40 + Math.sin(t + i) * 20, f = Math.sin(t * 8 + i) * 8; ctx.beginPath(); ctx.moveTo(x - 14, y - f); ctx.quadraticCurveTo(x - 6, y - 6, x, y); ctx.quadraticCurveTo(x + 6, y - 6, x + 14, y - f); ctx.stroke(); } ctx.restore(); }

// ======================= "नमक और झील": THE CAST =======================
const HM = 1.62, HSH = 1.6;
// Mohan: about twenty, head shaved but for the shikha, a sandal tilak, a yellow angavastram over a white dhoti, a janeu, a rudraksha mala
const MOHAN = Object.assign({}, CHANAKYA, { seed: 91,
  headExtra: (ctx, hx, hy, hr, lw) => { ctx.beginPath(); ctx.moveTo(hx, hy - hr * .7); ctx.lineTo(hx, hy - hr * .42); ctx.lineWidth = .018; ctx.strokeStyle = '#f2c860'; ctx.lineCap = 'round'; ctx.stroke(); circle(ctx, hx, hy - hr * .4, .009); ctx.fillStyle = '#c0182a'; ctx.fill(); },
  outfit: (ctx, legP, lw, o) => { CHANAKYA.outfit(ctx, legP, lw, Object.assign({}, o, { shawl: false })); stole('#f2cc2a', '#e8782a')(ctx, legP, lw, o); } });
// the other disciples: short hair or shikhas, white / ochre / green shawls
const shishya = (seed, hair, shawl, trim) => Object.assign({}, CHANAKYA, { seed, hair: hair || CHANAKYA.hair,
  headExtra: (ctx, hx, hy, hr) => { ctx.beginPath(); ctx.moveTo(hx, hy - hr * .66); ctx.lineTo(hx, hy - hr * .44); ctx.lineWidth = .016; ctx.strokeStyle = '#f2c860'; ctx.lineCap = 'round'; ctx.stroke(); },
  outfit: (ctx, legP, lw, o) => { CHANAKYA.outfit(ctx, legP, lw, Object.assign({}, o, { shawl: false })); stole(shawl, trim)(ctx, legP, lw, o); } });
const SH2 = shishya(92, hairCap('#1d1a1f'), '#f4f0e4', '#e8862a'), SH3 = shishya(93, null, '#d8782a', '#f2c84a'), SH4 = shishya(94, hairCap('#2a201a', true), '#4a9a5a', '#f2c84a');
const GURU = HERMIT;

// ---- props held in the hand (figure units; p = the hand) ----
// the glass: thick clear glass, water in it; o.salt 0..1 clouds it; o.stir swirls it
function glassProp(ctx, k, p, b, side, o) { if (k !== (o.glassHand || 'R')) return; const x = p[0] + (o.gdx || 0), y = p[1] + .005, hgt = .1, wt = .036, wb = .028, tilt = o.gtilt || 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt * side);
  const body = () => { ctx.beginPath(); ctx.moveTo(-wt, -hgt * .6); ctx.lineTo(-wb, hgt * .4); ctx.quadraticCurveTo(0, hgt * .46, wb, hgt * .4); ctx.lineTo(wt, -hgt * .6); ctx.closePath(); };
  body(); ctx.fillStyle = 'rgba(225,240,255,.35)'; ctx.fill();
  const lev = o.level ?? .7, wy = hgt * .4 - hgt * lev; ctx.save(); body(); ctx.clip();
  const s = o.salt || 0; ctx.fillStyle = `rgba(${lerp(140, 236, s)},${lerp(200, 236, s)},${lerp(250, 240, s)},${.75 + s * .15})`; ctx.fillRect(-.06, wy, .12, .2);
  if (o.stir) { ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = .004; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, wy + .02 + i * .018, .022 - i * .004, .006, 0, o.stir + i, o.stir + i + 3.6); ctx.stroke(); } }
  if (s > 0) { const R = rng(5); ctx.fillStyle = 'rgba(255,255,255,.95)'; for (let i = 0; i < 14 * s; i++) circle(ctx, (R() - .5) * .05, hgt * .38 - R() * .012, .0035), ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-wt * .6, -hgt * .55, .006, hgt * .85); ctx.restore();
  body(); ctx.lineWidth = .006; ctx.strokeStyle = INK; ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, -hgt * .6, wt, .008, 0, 0, TAU); ctx.lineWidth = .005; ctx.stroke(); ctx.restore(); }
// a leaf bowl (dona) with a heap of salt
function donaProp(ctx, k, p, b, side, o) { if (k !== (o.donaHand || 'L')) return; const x = p[0], y = p[1] - .015, tip = o.donaTip || 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(tip * side);
  if ((o.saltLeft ?? 1) > .05) { ctx.beginPath(); ctx.ellipse(0, -.012, .036 * (o.saltLeft ?? 1), .02 * (o.saltLeft ?? 1), 0, Math.PI, 0); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = .004; ctx.strokeStyle = 'rgba(120,130,150,.8)'; ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-.05, -.014); ctx.quadraticCurveTo(-.045, .03, 0, .032); ctx.quadraticCurveTo(.045, .03, .05, -.014); ctx.closePath(); fillStroke(ctx, '#4aa83a', .006);
  ctx.strokeStyle = 'rgba(20,80,20,.6)'; ctx.lineWidth = .003; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * .018, -.012); ctx.lineTo(i * .008, .028); ctx.stroke(); } ctx.restore(); }
// a fistful of salt showing between the fingers; open: a little heap on the palm
function saltFist(ctx, k, p, b, side, o) { if (k !== (o.saltHand || 'R') || !o.salty) return; const R = rng(3); ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(110,120,140,.8)'; ctx.lineWidth = .003;
  for (let i = 0; i < 7; i++) { circle(ctx, p[0] + .02 + (R() - .5) * .03, p[1] - .022 - R() * .008, .006); ctx.fill(); ctx.stroke(); } }
// the guru's staff
function dandaProp(ctx, k, p, b, side, o) { if (k !== (o.dandaHand || 'L')) return; ctx.beginPath(); ctx.moveTo(p[0] + .005, p[1] - .32); ctx.quadraticCurveTo(p[0] + .015, p[1] + .2, p[0], p[1] + .62); ctx.lineWidth = .022; ctx.strokeStyle = '#8a5a2a'; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineWidth = .006; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.arc(p[0] + .005, p[1] - .34, .018, 0, TAU); fillStroke(ctx, '#a06a3a', .006); }
// the aarti thali: a brass plate with a lit diya, flowers, a little kumkum
function thaliProp(ctx, k, p, b, side, o) { if (k !== 'R') return; const x = p[0] + .02, y = p[1] - .02, t = o.t || 0;
  ctx.beginPath(); ctx.ellipse(x, y, .085, .022, 0, 0, TAU); fillStroke(ctx, '#e8b030', .006); ctx.beginPath(); ctx.ellipse(x, y - .002, .065, .015, 0, 0, TAU); ctx.strokeStyle = 'rgba(140,90,10,.6)'; ctx.lineWidth = .003; ctx.stroke();
  for (let i = 0; i < 5; i++) { circle(ctx, x - .055 + i * .02, y - .006 + (i % 2) * .006, .008); ctx.fillStyle = i % 2 ? '#ff9a1a' : '#ffd23a'; ctx.fill(); }
  ctx.beginPath(); ctx.ellipse(x + .03, y - .01, .018, .008, 0, 0, Math.PI); fillStroke(ctx, '#c8643a', .004);
  const fl = 1 + .15 * Math.sin(t * 23); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x + .03, y - .03, 0, x + .03, y - .03, .06); g.addColorStop(0, 'rgba(255,200,90,.7)'); g.addColorStop(1, 'rgba(255,160,40,0)'); ctx.fillStyle = g; ctx.fillRect(x - .04, y - .1, .14, .14); ctx.restore();
  ctx.beginPath(); ctx.moveTo(x + .022, y - .012); ctx.quadraticCurveTo(x + .03, y - .045 * fl, x + .031, y - .05 * fl); ctx.quadraticCurveTo(x + .036, y - .03, x + .038, y - .012); ctx.closePath(); ctx.fillStyle = '#ffc840'; ctx.fill(); }
const mixP = (...fs) => (ctx, k, p, b, side) => fs.forEach(f => f(ctx, k, p, b, side));

// ---- 2D effects in screen space ----
const headAt = (opts, dy = .86, dx = .0) => [opts.x + (opts.flip || 1) * dx * opts.s, opts.y - dy * opts.s];
function saltGrains(ctx, a, b, t0, t1, t, n = 26, s = 6, arc = 0, seed = 4) {   // salt from a (screen) to b, falling over t0..t1, a little arc on the way
  if (t < t0 || t > t1 + .5) return; const R = rng(seed); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < n; i++) { const st = t0 + R() * (t1 - t0) * .7, u = (t - st) / (.35 + R() * .25); if (u < 0 || u > 1) continue; const x = lerp(a[0], b[0], u) + (R() - .5) * s * 6 * u, y = lerp(a[1], b[1], u * u) - arc * Math.sin(u * Math.PI) + (R() - .5) * s * 2;
    ctx.fillStyle = `rgba(255,255,255,${.95 - u * .2})`; ctx.beginPath(); ctx.arc(x, y, s * (.7 + R() * .6), 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(120,140,170,.6)'; ctx.lineWidth = 1; ctx.stroke(); }
  ctx.restore(); }
function spray(ctx, m, dir, t0, t, sc) {   // spat water: a fan of drops from the mouth
  const u = (t - t0) / .55; if (u < 0 || u > 1) return; const R = rng(9); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 22; i++) { const a = (R() - .5) * .9, v = (.5 + R()) * sc, x = m[0] + dir * Math.cos(a) * v * u * 1.6, y = m[1] + Math.sin(a) * v * u + 1.6 * sc * u * u, r = sc * (.012 + R() * .014) * (1 - u * .4);
    ctx.fillStyle = `rgba(170,215,255,${.9 * (1 - u)})`; ctx.beginPath(); ctx.ellipse(x, y, r * 1.3, r, a, 0, TAU); ctx.fill(); ctx.strokeStyle = `rgba(60,90,140,${.7 * (1 - u)})`; ctx.lineWidth = 1.2; ctx.stroke(); }
  ctx.restore(); }
function sweatDrops(ctx, h, t, sc, a = 1) { if (a <= 0) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 3; i++) { const ph = (t * .9 + i * .33) % 1, x = h[0] + (i - 1) * sc * .09 + (i === 1 ? sc * .07 : 0), y = h[1] - sc * .03 + ph * sc * .1;
    ctx.globalAlpha = a * (1 - ph * .6); ctx.beginPath(); ctx.moveTo(x, y - sc * .025); ctx.quadraticCurveTo(x + sc * .014, y, x, y + sc * .012); ctx.quadraticCurveTo(x - sc * .014, y, x, y - sc * .025); ctx.fillStyle = '#bfe4ff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#3a6a9a'; ctx.stroke(); }
  ctx.restore(); }
// a thought bubble near the head; kind 'ghar': his village home far away (a hut, a neem, a lamp at the door, smoke from the chulha)
function thought(ctx, h, side, a, sc, t) { if (a <= .01) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a;
  const cx = h[0] + side * sc * .3, cy = h[1] - sc * .4, r = sc * .2;
  for (const [k, rr] of [[.35, .025], [.6, .04]]) { ctx.beginPath(); ctx.arc(lerp(h[0] + side * sc * .08, cx, k), lerp(h[1] - sc * .1, cy, k), sc * rr, 0, TAU); ctx.fillStyle = '#fffdf6'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); }
  ctx.beginPath(); for (let i = 0; i < 9; i++) { const an = i / 9 * TAU; ctx.arc(cx + Math.cos(an) * r * 1.05, cy + Math.sin(an) * r * .78, r * .38, an - 1.4, an + 1.4); } ctx.closePath(); ctx.fillStyle = '#fffdf6'; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, r * 1.08, r * .82, 0, 0, TAU); ctx.clip(); const u = r / 100;
  const sky = ctx.createLinearGradient(0, cy - r, 0, cy + r); sky.addColorStop(0, '#ffcf9a'); sky.addColorStop(1, '#ffe8c0'); ctx.fillStyle = sky; ctx.fillRect(cx - r * 1.2, cy - r, r * 2.4, r * 2);
  ctx.fillStyle = '#8ac860'; ctx.fillRect(cx - r * 1.2, cy + 30 * u, r * 2.4, r);
  ctx.beginPath(); ctx.arc(cx + 55 * u, cy - 35 * u, 14 * u, 0, TAU); ctx.fillStyle = '#ffb040'; ctx.fill();
  ctx.fillStyle = '#c89a6a'; ctx.fillRect(cx - 45 * u, cy - 5 * u, 60 * u, 38 * u); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.strokeRect(cx - 45 * u, cy - 5 * u, 60 * u, 38 * u);
  ctx.beginPath(); ctx.moveTo(cx - 55 * u, cy - 3 * u); ctx.lineTo(cx - 15 * u, cy - 35 * u); ctx.lineTo(cx + 25 * u, cy - 3 * u); ctx.closePath(); ctx.fillStyle = '#e0b050'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3a2418'; ctx.fillRect(cx - 22 * u, cy + 8 * u, 14 * u, 25 * u); ctx.beginPath(); ctx.arc(cx - 2 * u, cy + 6 * u, 5 * u, 0, TAU); ctx.fillStyle = '#ffd040'; ctx.fill();
  ctx.strokeStyle = 'rgba(150,150,160,.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + 5 * u, cy - 25 * u); ctx.bezierCurveTo(cx + 15 * u, cy - 40 * u, cx - 5 * u, cy - 50 * u, cx + 10 * u + Math.sin(t * 2) * 3, cy - 65 * u); ctx.stroke();
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(cx + 38 * u, cy - 10 * u, 7 * u, 40 * u); ctx.beginPath(); ctx.arc(cx + 42 * u, cy - 18 * u, 20 * u, 0, TAU); ctx.fillStyle = '#3aa84a'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.restore(); ctx.restore(); }
function cupWater(ctx, opts, a) { if (a <= .02 || !opts._hands) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const s = opts.s, hl = opts._hands.L[2], hr = opts._hands.R[2], fl = opts.flip || 1;
  const toS = q => [opts.x + q[0] * s * fl, opts.y + q[1] * s], A = toS(hl), B = toS(hr), cx = (A[0] + B[0]) / 2, cy = (A[1] + B[1]) / 2;
  ctx.globalAlpha = a; ctx.beginPath(); ctx.ellipse(cx, cy - s * .012, s * .05, s * .016, 0, 0, TAU); ctx.fillStyle = 'rgba(150,210,255,.85)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(40,90,150,.8)'; ctx.stroke();
  for (let i = 0; i < 4; i++) { const ph = (_T * 1.7 + i * .27) % 1; ctx.beginPath(); ctx.ellipse(cx + (i - 1.5) * s * .025, cy + s * .02 + ph * s * .12, s * .005, s * .01, 0, 0, TAU); ctx.fillStyle = `rgba(170,220,255,${(1 - ph) * .9})`; ctx.fill(); }
  ctx.restore(); }

// ---- light on people ----
const LAKEP = (p, o = {}) => Object.assign({ amb: '#eaf0ea', key: [p[0] + 6, 12, p[2] + 6], keyCol: 'rgba(255,246,215,.5)', shade: 'rgba(20,34,40,.32)' }, o);
const GOLDP = (p, o = {}) => Object.assign({ amb: '#f4dccc', key: [p[0] - 14, 6, p[2] - 26], keyCol: 'rgba(255,190,110,.6)', shade: 'rgba(60,30,40,.36)' }, o);
const DIYAP = (p, o = {}) => DAWNP(p, Object.assign({ warm: [SHRINE[0] - .3, .5, SHRINE[2] - .2], warmR: 700, warmCol: 'rgba(255,170,80,.25)' }, o));
const finLake = (ctx, k = .45) => finish(ctx, k, 'rgba(8,20,30,', '#e0f4ff', .08);
const finGold = (ctx, k = .5) => finish(ctx, k, 'rgba(40,20,20,', '#ffc890', .14);
const PE = { eyes: 'normal', mouth: 'o', browAng: .3, browUp: .4 };   // the bitter spit (a sad face with an open mouth, no grimace)
const SIP = { blink: 1, mouth: 'soft' };

// ---- the ashram's other disciples (soft, in the background) ----
function ashramCrowd(t, o = {}) { const out = [];
  out.push([SH4, [FX - 2.6, palY(.25, HSH), -3.05], HSH, { seated: true, legs: PALTHI, arms: { L: ikA(-.12, -.42, 1), R: ikA(.14, -.42, -1) }, prop: PR(scrollProp, {}), face: FACE(t, 21, look(SOFT, [0, .5])) }]);
  out.push([SH3, [FX + 4.35, 0, -3.0], HSH, { flip: 1, arms: { L: ikA(.16, -.72 + .06 * Math.sin(t * 3), 1), R: ikA(.22, -.66 - .06 * Math.sin(t * 3), -1) }, hands: { L: 'hold', R: 'hold' }, face: FACE(t, 22, SOFT) }]);
  if (o.sweeper) out.push([SH2, o.sweeper, HSH, { flip: -1, lean: .12, prop: PR(broomProp, { broomA: t * 3 }), arms: { L: ikA(.12, -.42, 1), R: ikA(.22, -.36 + .03 * Math.sin(t * 3), -1) }, hands: { R: 'hold' }, face: FACE(t, 23, look(SOFT, [-.3, .5])) }]);
  return out; }

// ---- where everyone sits ----
const pGs = [FX - 7.6, palY(.48, HH), .15];          // the guru on the chabutra
const pMs = [FX - 6.3, palY(0, HM), 1.1];            // Mohan on the ground before him
const guruSeat = (ctx, t, o = {}, L = FORP) => who(ctx, GURU, pGs, HH, sitD(Object.assign({ flip: 1, face: FACE(t, 2, look(CALMH, [.6, .1])) }, o)), L(pGs));
const mohanSeat = (ctx, t, o = {}, L = FORP) => who(ctx, MOHAN, pMs, HM, sitD(Object.assign({ flip: -1, face: FACE(t, 1, look(SOFT, [-.6, -.1])) }, o)), L(pMs));

// ======================= S0 — the hook: a fistful of salt flung into a great lake; then years of puja =======================
const S0a = 2.95;
const pMg = [LX + 2.3, .02, -2.7], pGg = [LX + 4.0, .02, -2.45];
shotAt(0, S0a, 'cut', (ctx, lt, t) => {   // low over the water: the fist opens, the salt arcs into the lake, rings spread
  _T = t; setMood('lake', t, {});
  rig(t, [[LX + 4.6, 1.5, -9.2], [LX + 2.6, .55, -3.8], 42], [[LX + 4.3, 1.4, -8.4], [LX + 2.6, .6, -3.8], 40], KS(lt, 0, S0a));
  const land = [LX + 2.9, WY, -5.3]; ripplesAt(land, 1.55, t, 4, 1.0);
  draw3D(ctx, { bloom: .4 });
  const sw = KE(t, .45, 1.0), op = t > .95;
  const m = who(ctx, MOHAN, pMg, HM, { flip: 1, arms: { L: ikA(-.14, -.32, 1), R: ikA(lerp(-.02, .38, sw), lerp(-.42, -.74, sw), -1) }, hands: { R: op ? 'open' : 'fist' }, prop: PR(saltFist, { salty: !op }), face: FACE(t, 1, look(SOFT, [.6, .35])) }, LAKEP(pMg));
  if (m) { const hw = handWorld(m, 'R'), a = scr(hw), b = scr(land); saltGrains(ctx, a, b, .95, 1.5, t, 34, 5, 60); }
  butterflies(ctx, t, 2, 4); finLake(ctx); fadeIO(ctx, lt, S0a, .25);
});
shotAt(S0a, ST(1), 'cut', (ctx, lt, t) => {   // dawn at the ashram's little shrine: Mohan doing the aarti, the bell, the diya — a slow push in
  _T = t; setMood('dawn', t, { rise: .7, diya: 1 });
  rig(t, [[FX + 5.5, 1.2, 3.8], [FX + 6.75, .85, -.6], 44], [[FX + 5.75, 1.05, 2.8], [FX + 6.75, .82, -.6], 42], KS(lt, 0, ST(1) - S0a));
  draw3D(ctx, { bloom: .55 });
  const pP = [FX + 6.15, palY(0, HM), -.6], c = t * 2.4;
  who(ctx, MOHAN, pP, HM, sitD({ flip: 1, arms: { L: ikA(.14, -.42, 1), R: ikA(.3 + .05 * Math.cos(c), -.52 + .06 * Math.sin(c), -1) }, hands: { R: 'hold' }, prop: PR(thaliProp, { t }), face: FACE(t, 1, look({ eyes: 'soft', mouth: 'soft' }, [.6, -.1])) }), DIYAP(pP));
  godRays(ctx, t, .12, '255,220,170'); dust(ctx, t, 30, 3, .35); finDawn(ctx, .5);
});

// ======================= S1 — Mohan complains of everything: home, tiredness, fate =======================
const S1a = 11.0;
const pMc = [FX - 6.4, .41 - .3125 * HM, -1.85], pSw = [FX - 4.65, 0, -1.35];
shotAt(ST(1), S1a, 'cut', (ctx, lt, t) => {   // a crane down into the ashram by day: disciples at work; Mohan slumped on the charpai, grumbling to the one sweeping
  _T = t; setMood('forest', t, {});
  rigPath(t, [[[FX - 4.2, 2.9, 7.0], [FX - 4.8, .6, -2.2], 48], [[FX - 5.2, 2.4, 4.4], [FX - 5.5, .8, -1.8], 44], [[FX - 5.7, 1.45, 3.0], [FX - 5.65, .9, -1.7], 42]], KS(lt, 0, S1a - ST(1)), { hand: .008 });
  draw3D(ctx, { bloom: .4 });
  crowdPass(ctx, ashramCrowd(t), FORP([FX, 0, -2]), { blur: 1.2, near: 1.6, dim: .97, sat: 1 });
  const talk = Math.abs(Math.sin(t * 1.3)) > .4;
  drawAll([[pMc, () => who(ctx, MOHAN, pMc, HM, sitSide(1, { headTilt: .12, arms: { L: ikA(.12, -.36, 1), R: ikA(talk ? .3 : .18, talk ? -.56 : -.34, -1) }, hands: talk ? { R: 'open' } : {}, face: FACE(t, 1, TALK(t, look(SAD, [.6, 0]), 1)) }), FORP(pMc))],
    [pSw, () => who(ctx, SH2, pSw, HSH, { flip: -1, lean: .06, prop: PR(broomProp, { broomA: Math.sin(t * 2) * .4 }), arms: { L: ikA(.12, -.42, 1), R: ikA(.2, -.34, -1) }, hands: { R: 'hold' }, face: FACE(t, 23, look(KIND, [-.6, 0])) }, FORP(pSw))]]);
  butterflies(ctx, t, 3, 7); finFor(ctx);
});
const pMw = [FX + 5.0, palY(0, HM), -1.8];
shotAt(S1a, ST(2), 'cut', (ctx, lt, t) => {   // Mohan alone by the well: a thought of home; then he wipes the sweat; then he stares at the lines of his palm
  _T = t; setMood('forest', t, {});
  rig(t, [[FX + 5.25, 1.15, 2.9], [FX + 5.1, .8, -1.8], 40], [[FX + 5.15, 1.05, 1.8], [FX + 5.1, .8, -1.8], 38], KS(lt, 0, ST(2) - S1a), { hand: .006 });
  draw3D(ctx, { bloom: .4 });
  const g = t < CUE.thakan1 - .25, th = t >= CUE.thakan1 - .25 && t < CUE.kismat1 - .2, km = t >= CUE.kismat1 - .2;
  const wipe = th ? .5 + .5 * Math.sin((t - CUE.thakan1) * 5) : 0;
  const arms = g ? { L: ikA(-.14, -.34, 1), R: ikA(.13, -.38, -1) } : th ? { L: ikA(-.14, -.34, 1), R: ikA(.25 + wipe * .03, -.8 - wipe * .05, -1) } : { L: ikA(-.24, -.6, 1), R: ikA(.13, -.38, -1) };
  const m = who(ctx, MOHAN, pMw, HM, sitD({ headTilt: g ? .1 : 0, arms, hands: km ? { L: 'open' } : th ? { R: 'open' } : {}, face: FACE(t, 1, look(SAD, g ? [.5, -.4] : km ? [-.6, .4] : [0, .3])) }), FORP(pMw));
  if (m) { const h = headAt(m, .9), s = m.s; thought(ctx, h, 1, KE(t, CUE.ghar1 - .4, CUE.ghar1) * (1 - KE(t, CUE.thakan1 - .45, CUE.thakan1 - .15)), s, t); sweatDrops(ctx, headAt(m, .95), t, s, th ? 1 : 0); }
  finFor(ctx);
});

// ======================= S2 — one morning the guru gives him a glass of water and a fistful of salt =======================
const S2a = 19.55;
shotAt(ST(2), S2a, 'cut', (ctx, lt, t) => {   // the sun comes up over the trees; crane down to the banyan's chabutra: the guru holds out a glass, then a dona of salt
  _T = t; setMood('dawn', t, { rise: lerp(.5, 1, KE(t, 15.5, 17)) });
  rigPath(t, [[[FX - 4.6, 1.7, 8.6], [FX + 22, 9, -60], 50], [[FX - 6.0, 2.0, 7.0], [FX - 6.8, 1.0, -.4], 46], [[FX - 6.75, 1.4, 5.6], [FX - 6.95, .85, .55], 42]], KS(lt, 0, S2a - ST(2)), { hand: .007 });
  draw3D(ctx, { bloom: .55 });
  crowdPass(ctx, ashramCrowd(t, { sweeper: [FX - 3.4, 0, -1.2] }), DAWNP([FX - 3, 0, -2]), { blur: 1.4, near: 1.6, dim: .97, sat: 1 });
  const gl = KE(t, CUE.gilas2 - .5, CUE.gilas2), dn = KE(t, CUE.namak2 - .5, CUE.namak2);
  const talk = t > CUE.subah2 + .8;
  drawAll([[pGs, () => guruSeat(ctx, t, { arms: { L: ikA(lerp(.1, .3, dn), lerp(-.4, -.55, dn), 1), R: ikA(lerp(.16, .36, gl), lerp(-.36, -.55, gl), -1) }, hands: { R: 'hold', L: dn > .3 ? 'hold' : 'relaxed' }, prop: mixP(PR(glassProp, { level: .72 }), PR(donaProp, { saltLeft: dn > .3 ? 1 : 0 })), face: FACE(t, 2, talk ? TALK(t, look(CALMH, [.6, .1]), 2) : look(CALMH, [.6, .1])) }, DAWNP)],
    [pMs, () => mohanSeat(ctx, t, { arms: { L: ikA(.14, -.36, 1), R: ikA(.16, -.36, -1) }, face: FACE(t, 1, look(WORRY, [-.6, -.15])) }, DAWNP)]]);
  godRays(ctx, t, .14, '255,220,170'); birdsSky(ctx, t, 4); finDawn(ctx);
});
shotAt(S2a, ST(3), 'cut', (ctx, lt, t) => {   // closer, from the side: Mohan tips the salt into the glass and stirs it with a finger; "piyo"
  _T = t; setMood('dawn', t, { rise: 1 });
  rig(t, [[FX - 5.7, 1.15, 4.8], [FX - 6.75, .82, .65], 40], [[FX - 5.85, 1.1, 4.2], [FX - 6.75, .84, .65], 40], KS(lt, 0, ST(3) - S2a));
  draw3D(ctx, { bloom: .5 });
  const pour = clamp((t - 19.7) / .55), stir = t > 20.2 && t < 21.3, salt = clamp((t - 19.8) / 1.4);
  const sa = stir ? t * 9 : 0;
  guruSeat(ctx, t, { arms: { L: ikA(.1, -.4, 1), R: ikA(t > CUE.piyo2 - .3 ? .32 : .16, t > CUE.piyo2 - .3 ? -.56 : -.36, -1) }, hands: t > CUE.piyo2 - .3 ? { R: 'open' } : {}, face: FACE(t, 2, t > CUE.piyo2 - .4 ? TALK(t, look(KIND, [.6, .1]), 2) : look(CALMH, [.6, .2])) }, DAWNP);
  const m = mohanSeat(ctx, t, { arms: { L: stir ? ikA(.27 + .015 * Math.cos(sa), -.6 + .01 * Math.sin(sa), 1) : ikA(.3, lerp(-.62, -.64, pour), 1), R: ikA(.26, -.48, -1) }, hands: { L: stir ? 'point' : 'hold', R: 'hold' },
    prop: mixP(PR(glassProp, { level: .72, salt, stir: stir ? sa : 0 }), stir || t > 20.3 ? () => {} : PR(donaProp, { donaTip: pour * 1.1, saltLeft: 1 - pour })), face: FACE(t, 1, look(SOFT, [-.3, .5])) }, DAWNP);
  if (m && pour > 0 && pour < 1) { const a = scr(handWorld(m, 'L')), b = scr(handWorld(m, 'R')); saltGrains(ctx, [a[0], a[1] + 6], [b[0], b[1] - 18], 19.7, 20.2, t, 18, 3.5, 0, 7); }
  finDawn(ctx);
});

// ======================= S3 — one sip, spat out: "it's as bitter as poison!" =======================
const S3a = 25.4;
shotAt(ST(3), S3a, 'cut', (ctx, lt, t) => {   // close on Mohan: the glass up, a sip, and he spits it out to the side
  _T = t; setMood('dawn', t, { rise: 1 });
  rig(t, [[FX - 7.5, 1.05, 3.9], [FX - 6.3, .74, 1.1], 38], [[FX - 7.3, 1.0, 3.5], [FX - 6.3, .76, 1.1], 36], KS(lt, 0, S3a - ST(3)), { shake: bump(t, 24.05, 24.35) * .004 });
  draw3D(ctx, { bloom: .45 });
  const up = KE(t, 22.45, 22.95) * (1 - KE(t, 23.85, 24.15)), spat = t > 24.0;
  const m = mohanSeat(ctx, t, { headTilt: spat ? -.12 * (1 - KE(t, 24.6, 25.2)) : 0, arms: { L: ikA(.14, -.36, 1), R: ikA(lerp(.26, .2, up), lerp(-.48, -.66, up), -1) }, hands: { R: 'hold' },
    prop: PR(glassProp, { level: .72, salt: 1, gtilt: up * .5 }), face: FACE(t, 1, t < 23.1 ? look(SOFT, [-.2, .5]) : t < 24.0 ? SIP : t < 24.7 ? look(PE, [.6, .3]) : look(SAD, [-.4, .1])) }, DAWNP);
  if (m) spray(ctx, headAt(m, .78, -.06), 1, 24.05, t, m.s * .35);
  finDawn(ctx);
});
shotAt(S3a, ST(4), 'cut', (ctx, lt, t) => {   // the two of them, from the guru's side: Mohan holds the glass out, sad: "Guruji, it's like poison"; the guru calm
  _T = t; setMood('dawn', t, { rise: 1 });
  rig(t, [[FX - 8.2, 1.45, 4.9], [FX - 6.7, .85, .6], 42], [[FX - 7.9, 1.4, 4.4], [FX - 6.7, .88, .6], 42], KS(lt, 0, ST(4) - S3a));
  draw3D(ctx, { bloom: .5 });
  drawAll([[pGs, () => guruSeat(ctx, t, { arms: { L: ikA(.1, -.4, 1), R: ikA(.16, -.36, -1) }, face: FACE(t, 2, look(CALMH, [.6, .2])) }, DAWNP)],
    [pMs, () => mohanSeat(ctx, t, { arms: { L: ikA(.24, -.52 + .03 * Math.sin(t * 4), 1), R: ikA(.3, -.5, -1) }, hands: { L: 'open', R: 'hold' }, prop: PR(glassProp, { level: .6, salt: 1 }), face: FACE(t, 1, TALK(t, look(SAD, [-.6, -.1]), 1)) }, DAWNP)]]);
  finDawn(ctx);
});

// ======================= S4 — the guru smiles: "take the same salt again, and come with me" =======================
shotAt(ST(4), ST(5), 'cut', (ctx, lt, t) => {   // a push in on the guru: the smile, the dona held out, then a nod towards the path
  _T = t; setMood('dawn', t, { rise: 1 });
  rig(t, [[FX - 6.75, 1.4, 3.7], [FX - 7.6, 1.1, .15], 38], [[FX - 7.05, 1.32, 2.5], [FX - 7.6, 1.15, .15], 33], KS(lt, 0, ST(5) - ST(4)));
  draw3D(ctx, { bloom: .5 });
  const off = KE(t, CUE.namak4 - .5, CUE.namak4) * (1 - KE(t, CUE.chalo4 - .5, CUE.chalo4 - .2)), go = KE(t, CUE.chalo4 - .4, CUE.chalo4);
  guruSeat(ctx, t, { arms: { L: ikA(lerp(.1, .3, go), lerp(-.4, -.62, go), 1), R: ikA(lerp(.16, .34, off), lerp(-.36, -.55, off), -1) }, hands: { R: 'hold', L: go > .4 ? 'open' : 'relaxed' }, prop: PR(donaProp, { donaHand: 'R', saltLeft: off > .1 ? 1 : 0 }),
    face: FACE(t, 2, t > CUE.muskuraye4 - .2 ? TALK(t, look(SERENE, [.5, .1]), 2) : look(CALMH, [.5, .1])) }, DAWNP);
  godRays(ctx, t, .1, '255,220,170'); finDawn(ctx);
});

// ======================= S5 — into the jungle, to a great still lake =======================
const S5a = 34.5;
const GPATH = [[ST(5), [FX - 9.2, 0, 4.8]], [S5a + .3, [FX - 12.3, 0, 4.8]]], MPATH = [[ST(5), [FX - 8.0, 0, 6.6]], [S5a + .3, [FX - 11.1, 0, 6.6]]];
shotAt(ST(5), S5a, 'cut', (ctx, lt, t) => {   // walking out under the marigold gate, the guru with his staff, Mohan with his fist closed on the salt
  _T = t; setMood('forest', t, {});
  const g = track(t, GPATH).p;
  rig(t, [[g[0] - 3.9, 1.45, 3.4], [g[0] + .5, 1.0, 5.7], 46], [[g[0] - 3.5, 1.5, 3.35], [g[0] + .5, 1.05, 5.7], 46], KS(lt, 0, S5a - ST(5)));
  draw3D(ctx, { bloom: .4 });
  drawAll([[g, () => walker(ctx, GURU, GPATH, HH, t, { prop: PR(dandaProp, {}), armsFn: a => Object.assign({}, a, { L: ikA(.12, -.52, 1) }), hands: { L: 'hold' }, face: FACE(t, 2, look(SERENE, [.4, 0])) }, p => FORP(p))],
    [track(t, MPATH).p, () => walker(ctx, MOHAN, MPATH, HM, t, { hands: { R: 'fist' }, prop: PR(saltFist, { salty: true }), face: FACE(t, 1, look(WORRY, [.4, 0])) }, p => FORP(p))]]);
  butterflies(ctx, t, 4, 11); godRays(ctx, t, .1); finFor(ctx);
});
const LG = [[S5a, [LX + 1.55, 0, 4.4]], [ST(6) - .2, [LX + 1.3, 0, -1.7]]], LM = [[S5a, [LX + .45, 0, 5.0]], [ST(6) - .2, [LX + .25, 0, -1.3]]];
shotAt(S5a, ST(6), 'cut', (ctx, lt, t) => {   // the reveal: a crane up from the path over the bushes — the lake, the trees' reflections swaying in it
  _T = t; setMood('lake', t, { sway: 1 + 1.5 * bump(t, CUE.parchhai5 - .4, CUE.parchhai5 + 1.2, .6) });
  rigPath(t, [[[LX + 1.0, 1.1, 8.8], [LX + 1.0, 1.1, 0], 46], [[LX + 1.2, 2.6, 9.2], [LX + .8, .2, -8], 48], [[LX + 1.4, 4.3, 9.6], [LX + .4, -.6, -15], 52]], KS(lt, 0, ST(6) - S5a), { hand: .006 });
  draw3D(ctx, { bloom: .45 });
  drawAll([[track(t, LG).p, () => walker(ctx, GURU, LG, HH, t, { prop: PR(dandaProp, {}), armsFn: a => Object.assign({}, a, { L: ikA(.12, -.52, 1) }), hands: { L: 'hold' }, face: FACE(t, 2, SERENE) }, p => LAKEP(p))],
    [track(t, LM).p, () => walker(ctx, MOHAN, LM, HM, t, { hands: { R: 'fist' }, face: FACE(t, 1, look(WONDER, [0, -.2])) }, p => LAKEP(p))]]);
  birdsSky(ctx, t, 5); finLake(ctx);
});

// ======================= S6 — "put the salt in the lake… now drink" =======================
const pMt = [LX + 2.2, .02, -2.65], pGt = [LX + 4.0, .02, -2.5];
shotAt(ST(6), ST(7), 'cut', (ctx, lt, t) => {   // over the water at the ghat: Mohan flings the salt; the grains arc out and the rings spread; the guru: "now drink"
  _T = t; setMood('lake', t, {});
  rig(t, [[LX + 6.6, 1.25, -7.4], [LX + 2.9, .75, -2.9], 44], [[LX + 6.1, 1.15, -6.8], [LX + 2.9, .78, -2.9], 42], KS(lt, 0, ST(7) - ST(6)));
  const land = [LX + 2.8, WY, -5.8]; ripplesAt(land, CUE.dalo6 + .55, t, 5, 1.1);
  draw3D(ctx, { bloom: .4 });
  const wind = KE(t, 39.5, 39.95) * (1 - KE(t, 39.95, 40.1)), fl = KE(t, 39.95, 40.15), op = t > 40.05;
  const piyo = t > CUE.piyo6 - .5;
  drawAll([[pGt, () => who(ctx, GURU, pGt, HH, { flip: -1, prop: PR(dandaProp, {}), arms: { L: ikA(.12, -.52, 1), R: ikA(piyo ? .34 : .2, piyo ? -.5 : -.32, -1) }, hands: { L: 'hold', R: piyo ? 'open' : 'relaxed' }, face: FACE(t, 2, t < 42.0 ? TALK(t, look(KIND, [-.6, .1]), 2) : look(KIND, [-.6, .2])) }, LAKEP(pGt))],
    [pMt, () => who(ctx, MOHAN, pMt, HM, { flip: 1, arms: { L: ikA(-.14, -.32, 1), R: ikA(lerp(lerp(.1, -.08, wind), .4, fl), lerp(lerp(-.42, -.62, wind), -.72, fl), -1) }, hands: { R: op ? 'open' : 'fist' }, prop: PR(saltFist, { salty: !op }), face: FACE(t, 1, look(SOFT, [.6, .3])) }, LAKEP(pMt))]]);
  const mo = pose3D(MOHAN, pMt, HM, { flip: 1, arms: { L: ikA(-.14, -.32, 1), R: ikA(.4, -.72, -1) } }); saltGrains(ctx, scr(handWorld(mo, 'R')), scr(land), 40.05, 40.7, t, 40, 5, 140);
  finLake(ctx);
});

// ======================= S7 — cupped hands: cold, sweet, not a grain of bitterness =======================
const pMd = [LX + 2.4, palY(-.08, HM), -3.42], pGw = [LX + 3.75, .02, -2.6];
shotAt(ST(7), ST(8), 'cut', (ctx, lt, t) => {   // low over the water, facing him: he scoops, drinks, and his face opens up
  _T = t; setMood('lake', t, {});
  rig(t, [[LX + 2.75, .6, -8.2], [LX + 2.85, .55, -3.4], 42], [[LX + 2.7, .55, -7.2], [LX + 2.85, .55, -3.4], 40], KS(lt, 0, ST(8) - ST(7)));
  ripplesAt([LX + 2.4, WY, -4.9], 42.75, t, 4, .6);
  draw3D(ctx, { bloom: .45 });
  const dip = KE(t, 42.5, 42.9) * (1 - KE(t, 43.05, 43.55)), drink = KE(t, 43.1, 43.55) * (1 - KE(t, 44.2, 44.6)), cup = t > 43.0 && t < 44.4;
  const y = lerp(lerp(-.4, -.1, dip), -.64, drink), x = lerp(.1, .06, Math.max(dip, drink));
  const face = t < 43.6 ? look(SOFT, [0, .6]) : t < 44.3 ? SIP : t < CUE.meetha7 - .1 ? WONDER : t < CUE.kan7 - .3 ? { eyes: 'wide', mouth: 'smile', browUp: .5 } : HAPPYF;
  drawAll([[pGw, () => who(ctx, GURU, pGw, HH, { flip: -1, prop: PR(dandaProp, {}), arms: { L: ikA(.12, -.52, 1), R: ikA(.2, -.32, -1) }, hands: { L: 'hold' }, face: FACE(t, 2, look(SERENE, [-.6, .3])) }, LAKEP(pGw))],
    [pMd, () => { const m = who(ctx, MOHAN, pMd, HM, sitD({ arms: { L: ikA(-x, y, 1), R: ikA(x, y, -1) }, hands: { L: 'hold', R: 'hold' }, face: FACE(t, 1, face) }), LAKEP(pMd)); if (m) cupWater(ctx, m, cup ? 1 - KE(t, 43.9, 44.3) : 0); return m; }]]);
  finLake(ctx);
});

// ======================= S8 — "the salt was the same, Mohan. Only the vessel changed." =======================
const pGt2 = [LX + 1.25, .02, -2.6], pMt2 = [LX + 3.05, .02, -2.75];
shotAt(ST(8), ST(9), 'cut', (ctx, lt, t) => {   // front-on over the water, a slow arc: the guru lifts the glass, then opens his hand to the lake
  _T = t; setMood('lake', t, {});
  rig(t, [[LX + 1.5, 1.2, -9.0], [LX + 2.15, .95, -2.65], 42], [[LX + 2.8, 1.25, -8.6], [LX + 2.15, 1.0, -2.65], 42], KS(lt, 0, ST(9) - ST(8)));
  draw3D(ctx, { bloom: .45 });
  const lift = KE(t, CUE.bartan8 - 1.2, CUE.bartan8 - .5), sweep = KE(t, CUE.bartan8 - .3, CUE.bartan8 + .3);
  drawAll([[pGt2, () => who(ctx, GURU, pGt2, HH, { flip: 1, arms: { L: ikA(lerp(.14, .3, sweep), lerp(-.38, -.6, sweep), 1), R: ikA(lerp(.24, .3, lift), lerp(-.46, -.74, lift), -1) }, hands: { R: 'hold', L: sweep > .3 ? 'open' : 'relaxed' }, prop: PR(glassProp, { level: .45, salt: 1 }), face: FACE(t, 2, TALK(t, look(SERENE, [.6, .05]), 2)) }, LAKEP(pGt2))],
    [pMt2, () => who(ctx, MOHAN, pMt2, HM, { flip: -1, arms: { L: ikA(-.12, -.32, 1), R: ikA(.16, -.34, -1) }, face: FACE(t, 1, look(t < 50.5 ? WONDER : KIND, [-.6, -.05])) }, LAKEP(pMt2))]]);
  finLake(ctx);
});

// ======================= S9 — golden light on the boulder: "sorrow comes to everyone… the bitterness depends on how big your mind is" =======================
const S9a = 57.45;
const pGr = [LX - 3.72, palY(.5, HH), -1.75], pMr = [LX - 2.28, palY(.5, HM), -1.75];
shotAt(ST(9), S9a, 'cut', (ctx, lt, t) => {   // over the water, facing them on the rock; the glass on the stone between them
  _T = t; setMood('golden', t, { glass: true });
  rig(t, [[LX - 3.0, 1.35, -8.0], [LX - 3.0, .95, -1.75], 42], [[LX - 3.0, 1.25, -7.0], [LX - 3.0, .95, -1.75], 42], KS(lt, 0, S9a - ST(9)));
  draw3D(ctx, { bloom: .55 });
  const gest = Math.abs(Math.sin(t * 1.2)) > .45;
  drawAll([[pGr, () => who(ctx, GURU, pGr, HH, sitD({ arms: { L: ikA(-.14, -.34, 1), R: ikA(gest ? .3 : .16, gest ? -.56 : -.34, -1) }, hands: gest ? { R: 'open' } : {}, face: FACE(t, 2, TALK(t, look(SERENE, [.4, .1]), 2)) }), GOLDP(pGr))],
    [pMr, () => who(ctx, MOHAN, pMr, HM, sitD({ arms: { L: ikA(-.14, -.34, 1), R: ikA(.14, -.34, -1) }, face: FACE(t, 1, look(KIND, [-.4, 0])) }), GOLDP(pMr))]]);
  fgPass(ctx, [GLASSG, LFG]); finGold(ctx);
});
shotAt(S9a, ST(10), 'cut', (ctx, lt, t) => {   // from the side, rising: the two small on the rock, and the lake opening out, huge, gold
  _T = t; setMood('golden', t, { glass: true });
  rigPath(t, [[[LX + .9, 1.05, -.6], [LX - 3.0, .85, -2.0], 40], [[LX + 1.4, 3.4, 1.6], [LX - 2.4, .1, -7], 46], [[LX + 1.6, 6.4, 3.4], [LX - 1.5, -.6, -15], 52]], KS(lt, 0, ST(10) - S9a), { hand: .005 });
  draw3D(ctx, { bloom: .6 });
  drawAll([[pGr, () => who(ctx, GURU, pGr, HH, sitD({ flip: -1, face: FACE(t, 2, look(SERENE, [-.5, 0])) }), GOLDP(pGr))],
    [pMr, () => who(ctx, MOHAN, pMr, HM, sitD({ flip: -1, face: FACE(t, 1, look(WONDER, [-.6, -.1])) }), GOLDP(pMr))]]);
  birdsSky(ctx, t, 5); finGold(ctx, .45);
});

// ======================= S10 — "don't be the glass… be the lake" =======================
const S10a = 61.0;
shotAt(ST(10), S10a, 'cut', (ctx, lt, t) => {   // the glass on the rock, close; the lake beyond it, gold
  _T = t; setMood('golden', t, { glass: true });
  rig(t, [[LX - 3.0, 1.05, -.7], [LX - 3.0, .45, -7.5], 40], [[LX - 3.0, 1.0, -.95], [LX - 3.0, .45, -7.5], 38], KS(lt, 0, S10a - ST(10)), { hand: .003 });
  draw3D(ctx, { bloom: .6 });
  finGold(ctx, .5);
});
shotAt(S10a, END, 'cut', (ctx, lt, t) => {   // from far across the water, rising: the whole lake, the two small on its shore — fade to black on the line
  _T = t; const dur = END - S10a; setMood('golden', t, { glass: true });
  rig(t, [[LX - 2.8, 2.2, -12], [LX - 3.0, .8, -1.8], 40], [[LX - 2.4, 7.5, -27], [LX - 2.6, 1.4, -4], 48], KS(lt, 0, dur), { hand: .004 });
  draw3D(ctx, { bloom: .6 });
  drawAll([[pGr, () => who(ctx, GURU, pGr, HH, sitD({ face: FACE(t, 2, SERENE) }), GOLDP(pGr))], [pMr, () => who(ctx, MOHAN, pMr, HM, sitD({ face: FACE(t, 1, HAPPYF) }), GOLDP(pMr))]]);
  fgPass(ctx, [GLASSG]); birdsSky(ctx, t, 4); finGold(ctx, .45); fadeIO(ctx, lt, dur, 0, 1.6);
});
