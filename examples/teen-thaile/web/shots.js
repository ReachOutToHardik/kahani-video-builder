// ---------- shots: "तीन थैले" — a king gives three ministers a bag each; what they fill it with is all they will eat ----------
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
const HK = 1.74, H1 = 1.66, H2 = 1.62, H3 = 1.74, HG = 1.76;
const SEATK = DAIS + .64, pK = [0, palY(SEATK, HK), -10.8];
const MZ = -5.6, pM = [[-1.3, 0, MZ], [0, 0, MZ - .1], [1.3, 0, MZ]];
const END = 71.6;
const SOFT = { eyes: 'normal', mouth: 'soft' };
const STERNK = { eyes: 'normal', mouth: 'flat', browAng: -.34 };
const SAGE = { eyes: 'normal', mouth: 'soft', browAng: .1 };
const SMUG = { eyes: 'half', mouth: 'smirk', browAng: -.12 };
const SLY = { eyes: 'normal', mouth: 'smirk', browAng: -.3, browOne: 1 };
const YAWN = { eyes: 'happy', mouth: 'o' };
const HAPPYF = { eyes: 'happy', mouth: 'smile' };
const SADF = { eyes: 'normal', mouth: 'frown', browAng: .32, look: [0, .6] };
const WEAK = { eyes: 'half', mouth: 'frown', browAng: .35 };
const FEAR = { eyes: 'wide', mouth: 'o', browUp: .8 };

// ---- light on them, grades ----
const COURTP = (p, o = {}) => Object.assign({ amb: '#f0e2cc', key: [8, 5, p[2]], keyCol: 'rgba(255,226,170,.5)', shade: 'rgba(40,24,20,.32)', warm: [p[0], 2, p[2] - 3], warmR: 1100, warmCol: 'rgba(255,200,130,.14)' }, o);
const FORP = (p, o = {}) => Object.assign({ amb: '#e8ecd8', key: [p[0] - 6, 12, p[2] + 4], keyCol: 'rgba(255,245,205,.48)', shade: 'rgba(20,34,20,.34)' }, o);
const JAILP = (p, cx, o = {}) => Object.assign({ amb: '#8a8aa0', key: [cx, 2.5, CZ0], keyCol: 'rgba(255,238,205,.5)', shade: 'rgba(8,8,24,.5)', warm: [cx, 2.3, 2.8], warmR: 900, warmCol: 'rgba(255,150,70,.18)', rim: .2 }, o);
const finCourt = (ctx, k = .55) => finish(ctx, k, 'rgba(30,18,8,', '#ffd8a0', .12);
const finFor = (ctx, k = .5) => finish(ctx, k, 'rgba(10,20,8,', '#e8ffd0', .08);
const finJail = (ctx, k = .8) => finish(ctx, k, 'rgba(4,6,14,', '#8aa0ff', .12);

// ---- camera moves: an orbit round a point; a whip-pan smear at the cuts ----
function orbit(t, c, r, h, a0, a1, k, fov, lookY, o = {}) { const a = lerp(a0, a1, k); cam3(add3(add3(c, [Math.sin(a) * r, h, Math.cos(a) * r]), HAND(t, o.hand ?? .01)), [c[0], c[1] + lookY, c[2]], fov + Math.sin(t * .4) * .25, o.roll || 0); }
function smear(ctx, amt) { if (amt <= .02) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); for (let i = 1; i <= 6; i++) { ctx.globalAlpha = .22; ctx.drawImage(ctx.canvas, amt * i * 26, 0); ctx.globalAlpha = .22; ctx.drawImage(ctx.canvas, -amt * i * 26, 0); } ctx.restore(); }
const whipOut = (ctx, lt, dur, d = .22) => smear(ctx, clamp((lt - (dur - d)) / d) ** 2);
const whipIn = (ctx, lt, d = .18) => smear(ctx, (1 - clamp(lt / d)) ** 2);
function godRays(ctx, t, a = .14) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen'; ctx.filter = 'blur(26px)';
  for (let i = 0; i < 5; i++) { const x = 120 + i * 210 + Math.sin(t * .3 + i) * 30; ctx.fillStyle = `rgba(255,248,210,${a * (.6 + .4 * Math.sin(t * .7 + i * 2))})`; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 70, 0); ctx.lineTo(x - 160, H); ctx.lineTo(x - 300, H); ctx.closePath(); ctx.fill(); } ctx.restore(); }
function tally(ctx, cx, n, a = .75) {   // days scratched into the cell's side wall
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineCap = 'round'; const x = cx - 1.33;
  for (let i = 0; i < n; i++) { const g = Math.floor(i / 5), k = i % 5, z = -2.75 + g * .26 + k * .045, y = 1.15 + Math.floor(g / 7) * .35;
    const p = k < 4 ? [[x, y, z], [x, y + .22, z]] : [[x, y + .03, z - .2], [x, y + .19, z + .02]]; const a0 = scr(p[0]), a1 = scr(p[1]); if (a0[2] > 1) continue;
    ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(a1[0], a1[1]); ctx.lineWidth = Math.max(1.5, Math.abs(a1[1] - a0[1]) * .06); ctx.strokeStyle = `rgba(225,222,210,${a})`; ctx.stroke(); } ctx.restore(); }
const jailSun = (u) => V3(Math.sin(lerp(-.9, .9, u)) * .55, .5, -.85);   // the window's beam crawls across the cell as the days go by
const king = (ctx, t, o = {}, lit) => who(ctx, KING, pK, HK, sitD(Object.assign({ arms: { L: ikA(-.2, -.28, 1), R: ikA(.22, -.28, -1) }, face: FACE(t, 1, STERNK) }, o)), lit || COURTP(pK, { key: [0, 6, -6], keyCol: 'rgba(255,226,170,.4)' }));
const mant = (ctx, i, t, o = {}, lit) => who(ctx, [MANTRI1, MANTRI2, MANTRI3][i], o.p || pM[i], [H1, H2, H3][i], Object.assign({ face: FACE(t, 10 + i, [SAGE, SMUG, SLY][i]) }, o), lit || COURTP(o.p || pM[i]));
const BAGF = ['mango', 'rotten', 'stones'];

// ======================= S0 — the durbar: the king hands each minister a bag =======================
const S0a = 3.6;
shotAt(0, S0a, 'cut', (ctx, lt, t) => {   // a crane down out of the carved ceiling, through the sun shafts, to the three ministers bowing before the throne
  _T = t; setMood('court', t, {});
  rigPath(t, [[[0, 6.4, 8.5], [0, 1.4, -8], 52], [[0, 3.0, 1.5], [0, 1.6, -9], 46], [[.9, 1.65, -2.2], [0, 1.9, -10], 42]], KS(lt, 0, S0a), { hand: .008 });
  draw3D(ctx, { bloom: .45 });
  const bow = bump(t, CUE.teen0 - .2, CUE.teen0 + .9, .35), got = t > CUE.thaila0;
  drawAll([[pK, () => king(ctx, t, { arms: { L: ikA(-.2, -.28, 1), R: ikA(lerp(.22, .4, KE(t, 2.4, 2.9)), lerp(-.28, -.42, KE(t, 2.4, 2.9)), -1) } })],
    ...[0, 1, 2].map(i => [pM[i], () => mant(ctx, i, t, { flip: i === 2 ? -1 : 1, lean: bow * .22, headTilt: bow * .2, arms: { L: ikA(-.16, -.3, 1), R: ikA(.2, -.3, -1) }, prop: got ? PR(thailaProp, { fill: 'empty', full: 0 }) : null })])]);
  godRays(ctx, t, .12); finCourt(ctx);
});
shotAt(S0a, ST(1), 'cut', (ctx, lt, t) => {   // low and orbiting: the king on his gaddi, pointing them to the forest
  _T = t; setMood('court', t, {});
  orbit(t, [0, SEATK, -10.8], 3.4, -.55, -.55, .5, KS(lt, 0, ST(1) - S0a), 40, .9);
  draw3D(ctx, { bloom: .45 });
  const pt = KE(t, CUE.jungle0 - .3, CUE.jungle0 + .2);
  king(ctx, t, { arms: { L: ikA(-.2, -.28, 1), R: ikA(lerp(.22, .58, pt), lerp(-.28, -.62, pt), -1) }, hands: pt > .5 ? { R: 'point' } : {}, face: FACE(t, 1, TALK(t, STERNK, 1)) });
  godRays(ctx, t, .08); finCourt(ctx); whipOut(ctx, lt, ST(1) - S0a);
});

// ======================= S1 — the first: only the best fruit, picked tree by tree =======================
const S1a = 12.4;
const M1W = [[ST(1), [FX - 7.5, 0, 1.6]], [S1a, [FX - 2.2, 0, -1.0]]];
shotAt(ST(1), S1a, 'cut', (ctx, lt, t) => {   // tracking beside him through the trees, the light coming down in shafts
  _T = t; setMood('forest', t, {});
  const p = track(t, M1W).p; rig(t, [add3(p, [-.3, 1.35, 3.6]), add3(p, [.6, 1.1, 0]), 42], [add3(p, [.4, 1.3, 3.2]), add3(p, [.6, 1.25, -1]), 40], KS(lt, 0, S1a - ST(1)));
  draw3D(ctx, { bloom: .4 });
  const up = KE(t, CUE.achhe1 - .5, CUE.achhe1 + .3);
  walker(ctx, MANTRI1, M1W, H1, t, { headTilt: -up * .12, prop: PR(thailaProp, { fill: 'empty', full: 0 }), face: FACE(t, 10, TALK(t, look(SAGE, [.6, -.5 * up]), 10)) }, p2 => FORP(p2));
  godRays(ctx, t); finFor(ctx); whipIn(ctx, lt);
});
shotAt(S1a, ST(2), 'cut', (ctx, lt, t) => {   // under the mango tree: he reaches up, fruit by fruit; the bag fills
  _T = t; const picked = Math.floor(clamp((t - 12.8) / 3.6) * 8);
  setMood('forest', t, { mangoes: picked });
  orbit(t, [FX - 1.5, 1.2, -1.6], 3.2, .3, .3, -.5, KS(lt, 0, ST(2) - S1a), 46, .5);
  draw3D(ctx, { bloom: .4 });
  const reach = Math.abs(Math.sin((t - 12.8) * Math.PI / .9)), p = [FX - 1.6, 0, -1.5];
  who(ctx, MANTRI1, p, H1, { flip: 1, arms: { L: ikA(lerp(-.1, .05, reach), lerp(-.3, -1.08, reach), 1), R: ikA(.2, -.3, -1) }, hands: { L: reach > .6 ? 'hold' : 'relaxed' }, headTilt: -.15 * reach, prop: props(PR(thailaProp, { fill: 'mango', full: clamp((t - 12.8) / 3.6) }), reach < .5 && picked > 0 ? PR(fruitHand, {}) : () => {}), face: FACE(t, 10, look(HAPPYF, [.3, -.6])) }, FORP(p));
  godRays(ctx, t, .12); finFor(ctx);
});

// ======================= S2 — the second: "the king won't look" — raw, rotten, anything =======================
shotAt(ST(2), ST(3), 'cut', (ctx, lt, t) => {   // from high in the guava tree, down to him yawning; then low as he scoops up whatever lies there
  _T = t; setMood('forest', t, {});
  rigPath(t, [[[FX + 4.6, 4.4, 2.6], [FX + 4.2, .4, -.3], 46], [[FX + 5.8, 1.5, 3.4], [FX + 4.2, 1.0, -.3], 42], [[FX + 2.6, .9, 2.6], [FX + 4.4, .7, -.4], 44]], KS(lt, 0, ST(3) - ST(2)));
  draw3D(ctx, { bloom: .4 });
  const scoop = t > CUE.sada2 - .6, s = scoop ? Math.abs(Math.sin((t - CUE.sada2) * 3.2)) : 0, p = [FX + 4.1, 0, .2];
  who(ctx, MANTRI2, p, H2, { flip: -1, lean: s * .35, headTilt: s * .15, arms: { L: ikA(-.16, lerp(-.3, -.05, s), 1), R: ikA(.2, -.3, -1) }, prop: props(PR(thailaProp, { fill: 'rotten', full: clamp((t - CUE.sada2 + .3) / 1.6) }), s > .6 ? PR(fruitHand, { fruit: 'rotten' }) : () => {}),
    face: FACE(t, 11, t < CUE.dekhega2 - .3 ? YAWN : t < CUE.sada2 - .5 ? TALK(t, look(SMUG, [-.5, 0]), 11) : look(SMUG, [-.3, .7])) }, FORP(p));
  godRays(ctx, t, .1); finFor(ctx);
});

// ======================= S3 — the third: "who'll even open it?" — dry leaves and stones =======================
shotAt(ST(3), ST(4), 'cut', (ctx, lt, t) => {   // a fast push in, then a half-orbit round him as he stuffs the bag
  _T = t; setMood('forest', t, {});
  const c = [FX + 9.3, 1.0, .3], k = KS(lt, 0, ST(4) - ST(3));
  if (lt < 1.2) rig(t, [[FX + 9.0, 2.2, 8.5], [c[0], 1.1, c[2]], 44], [[FX + 9.2, 1.4, 4.2], [c[0], 1.1, c[2]], 42], KS(lt, 0, 1.2));
  else orbit(t, c, 3.6, .35, .1, -1.6, KS(lt, 1.2, ST(4) - ST(3)), 42, .2);
  draw3D(ctx, { bloom: .4 });
  const stuff = t > CUE.patte3 - .5, s = stuff ? Math.abs(Math.sin((t - CUE.patte3) * 3.6)) : 0, p = [FX + 9.3, 0, .3];
  who(ctx, MANTRI3, p, H3, { flip: 1, lean: s * .3, arms: { L: ikA(-.16, lerp(-.3, -.08, s), 1), R: ikA(.2, -.3, -1) }, prop: props(PR(thailaProp, { fill: 'stones', full: clamp((t - CUE.patte3 + .3) / 1.4) }), s > .5 ? PR(t < CUE.patthar3 ? leafHand : fruitHand, { fruit: 'stone' }) : () => {}),
    face: FACE(t, 12, t < CUE.kholega3 - .3 ? look(SLY, [Math.sin(t * 3) * .9, 0]) : t < CUE.patte3 - .5 ? TALK(t, SLY, 12) : look(SLY, [.2, .6])) }, FORP(p));
  godRays(ctx, t, .1); finFor(ctx); whipOut(ctx, lt, ST(4) - ST(3));
});

// ======================= S4 — back at court: the king doesn't open a single bag. "Lock them up, three months, with their bags" =======================
const S4a = 34.4;
const W4 = i => [[ST(4), [pM[i][0], 0, 4.0]], [33.2, [pM[i][0], 0, MZ]]];
shotAt(ST(4), S4a, 'cut', (ctx, lt, t) => {   // tracking behind them up the carpet, rising as they reach the throne
  _T = t; setMood('court', t, {});
  rig(t, [[0, 1.4, 8.5], [0, 1.6, -9], 46], [[.6, 2.6, -.5], [0, 1.6, -10], 44], KS(lt, 0, S4a - ST(4)));
  draw3D(ctx, { bloom: .45 });
  const no = KE(t, CUE.khole4 - .3, CUE.khole4 + .3);
  drawAll([[pK, () => king(ctx, t, { arms: { L: ikA(-.2, -.28, 1), R: ikA(lerp(.22, .4, no), lerp(-.28, -.5, no), -1) }, hands: no > .5 ? { R: 'open' } : {} })],
    ...[0, 1, 2].map(i => [track(t, W4(i)).p, () => walker(ctx, [MANTRI1, MANTRI2, MANTRI3][i], W4(i), [H1, H2, H3][i], t, { prop: PR(thailaProp, { fill: BAGF[i], full: 1 }), face: FACE(t, 10 + i, [HAPPYF, SMUG, SLY][i]) }, p => COURTP(p))])]);
  godRays(ctx, t, .1); finCourt(ctx); whipIn(ctx, lt);
});
const S4b = 37.25;
shotAt(S4a, S4b, 'cut', (ctx, lt, t) => {   // a hard push in on the king, alone on the dais: the order
  _T = t; setMood('court', t, {});
  rig(t, [[0, 1.9, -6.2], [0, 2.0, -10.8], 42], [[0, 2.15, -8.3], [0, 2.15, -10.8], 34], KS(lt, 0, S4b - S4a), { hand: .006 });
  draw3D(ctx, { bloom: .45 });
  const pt = KE(t, 35.4, 35.9);
  king(ctx, t, { face: FACE(t, 1, TALK(t, STERNK, 1)), arms: { L: ikA(-.2, -.28, 1), R: ikA(lerp(.22, .46, pt), lerp(-.28, -.55, pt), -1) }, hands: pt > .5 ? { R: 'point' } : {} });
  finCourt(ctx);
});
shotAt(S4b, ST(5), 'cut', (ctx, lt, t) => {   // from the throne: the three of them, faces falling — "jail"
  _T = t; setMood('court', t, {});
  rig(t, [[0, 2.4, -9.9], [0, 1.2, MZ], 60], [[0, 2.25, -9.4], [0, 1.2, MZ], 56], KS(lt, 0, ST(5) - S4b), { hand: .01, shake: t > CUE.jail4 ? .004 : 0 });
  draw3D(ctx, { bloom: .45 });
  const fall = t > CUE.jail4 - .25;
  drawAll([0, 1, 2].map(i => [pM[i], () => mant(ctx, i, t, { lean: fall ? -.05 : 0, prop: PR(thailaProp, { fill: BAGF[i], full: 1 }), face: FACE(t, 10 + i, fall ? (i ? FEAR : SADF) : [HAPPYF, SMUG, SLY][i]) })]));
  finCourt(ctx); whipOut(ctx, lt, ST(5) - S4b, .2);
});

// ======================= S5 — the jail: three gates clang shut; nothing to eat but what's in the bags =======================
const pC = [[JX - 3.3, 0, -1.3], [JX - .3, 0, -1.3], [JX + 2.7, 0, -1.3]];
shotAt(ST(5), ST(6), 'cut', (ctx, lt, t) => {   // sliding along the corridor past the three cells as the gates swing shut
  _T = t; const g = [0, 1, 2].map(i => 1 - KE(t, 39.0 + i * .5, 39.35 + i * .5));
  setMood('jail', t, { gates: g, dir: jailSun(.2) });
  rig(t, [[JX + 5.2, 1.6, 2.6], [JX + 2, 1.1, -1.4], 46], [[JX - 3.2, 1.45, 2.7], [JX - 4.4, .7, -1.0], 44], KS(lt, 0, ST(6) - ST(5)));
  draw3D(ctx, { bloom: .4 });
  drawAll([0, 1, 2].map(i => [pC[i], () => mant(ctx, i, t, { p: pC[i], flip: 1, face: FACE(t, 10 + i, [SAGE, FEAR, FEAR][i]) }, JAILP(pC[i], CELLX[i]))]));
  fgPass(ctx, [BARSG]); finJail(ctx); whipIn(ctx, lt, .15);
});

// ======================= S6 — the first: his sweet fruit; three months pass calmly =======================
const pS = [[JX - 3.4, palY(0, H1) + .03, -1.4], [JX - .4, palY(0, H2) + .03, -1.4], [JX + 2.6, palY(0, H3) + .03, -1.4]];
shotAt(ST(6), ST(7), 'cut', (ctx, lt, t) => {   // through the bars: he eats, unhurried; the beam crawls across the wall, the scratches multiply
  _T = t; const u = clamp(lt / (ST(7) - ST(6)));
  setMood('jail', t, { dir: jailSun(u), bags: [1, 1, 1] });
  rig(t, [[JX - 2.6, 1.5, 3.0], [JX - 3.2, .8, -1.4], 42], [[JX - 3.0, 1.25, 2.3], [JX - 3.25, .8, -1.4], 38], KS(lt, 0, ST(7) - ST(6)));
  draw3D(ctx, { bloom: .4 });
  const bite = Math.abs(Math.sin(t * 2.2));
  who(ctx, MANTRI1, pS[0], H1, sitD({ arms: { L: ikA(-.06, lerp(-.36, -.52, bite), 1), R: ikA(.2, -.3, -1) }, prop: PR(fruitHand, {}), face: FACE(t, 10, bite > .7 ? look(HAPPYF, [0, 0]) : look(SAGE, [.2, .2])) }), JAILP(pS[0], CELLX[0]));
  tally(ctx, CELLX[0], Math.floor(u * 40)); fgPass(ctx, [BARSG]); finJail(ctx);
});

// ======================= S7 — the second: the rotten fruit runs out in days; he falls sick =======================
shotAt(ST(7), ST(8), 'cut', (ctx, lt, t) => {
  _T = t; const u = clamp(lt / (ST(8) - ST(7))), sick = KE(t, CUE.bimar7 - .4, CUE.bimar7 + .4);
  setMood('jail', t, { dir: jailSun(u), bags: [1, 1, 1] });
  rig(t, [[JX + .6, 2.0, 2.9], [JX - .3, .7, -1.4], 44], [[JX, 1.6, 2.2], [JX - .3, .45, -1.4], 40], KS(lt, 0, ST(8) - ST(7)));
  draw3D(ctx, { bloom: .4 });
  if (sick < .5) who(ctx, MANTRI2, pS[1], H2, sitD({ arms: { L: ikA(-.06, -.5, 1), R: ikA(.2, -.3, -1) }, prop: t < CUE.khatam7 ? PR(fruitHand, { fruit: 'rotten' }) : PR(thailaProp, { fill: 'empty', full: 0, bagHand: 'R' }), face: FACE(t, 11, t < CUE.khatam7 ? look(SMUG, [0, .3]) : look(SADF, [.3, .7])) }), JAILP(pS[1], CELLX[1]));
  else lieDown(ctx, MANTRI2, [JX - 1.05, .12, -1.6], [JX + .45, .04, -1.2], { face: { eyes: 'half', mouth: 'frown', browAng: .35 } }, JAILP(pS[1], CELLX[1]));
  tally(ctx, CELLX[1], Math.floor(lerp(8, 30, u))); fgPass(ctx, [BARSG]); finJail(ctx, .9);
});

// ======================= S8 — the third: stones can't be eaten. Three months on, the door opens — he is barely alive =======================
const S8a = 57.7;
shotAt(ST(8), S8a, 'cut', (ctx, lt, t) => {   // a slow orbit outside his bars: he turns a stone in his hand; the beam crawls; days pile up on the wall
  _T = t; const u = clamp(lt / (S8a - ST(8)));
  setMood('jail', t, { dir: jailSun(u), bags: [1, 1, 1] });
  orbit(t, [JX + 2.7, .8, -1.4], 3.8, .6, .45, -.35, KS(lt, 0, S8a - ST(8)), 40, .1);
  draw3D(ctx, { bloom: .4 });
  who(ctx, MANTRI3, pS[2], H3, sitD({ headTilt: .2 + u * .15, lean: u * .08, arms: { L: ikA(-.04, -.5, 1), R: ikA(.2, -.28, -1) }, prop: PR(fruitHand, { fruit: 'stone' }), face: FACE(t, 12, look(u > .5 ? WEAK : SADF, [-.2, .5])) }), JAILP(pS[2], CELLX[2]));
  tally(ctx, CELLX[2], Math.floor(lerp(30, 90, u))); fgPass(ctx, [BARSG]); finJail(ctx, .95);
});
shotAt(S8a, ST(9), 'cut', (ctx, lt, t) => {   // from inside the cell: the gate swings open, light floods in; he lifts his head, just
  _T = t; const open = KE(t, CUE.darwaza8 - .2, CUE.darwaza8 + .8);
  setMood('jail', t, { dir: jailSun(1), gates: [0, 0, open], torch: 1 + open, exp: 1.25 + open * .35, bags: [1, 1, 1] });
  rig(t, [[JX + 4.0, 2.15, -2.95], [JX + 3.0, .45, .7], 54], [[JX + 3.95, 2.0, -2.9], [JX + 3.0, .4, .8], 51], KS(lt, 0, ST(9) - S8a));
  draw3D(ctx, { bloom: .55 + open * .3 });
  const lift = KE(t, CUE.zinda8 - .3, CUE.zinda8 + .5);
  lieDown(ctx, MANTRI3, [JX + 2.95, .14 + lift * .1, -.35], [JX + 2.75, .04, -1.85], { face: { eyes: lift > .5 ? 'half' : 'normal', lids: .6 - lift * .3, mouth: 'frown', browAng: .35 } }, JAILP(pS[2], CELLX[2], { warm: [JX + 2.7, 1.6, 2.0], warmCol: `rgba(255,220,170,${.2 + open * .3})` }));
  finJail(ctx, .8);
});

// ======================= S9 — the moral: the three bags before the throne; a crane up to the king =======================
shotAt(ST(9), END, 'cut', (ctx, lt, t) => {
  _T = t; const dur = END - ST(9);
  setMood('court', t, { cbags: true });
  rigPath(t, [[[0, 2.0, -3.5], [0, .2, -7.4], 54], [[0, 1.4, -3.6], [0, .9, -8.6], 44], [[0, 5.6, 4.5], [0, 1.6, -10], 50]], KS(lt, .5, dur), { hand: .006 });
  draw3D(ctx, { bloom: .5 });
  king(ctx, t, { face: FACE(t, 1, SAGE) });
  godRays(ctx, t, .12); finCourt(ctx); fadeIO(ctx, lt, dur, .3, 1.5);
});
