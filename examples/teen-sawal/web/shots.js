// ---------- shots: "राजा के तीन सवाल" — a king asks the three questions; a hermit, a wounded stranger and one night give him the answers ----------
// Every shot: setMood → camera rig → draw3D → people (lit by the scene) → foreground → rain → grade.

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
const END = 66.3;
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

// ---- the court's crowd: courtiers seated on the side cushions, attendants with fly-whisks by the dais, guards at the pillars ----
const CROWDPAL = [MANTRI1, MANTRI2, MANTRI3, ATT_M, SCHOLARS[1], SCHOLARS[3], SCHOLARS[4]];
function courtCrowd(t) { const out = []; let k = 0;
  for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const z = 4.6 - i * 4 - j * 1.4, pr = CROWDPAL[(k++) % CROWDPAL.length], h = 1.64;
    out.push([pr, [sx * (5.6 + j * .2), palY(.14, h), z], h, { seated: true, legs: PALTHI, flip: -sx, arms: { L: ikA(-.16, -.3, 1), R: ikA(.2, -.3, -1) }, face: FACE(t, k, { eyes: 'normal', mouth: k % 3 ? 'soft' : 'smile', look: [-sx * .7, .1] }) }]); }
  for (const sx of [-1, 1]) { out.push([ATT_F, [sx * 1.9, DAIS, -10.2], 1.56, { flip: -sx, prop: PR(chauriProp, { t, seed: sx }), arms: { L: ikA(-.14, -.32, 1), R: ikA(.2, -.62, -1) }, face: FACE(t, 30 + sx, SOFT) }]);
    out.push([GUARD, [sx * 3.0, 0, -7.6], HG, { flip: -sx, prop: PR(spearProp, {}), face: FACE(t, 40 + sx, STERNK) }]); out.push([GUARD2, [sx * 3.0, 0, 1.0], HG, { flip: -sx, prop: PR(spearProp, {}), face: FACE(t, 42 + sx, STERNK) }]); }
  return out; }
const pKs = [0, DAIS, -9.5];   // the king, standing at the front of the dais
const kingS = (ctx, t, o = {}) => who(ctx, KING, pKs, HK, Object.assign({ face: FACE(t, 1, STERNK) }, o), COURTP(pKs, { key: [0, 6, -6], keyCol: 'rgba(255,226,170,.42)' }));

// ======================= S0 — the durbar, full: "whoever answers my three questions gets half the kingdom" =======================
shotAt(0, ST(1), 'cut', (ctx, lt, t) => {   // a crane over the seated courtiers, down the carpet, to the king raising his hand
  _T = t; setMood('court', t, {});
  rigPath(t, [[[0, 4.8, 9.0], [0, 1.4, -9], 54], [[-.8, 2.8, 2.0], [0, 1.9, -9.5], 46], [[.6, 2.1, -5.0], [0, 2.3, -9.5], 40]], KS(lt, 0, ST(1)), { hand: .008 });
  draw3D(ctx, { bloom: .45 });
  crowdPass(ctx, courtCrowd(t), COURTP([0, 0, -2]), { blur: 1.0, near: 1.6, dim: .98, sat: 1 });
  const up = KE(t, CUE.aadha0 - .6, CUE.aadha0);
  kingS(ctx, t, { arms: { L: ikA(-.2, -.3, 1), R: ikA(lerp(.22, .3, up), lerp(-.3, -.86, up), -1) }, hands: up > .4 ? { R: 'open' } : {}, face: FACE(t, 1, TALK(t, STERNK, 1)) });
  godRays(ctx, t, .1); finCourt(ctx);
});
// ======================= S1 — the three questions: time, person, deed =======================
shotAt(ST(1), ST(2), 'cut', (ctx, lt, t) => {   // an orbit round the king as he counts them off: one, two, three
  _T = t; setMood('court', t, {});
  orbit(t, [0, DAIS, -9.5], 3.2, 1.3, -.7, .7, KS(lt, 0, ST(2) - ST(1)), 42, 1.3);
  draw3D(ctx, { bloom: .45 });
  crowdPass(ctx, courtCrowd(t), COURTP([0, 0, -2]), { blur: 2.0, near: 1.6, dim: .95, sat: 1 });
  const n = t > CUE.kaam1 - .2 ? 3 : t > CUE.insaan1 - .2 ? 2 : t > CUE.samay1 - .2 ? 1 : 0, lift = n ? 1 : 0;
  kingS(ctx, t, { arms: { L: ikA(-.2, -.3, 1), R: ikA(.3, lerp(-.3, -.72, lift), -1) }, hands: { R: n === 1 ? 'point' : n > 1 ? 'open' : 'relaxed' }, face: FACE(t, 1, TALK(t, ASK, 1)) });
  finCourt(ctx);
});
// ======================= S2 — the scholars come; no answer pleases him =======================
const SCX = [-2.2, -1.1, 0, 1.1, 2.2];
shotAt(ST(2), ST(3), 'cut', (ctx, lt, t) => {   // a lateral dolly along the row of scholars, each one talking, each one shaken off; the king beyond, frowning
  _T = t; setMood('court', t, {});
  rig(t, [[-2.2, 1.7, .6], [-.8, 1.3, -6.5], 42], [[2.2, 1.7, .4], [.8, 1.3, -6.5], 42], KS(lt, 0, ST(3) - ST(2)));
  draw3D(ctx, { bloom: .45 });
  crowdPass(ctx, courtCrowd(t), COURTP([0, 0, -2]), { blur: 1.6, near: 1.6, dim: .95, sat: 1 });
  drawAll([[pKs, () => kingS(ctx, t, { face: FACE(t, 1, t > CUE.jancha2 - .6 ? DISPLEASED : STERNK), arms: { L: ikA(-.2, -.3, 1), R: ikA(t > CUE.jancha2 - .6 ? .36 : .22, t > CUE.jancha2 - .6 ? -.52 : -.3, -1) }, hands: t > CUE.jancha2 - .6 ? { R: 'open' } : {} })],
    ...SCX.map((x, i) => { const p = [x, 0, -6.0 - (i % 2) * .3], talk = Math.abs(Math.sin(t * 1.6 + i * 1.3)) > .55; return [p, () => who(ctx, SCHOLARS[i], p, HSC, { flip: 1, prop: PR(scrollProp, {}), arms: { L: ikA(-.16, -.3, 1), R: ikA(talk ? .3 : .2, talk ? -.55 : -.32, -1) }, hands: talk ? { R: 'open' } : {}, face: FACE(t, 50 + i, talk ? TALK(t, look(ASK, [.4, -.2]), i) : look(SOFT, [.4, -.2])) }, COURTP(p))]; })]);
  godRays(ctx, t, .08); finCourt(ctx); whipOut(ctx, lt, ST(3) - ST(2));
});

// ======================= S3 — in disguise, into the jungle, to an old hermit digging his garden =======================
const S3a = 21.1;
const KPATH = [[ST(3), [FX - 24, 0, 5.6]], [S3a + .2, [FX - 17.5, 0, 5.4]]];
shotAt(ST(3), S3a, 'cut', (ctx, lt, t) => {   // tracking beside him along the path: a plain turban, a brown shawl; trees and flowers either side
  _T = t; setMood('forest', t, {});
  const p = track(t, KPATH).p; rig(t, [add3(p, [-1.2, 1.35, 3.4]), add3(p, [.8, 1.15, -.5]), 44], [add3(p, [-.4, 1.3, 3.0]), add3(p, [1.0, 1.2, -.6]), 42], KS(lt, 0, S3a - ST(3)));
  draw3D(ctx, { bloom: .4 });
  walker(ctx, KING_D, KPATH, HK, t, { face: FACE(t, 1, look(CALMH, [.6, -.1])) }, p2 => FORP(p2));
  butterflies(ctx, t, 4, 7); godRays(ctx, t, .12); finFor(ctx); whipIn(ctx, lt);
});
const pH = [FX + 1.25, 0, .62], pKg = [FX + 2.7, 0, .62];
shotAt(S3a, ST(4), 'cut', (ctx, lt, t) => {   // a crane down out of the canopy into the clearing: the kutiya, the beds, the well — and the hermit, hoeing
  _T = t; setMood('forest', t, {});
  rigPath(t, [[[FX - .5, 6.8, 9.2], [FX + .5, .2, -1.5], 52], [[FX - .5, 3.8, 7.8], [FX + 1, .8, -1], 46], [[FX + .2, 1.7, 5.6], [FX + 1.4, 1.0, .2], 42]], KS(lt, 0, ST(4) - S3a), { hand: .008 });
  draw3D(ctx, { bloom: .4 });
  const dig = t * 3.2, k = track(t, [[S3a, [FX - 5.5, 0, 3.6]], [24.6, [FX - .6, 0, 2.2]]]);
  drawAll([[pH, () => who(ctx, HERMIT, pH, HH, { flip: 1, lean: .12 + Math.sin(dig) * .06, arms: { L: ikA(.1, -.5 + Math.sin(dig) * .06, 1), R: ikA(.2, -.48 + Math.sin(dig) * .06, -1) }, hands: { L: 'hold', R: 'hold' }, prop: PR(kudalProp, { dig }), face: FACE(t, 2, look(CALMH, [.3, .6])) }, FORP(pH))],
    [k.p, () => walker(ctx, KING_D, [[S3a, [FX - 5.5, 0, 3.6]], [24.6, [FX - .6, 0, 2.2]]], HK, t, { face: FACE(t, 1, look(CALMH, [.6, -.1])) }, p2 => FORP(p2))]]);
  fgPass(ctx, [FENCEG]); butterflies(ctx, t, 3, 9); finFor(ctx);
});

// ======================= S4 — the king takes up a hoe; at sunset, a wounded man stumbles out of the bushes =======================
const S4a = 28.6;
shotAt(ST(4), S4a, 'cut', (ctx, lt, t) => {   // low, orbiting the two of them hoeing side by side as the sun goes down
  _T = t; setMood('sunset', t, {});
  orbit(t, [FX + 2.0, .4, .62], 4.0, .75, .55, -.25, KS(lt, 0, S4a - ST(4)), 42, .8);
  draw3D(ctx, { bloom: .5 });
  const d1 = t * 3.0, d2 = t * 3.0 + 1.3;
  drawAll([[pH, () => who(ctx, HERMIT, pH, HH, { flip: 1, lean: .12 + Math.sin(d1) * .06, arms: { L: ikA(.1, -.5 + Math.sin(d1) * .06, 1), R: ikA(.2, -.48 + Math.sin(d1) * .06, -1) }, hands: { L: 'hold', R: 'hold' }, prop: PR(kudalProp, { dig: d1 }), face: FACE(t, 2, look(SERENE, [.6, .3])) }, SUNP(pH))],
    [pKg, () => who(ctx, KING_D, pKg, HK, { flip: 1, lean: .1 + Math.sin(d2) * .06, arms: { L: ikA(.1, -.5 + Math.sin(d2) * .06, 1), R: ikA(.2, -.48 + Math.sin(d2) * .06, -1) }, hands: { L: 'hold', R: 'hold' }, prop: PR(kudalProp, { dig: d2 }), face: FACE(t, 1, look(CALMH, [.3, .6])) }, SUNP(pKg))]]);
  fgPass(ctx, [FENCEG]); finSunset(ctx);
});
const SPATH = [[S4a, [FX + 8.0, 0, 3.6]], [30.8, [FX + 5.0, 0, 2.9]], [31.4, [FX + 4.8, 0, 2.85]]];
shotAt(S4a, ST(5), 'cut', (ctx, lt, t) => {   // the bushes shake; he pushes through them, clutching his side, and drops to his knees by a log — the two turn
  _T = t; setMood('sunset', t, {});
  rig(t, [[FX + 2.4, 1.45, 8.2], [FX + 5.6, 1.0, 2.8], 46], [[FX + 3.0, 1.3, 7.2], [FX + 4.8, .9, 2.8], 42], KS(lt, 0, ST(5) - S4a), { shake: bump(t, 28.9, 29.4) * .004 });
  draw3D(ctx, { bloom: .5 });
  const sp = track(t, SPATH).p, down = KE(t, 30.9, 31.5);
  drawAll([[sp, () => down < .5 ? walker(ctx, STRANGER2, SPATH, HS2, t, { lean: .15 + Math.sin(t * 7) * .05, arms: { L: ikA(-.05, -.48, 1), R: ikA(.2, -.3, -1) }, face: FACE(t, 3, PAIN) }, p => SUNP(p))
      : who(ctx, STRANGER2, [FX + 4.8, palY(.0, HS2) + .25, 2.85], HS2, sitD({ lean: .12, headTilt: .2, arms: { L: ikA(-.05, -.42, 1), R: ikA(.2, -.28, -1) }, face: FACE(t, 3, PAIN) }), SUNP(sp))],
    [pKg, () => who(ctx, KING_D, pKg, HK, { flip: 1, face: FACE(t, 1, look(WONDER, [.7, .1])) }, SUNP(pKg))]]);
  fgPass(ctx, [BUSHG, FENCEG]); finSunset(ctx);
});

// ======================= S5 — night by the fire: he washes the wound, binds it, and sits up all night =======================
const pSt = [FX + .75, .36 - .3125 * HS2, 3.3], pKn = [FX - .35, palY(0, HK), 3.15];
shotAt(ST(5), ST(6), 'cut', (ctx, lt, t) => {   // a slow arc round the campfire, sparks rising; the stars wheel as the night goes by
  _T = t; setMood('night', t, { fire: 1 });
  rig(t, [[FX - .2, 1.35, 7.8], [FX - .05, .75, 3.0], 44], [[FX + .25, 1.25, 7.0], [FX + .05, .75, 3.0], 42], KS(lt, 0, ST(6) - ST(5)));
  draw3D(ctx, { bloom: .55 });
  const wash = t < CUE.patti5 - .2, tie = t > CUE.patti5 - .2 && t < CUE.raat5, watch = t > CUE.raat5;
  drawAll([[pSt, () => who(ctx, STRANGER2, pSt, HS2, sitSide(-1, { bandage: !wash, headTilt: watch ? .25 : .1, face: FACE(t, 3, watch ? { blink: 1, mouth: 'soft' } : PAIN) }), NIGHTP(pSt))],
    [pKn, () => who(ctx, KING_D, pKn, HK, sitD({ flip: 1, headTilt: watch ? .04 * Math.sin(t * .7) : .1, arms: watch ? { L: ikA(-.16, -.3, 1), R: ikA(.2, -.3, -1) } : { L: ikA(.1, -.42, 1), R: ikA(.42, -.48, -1) }, prop: watch ? null : wash ? PR(lotaProp, { pour: 1, t, lotaHand: 'R' }) : PR(clothProp, { t }), face: FACE(t, 1, look(KINDK, watch ? [.7, .1] : [.6, .4])) }), NIGHTP(pKn))]]);
  embers(ctx, t, [FX - .8, .4, 2.6]); fireflies(ctx, t, 14, 5, [60, 500, 1020, 1300]); finNight(ctx);
});

// ======================= S6 — morning: he weeps — "I came to kill you" — and the dagger falls from his belt =======================
const S6a = 41.6;
const pSs = [FX + .9, 0, 2.6], pKs2 = [FX - .5, 0, 2.4];
shotAt(ST(6), S6a, 'cut', (ctx, lt, t) => {   // close on him in the first light, crying; a slow push in
  _T = t; setMood('dawn', t, { rise: .4, fire: .15 });
  rig(t, [[FX - .6, 1.45, 5.6], [FX + .9, 1.25, 2.6], 38], [[FX - .3, 1.4, 4.8], [FX + .9, 1.3, 2.6], 34], KS(lt, 0, S6a - ST(6)));
  draw3D(ctx, { bloom: .5 });
  const bow = KE(t, 39.6, 40.4);
  who(ctx, STRANGER2, pSs, HS2, { flip: -1, bandage: true, lean: -bow * .2, headTilt: -bow * .12, arms: { L: ikA(-.02, -.5 * (1 + bow * .2), 1), R: ikA(.03, -.5 * (1 + bow * .2), -1) }, face: FACE(t, 3, CRYF) }, DAWNP(pSs));
  embers(ctx, t, [FX - .8, .3, 2.6], 6); finDawn(ctx);
});
shotAt(S6a, ST(7), 'cut', (ctx, lt, t) => {   // the two of them: the dagger slides to the ground between them; the king lifts him up by the shoulders
  _T = t; setMood('dawn', t, { rise: .5, fire: .1 });
  rig(t, [[FX + .2, 1.45, 7.8], [FX + .2, 1.0, 2.5], 44], [[FX + .2, 1.4, 7.1], [FX + .2, 1.05, 2.5], 42], KS(lt, 0, ST(7) - S6a));
  draw3D(ctx, { bloom: .5 });
  const lift = KE(t, CUE.bacha6 - .6, CUE.bacha6 + .2), dz = clamp((t - S6a) / .5), fallY = lerp(1.0, 0.03, dz * dz);
  const dg = scr([FX + .35, fallY, 2.75]);
  drawAll([[pSs, () => who(ctx, STRANGER2, pSs, HS2, { flip: -1, bandage: true, lean: -.15 + lift * .15, arms: { L: ikA(-.02, -.52, 1), R: ikA(.03, -.52, -1) }, face: FACE(t, 3, lift > .5 ? look(CRYF, [-.6, .1]) : CRYF) }, DAWNP(pSs))],
    [pKs2, () => who(ctx, KING_D, pKs2, HK, { flip: 1, arms: { L: ikA(lerp(-.16, .42, lift), lerp(-.3, -.68, lift), 1), R: ikA(lerp(.2, .48, lift), lerp(-.3, -.7, lift), -1) }, face: FACE(t, 1, look(KINDK, [.7, .1])) }, DAWNP(pKs2))]]);
  { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const d2 = scr([FX + .35, fallY + .25, 2.75]), s = Math.abs(dg[1] - d2[1]) / .25; ctx.translate(dg[0], dg[1]); ctx.scale(s, s); daggerProp(ctx, 'L', [0, 0], 0, 1, { daggerAt: [0, 0], daggerRot: lerp(.4, 1.5, dz) }); ctx.restore(); }
  finDawn(ctx);
});

// ======================= S7 — he asks the hermit again; the hermit smiles: "you have your answer" =======================
const pHd = [FX - 2.0, 0, -1.4], pKd = [FX - .6, 0, -.8], pSd = [FX + .7, 0, -.3];
shotAt(ST(7), ST(8), 'cut', (ctx, lt, t) => {   // the three in front of the kutiya; a push in on the hermit as he smiles
  _T = t; setMood('dawn', t, { rise: .7 });
  rig(t, [[FX + 1.6, 1.5, 5.0], [FX - .7, 1.1, -1.0], 44], [[FX + .2, 1.4, 2.6], [FX - 1.6, 1.25, -1.3], 36], KS(lt, 0, ST(8) - ST(7)));
  draw3D(ctx, { bloom: .5 });
  const smile = t > CUE.muskuraye7 - .3;
  drawAll([[pHd, () => who(ctx, HERMIT, pHd, HH, { flip: 1, arms: { L: ikA(-.14, -.32, 1), R: ikA(smile ? .3 : .2, smile ? -.6 : -.3, -1) }, hands: smile ? { R: 'open' } : {}, face: FACE(t, 2, smile ? TALK(t, look(SERENE, [.6, 0]), 2) : look(CALMH, [.6, 0])) }, DAWNP(pHd))],
    [pKd, () => who(ctx, KING_D, pKd, HK, { flip: -1, arms: { L: ikA(-.16, -.3, 1), R: ikA(.3, -.52, -1) }, hands: { R: 'open' }, face: FACE(t, 1, t < CUE.muskuraye7 ? TALK(t, look(ASK, [-.6, 0]), 1) : look(WONDER, [-.6, 0])) }, DAWNP(pKd))],
    [pSd, () => who(ctx, STRANGER2, pSd, HS2, { flip: -1, bandage: true, face: FACE(t, 3, look(SOFT, [-.7, 0])) }, DAWNP(pSd))]]);
  finDawn(ctx);
});

// ======================= S8 — the answers: the time is now (the sun rising); the person is the one before you (his face); the deed is to do him good (the king's hands, binding the wound) =======================
const S8a = 53.7, S8b = 57.7;
shotAt(ST(8), S8a, 'cut', (ctx, lt, t) => {   // tilting up from the three of them to the sun breaking over the trees
  _T = t; setMood('dawn', t, { rise: lerp(.6, 1, KE(t, 50.5, 52.2)) });
  rig(t, [[FX - 4.2, 1.2, 5.2], [FX + 2, 1.0, -4], 48], [[FX - 4.6, 1.6, 5.8], [FX + 14, 7, -40], 52], KS(lt, 0, S8a - ST(8)));
  draw3D(ctx, { bloom: .75 });
  drawAll([[pHd, () => who(ctx, HERMIT, pHd, HH, { flip: 1, face: FACE(t, 2, SERENE) }, DAWNP(pHd))], [pKd, () => who(ctx, KING_D, pKd, HK, { flip: 1, face: FACE(t, 1, look(WONDER, [.6, -.5])) }, DAWNP(pKd))], [pSd, () => who(ctx, STRANGER2, pSd, HS2, { flip: 1, bandage: true, face: FACE(t, 3, look(SOFT, [.6, -.4])) }, DAWNP(pSd))]]);
  birdsSky(ctx, t, 6); godRays(ctx, t, .16, '255,220,170'); finDawn(ctx, .4);
});
shotAt(S8a, S8b, 'cut', (ctx, lt, t) => {   // the one in front of you: the stranger's face, bandaged, calm now; a slow push in
  _T = t; setMood('dawn', t, { rise: 1 });
  rig(t, [[FX + .3, 1.45, 3.2], [FX + .7, 1.35, -.3], 36], [[FX + .5, 1.45, 2.2], [FX + .7, 1.4, -.3], 30], KS(lt, 0, S8b - S8a), { hand: .005 });
  draw3D(ctx, { bloom: .55 });
  who(ctx, STRANGER2, pSd, HS2, { flip: -1, bandage: true, face: FACE(t, 3, look(KINDK, [-.2, 0])) }, DAWNP(pSd, { keyCol: 'rgba(255,200,140,.65)' }));
  finDawn(ctx);
});
shotAt(S8b, ST(9), 'cut', (ctx, lt, t) => {   // the deed: back to the night — the king's hands tying the bandage, firelit
  _T = t; setMood('night', t, { fire: 1 });
  rig(t, [[FX + .15, 1.3, 7.0], [FX + .15, .8, 3.2], 46], [[FX + .15, 1.25, 6.5], [FX + .15, .8, 3.2], 43], KS(lt, 0, ST(9) - S8b), { hand: .005 });
  draw3D(ctx, { bloom: .55 });
  const tw = Math.sin(t * 4) * .03;
  drawAll([[pSt, () => who(ctx, STRANGER2, pSt, HS2, sitSide(-1, { bandage: true, face: FACE(t, 3, look(SOFT, [-.6, .1])) }), NIGHTP(pSt))],
    [pKn, () => who(ctx, KING_D, pKn, HK, sitD({ flip: 1, headTilt: .1, arms: { L: ikA(.1 + tw, -.42, 1), R: ikA(.42 - tw, -.48, -1) }, prop: PR(clothProp, { t }), face: FACE(t, 1, look(KINDK, [.6, .4])) }), NIGHTP(pKn))]]);
  embers(ctx, t, [FX - .8, .4, 2.6], 10); finNight(ctx, .6);
});

// ======================= S9 — the moral: the three of them by the last of the fire at sunrise; a crane up over the ashram and the jungle =======================
shotAt(ST(9), END, 'cut', (ctx, lt, t) => {
  _T = t; const dur = END - ST(9);
  setMood('dawn', t, { rise: 1, fire: .25 });
  rigPath(t, [[[FX - .5, 1.6, 8.4], [FX - .6, .75, 3.0], 46], [[FX - .2, 4.5, 9.5], [FX - .4, .5, 0], 46], [[FX + 2, 11, 16], [FX + 6, 2, -14], 52]], KS(lt, .4, dur), { hand: .006 });
  draw3D(ctx, { bloom: .6 });
  drawAll([[[FX - 2.25, 0, 2.3], () => who(ctx, HERMIT, [FX - 2.25, .36 - .3125 * HH, 2.3], HH, sitSide(1, { face: FACE(t, 2, SERENE) }), DAWNP([FX - 2.25, 0, 2.3]))],
    [[FX - .9, 0, 3.9], () => who(ctx, KING_D, [FX - .95, .36 - .3125 * HK, 3.9], HK, sitSide(1, { face: FACE(t, 1, look(HAPPYF, [0, 0])) }), DAWNP([FX - .9, 0, 3.9]))],
    [pSt, () => who(ctx, STRANGER2, pSt, HS2, sitSide(-1, { bandage: true, face: FACE(t, 3, look(SOFT, [-.6, .1])) }), DAWNP(pSt))]]);
  birdsSky(ctx, t, 5); finDawn(ctx, .45); fadeIO(ctx, lt, dur, .3, 1.5);
});
