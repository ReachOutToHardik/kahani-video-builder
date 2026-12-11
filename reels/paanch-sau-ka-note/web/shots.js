// ---------- shots: "पाँच सौ का नोट" — 1 a.m. at a highway petrol pump: a ₹500 note with "मदद" written on its edge in kajal ----------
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
const END = 65.4;
const HB = 1.66, HG = 1.58, HM = 1.74, HC1 = 1.76, HC2 = 1.7, HIN = 1.1;   // standing heights; HIN: seated in the car (keeps the heads under the roof)

// ---- faces ----
const SOFT = { eyes: 'normal', mouth: 'soft' };
const SQUINT = { eyes: 'normal', lids: .45, mouth: 'flat', browAng: -.16 };
const CALM = { eyes: 'normal', mouth: 'flat', browAng: .06 };
const POLITE = { eyes: 'normal', mouth: 'smile', browAng: .1 };
const SCARED = { eyes: 'wide', mouth: 'flat', browAng: .32, browUp: .45 };
const FROZEN = { eyes: 'normal', mouth: 'flat', browAng: .34, browUp: .3 };
const MENACE = { eyes: 'normal', mouth: 'flat', browAng: -.42 };
const SHOUT = { eyes: 'wide', mouth: 'talk', open: 1, browAng: -.5 };
const CAUGHTM = { eyes: 'wide', mouth: 'o', browAng: .2, browUp: .5 };
const ASK = { eyes: 'normal', mouth: 'soft', browAng: .18, browUp: .35 };
const KINDG = { eyes: 'happy', mouth: 'smile' };

// ---- light on people ----
const CANP = (p, o = {}) => Object.assign({ amb: '#c4cce8', key: [p[0] + .6, 5.4, p[2] + 1.2], keyCol: 'rgba(235,242,255,.45)', shade: 'rgba(10,14,44,.4)', rim: .22 }, o);
const INCAR = p => CANP(p, { amb: '#9ea8d4', keyCol: 'rgba(220,230,255,.3)', shade: 'rgba(8,10,40,.5)', rim: .14 });
const BULBLIT = (p, o = {}) => Object.assign({ amb: '#a8acd0', key: BULBP, keyCol: 'rgba(255,214,150,.55)', shade: 'rgba(8,10,40,.46)', warm: BULBP, warmR: 800, warmCol: 'rgba(255,190,110,.24)', rim: .25 }, o);
const POLP = (p, t, o = {}) => { const [r, b] = lbFlash(t), lb = vw(JEEP, [-.38, 1.6, 0]); return CANP(p, Object.assign({ warm: lb, warmR: 1300, warmCol: r ? 'rgba(255,40,40,.3)' : b ? 'rgba(50,100,255,.32)' : 'rgba(0,0,0,0)' }, o)); };
const finNight = (ctx, k = .7) => finish(ctx, k, 'rgba(2,4,20,', '#3a5aff', .12);

// ---- helpers ----
const hk = (p, q, fl = 1) => ((scr(q)[0] - scr(p)[0]) * fl >= 0 ? 'R' : 'L');   // which hand reaches for q (the one on its side)
const sgnTo = (a, b) => Math.sign(scr(b)[0] - scr(a)[0]) || 1;   // +1 if b is to the screen-right of a
const lookTo = (f, a, b, y = 0) => look(f, [.7 * sgnTo(a, b), y]);
function polWash(ctx, t, k = 1) { const [r, b] = lbFlash(t); if (!r && !b) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = r ? `rgba(255,30,30,${.13 * k})` : `rgba(40,90,255,${.15 * k})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
function glint(ctx, pW, a) { if (a <= 0) return; const c = scr(pW); if (c[2] > 1) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen'; const r = 46 * a;
  ctx.fillStyle = `rgba(255,255,255,${.9 * a})`; ctx.beginPath(); ctx.moveTo(c[0] - r, c[1]); ctx.lineTo(c[0], c[1] - r * .12); ctx.lineTo(c[0] + r, c[1]); ctx.lineTo(c[0], c[1] + r * .12); ctx.fill(); ctx.beginPath(); ctx.moveTo(c[0], c[1] - r * .7); ctx.lineTo(c[0] + r * .1, c[1]); ctx.lineTo(c[0], c[1] + r * .7); ctx.lineTo(c[0] - r * .1, c[1]); ctx.fill(); ctx.restore(); }
function headFlare(ctx, V, k = 1) {   // the headlights seen from in front: a soft flare on each lamp
  if (k <= 0) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen';
  for (const sz of [-1, 1]) { const c = scr(vw(V, [2.2, .66, sz * .58])), f = scr(vw(V, [3.2, .66, sz * .58])); if (c[2] > 1 || f[2] < c[2]) continue; const r = 2600 / Math.max(2, Math.hypot(...V.G.position.toArray().map((v, i) => v - CAM3.position.toArray()[i])));
    const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], r); g.addColorStop(0, `rgba(255,250,230,${.95 * k})`); g.addColorStop(.18, `rgba(255,240,200,${.5 * k})`); g.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = g; ctx.fillRect(c[0] - r, c[1] - r, 2 * r, 2 * r); }
  ctx.restore(); }
function heartPulse(t, beats) { let k = 0; for (const b of beats) { const d = t - b; if (d >= 0) k = Math.max(k, Math.exp(-d * 9)); } return k; }
function vignetteRed(ctx, k) { if (k <= .01) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const g = ctx.createRadialGradient(540, 900, 300, 540, 960, 1100); g.addColorStop(0, 'rgba(120,0,10,0)'); g.addColorStop(1, `rgba(120,0,10,${.38 * k})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }
// fingertips pinching the note (2D, in the figures' style), at two of its corners
function fingers(ctx, corners, fs = 1) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const [l, ang] of corners) { const a = V3(l[0], l[1], .002), b = V3(l[0] + .012, l[1], .002); NOTEG.localToWorld(a); NOTEG.localToWorld(b); const p = scr([a.x, a.y, a.z]), q = scr([b.x, b.y, b.z]); if (p[2] > 1) continue;
    const s = Math.hypot(q[0] - p[0], q[1] - p[1]) * .7 * fs; ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(ang); ctx.beginPath(); ctx.ellipse(0, s * .4, s * 1.25, s * 1.6, 0, 0, TAU); ctx.fillStyle = '#e8e2d8'; ctx.fill(); ctx.lineWidth = Math.max(2, s * .2); ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -s * .35, s * .7, s * .45, 0, Math.PI, TAU); ctx.lineWidth = Math.max(1.5, s * .12); ctx.stroke(); ctx.restore(); }
  ctx.restore(); }
// the note held up in front of the lens: background soft, the note sharp
function noteShot(ctx, t, cam, lk, o = {}) {
  cam3(cam, lk, o.fov || 40, o.roll || 0);
  const d = V3(lk[0] - cam[0], lk[1] - cam[1], lk[2] - cam[2]).normalize().multiplyScalar(o.d || .42);
  setNote({ p: [cam[0] + d.x, cam[1] + d.y, cam[2] + d.z], look: cam, glow: o.glow || 0, msg: o.msg || 0, roll: o.nroll || 0, tilt: o.tilt || 0, anchor: o.anchor });
  draw3D(ctx, { blur: o.blur ?? 14, bloom: .9, bloomR: 34 });
  drawLayer3D(ctx, NOTE_L);
  fingers(ctx, o.fingers || [[[-.068, -.03], .5], [[.068, .03], -2.6]], o.fscale || 1);
}

// ---- who sits in the cab (their lower bodies hidden by its body, drawn over them) ----
const SEATTOP = .5;
const pGirl = () => vw(CAB, [.04, palY(SEATTOP, HIN) + .12, .38]);
const pManC = (k = 1) => vw(CAB, [lerp(-1.02, -.7, k), palY(SEATTOP, HIN * 1.06) + .1, .32]);
function carPeople(ctx, t, o = {}) {
  const pg = pGirl(), pm = pManC(o.lean ?? 1), L = o.lit || INCAR;
  const fwd = vw(CAB, [3, 1, .38]);   // a point ahead of the car (where she looks)
  drawAll([[pm, () => who(ctx, MAN, pm, HIN * 1.06, sitD({ lean: (o.manLean ?? .16) * sgnTo(pm, pg), headTilt: .1 * sgnTo(pm, pg), arms: { L: ikA(-.16, -.3, 1), R: ikA(.18, -.34, -1) }, face: FACE(t, 3, o.manFace || lookTo(MENACE, pm, pg, .2)) }), L(pm))],
    [pg, () => who(ctx, GIRL, pg, HIN, sitD(Object.assign({ arms: { L: ikA(-.2, -.38, 1), R: ikA(.2, -.38, -1) }, face: FACE(t, 7, o.girlFace || lookTo(FROZEN, pg, fwd, .1)) }, o.girlOpts || {})), L(pg))]]);
  if (o.fg !== false) fgPass(ctx, [CAB.BODY]);
}
const B_WIN = [-1.75, 0, -2.42];          // Bablu at the driver's window
const B_D1 = [1.6, 0, -2.62];            // Bablu at the dispenser's face
// the shared state of the night at time t
function night(t, o = {}) {
  const u = clamp((t - 45.2) / 1.7) * 7, i = Math.min(6, Math.floor(u)), clock = t < 45.2 ? 7 : t > 46.9 ? 14 : 7 + i + ease(clamp((u - i) / .3));
  setMood('night', t, Object.assign({ noz: t > 18.5 ? 'tank' : 'holster', disp: t > 33.9 && t < 59 ? { mode: 'stuck', blink: Math.floor(t * 2.5) % 2 } : { mode: 'idle' }, clock }, o));
}

// ======================= S1 — 1 a.m., a petrol pump on the highway: a crane down out of the night to the lone lit canopy =======================
const S1a = 4.0;
shotAt(0, S1a, 'cut', (ctx, lt, t) => {
  _T = t; night(t);
  rig(t, [[-46, 34, -70], [2, 2, 0], 50], [[-15, 5.2, -27], [-1, 2.6, 1], 42], KS(lt, 0, S1a), { hand: .01 });
  draw3D(ctx, { bloom: .6 });
  const pc = [BCHAIR[0], palY(.48, HB), BCHAIR[2]];
  who(ctx, BABLU, pc, HB, sitSide(-1, { arms: { L: ikA(-.16, -.28, 1), R: ikA(.18, -.28, -1) }, face: FACE(t, 1, SOFT) }), BULBLIT(pc));
  finNight(ctx);
});
// ======================= S2 — the ₹500 note held up against the light; a dark smudge on its blank edge =======================
shotAt(S1a, ST(1), 'cut', (ctx, lt, t) => {
  _T = t; night(t); const k = KS(lt, 0, ST(1) - S1a);
  noteShot(ctx, t, [-1.0, 1.55, -2.9], [-0.7, 5.6, -0.9], { d: lerp(.5, .4, k), nroll: lerp(-.32, -.22, k) + Math.sin(t * 1.3) * .02, tilt: Math.sin(t * .9) * .12, glow: .25 + .35 * KE(t, CUE.note0 - .4, CUE.note0 + .4), fov: 40 });
  finNight(ctx, .6); fadeIO(ctx, lt, ST(1) - S1a, .12);
});

// ======================= S3 — Bablu alone at the pump, and his habit: every note held up to his bulb =======================
shotAt(ST(1), ST(2), 'cut', (ctx, lt, t) => {
  _T = t; night(t);
  rigPath(t, [[[-1.2, 2.6, -17], [-2.6, 1.6, -3.5], 46], [[-2.8, 1.6, -10.2], [-3.2, 1.3, -4.3], 42], [[-3.0, 1.7, -10.4], [-3.15, 1.45, -4.3], 38]], KS(lt, 0, ST(2) - ST(1)), { hand: .008 });
  draw3D(ctx, { bloom: .65 });
  const pc = [BCHAIR[0], palY(.48, HB), BCHAIR[2]], up = KE(t, CUE.uthakar1 - .6, CUE.uthakar1 + .1) * (1 - KE(t, 14.35, 14.8)), pick = KE(t, CUE.aadat1 - .3, CUE.aadat1 + .3);
  who(ctx, BABLU, pc, HB, sitSide(-1, { headTilt: lerp(.05, -.12, up), arms: { L: ikA(-.16, -.28, 1), R: ikA(lerp(.2, .34, up), lerp(-.34, -.68, up), -1) }, hands: { R: 'hold' },
    prop: pick > .5 ? PR(noteProp, { rot: lerp(-.2, -1.3, up), glow: up }) : null, face: FACE(t, 1, up > .5 ? look(SQUINT, [-.2, -.9]) : look(SOFT, [-.4, .2])) }), BULBLIT(pc));
  moths(ctx, t, BULBP, 5); finNight(ctx);
});

// ======================= S4 — a cab comes off the highway: it brakes, the nose dips, it rocks to a stop; Bablu gets up =======================
const S4a = 17.75;
const BWALK = [[15.35, [-3.0, 0, -4.35]], [16.35, [-1.45, 0, -4.45]], [17.4, [-1.6, 0, -2.6]], [17.75, B_WIN]];
shotAt(ST(2), S4a, 'cut', (ctx, lt, t) => {
  _T = t; night(t);
  const cp = vw(CAB, [0, .9, 0]); rig(t, [[-11.5, 1.25, -1.6], cp, 40], [[-10.6, 1.4, -1.7], cp, 40], KS(lt, 0, S4a - ST(2)), { hand: .008, look: L3(L3(cp, [-1.2, 1.0, -1.9], KE(t, 16.4, 17.6) * .5), [4, 1.2, -9], 1 - KE(t, 14.8, 15.9)) });
  draw3D(ctx, { bloom: .7 });
  const pc = [BCHAIR[0], palY(.48, HB), BCHAIR[2]];
  if (t < BWALK[0][0]) who(ctx, BABLU, pc, HB, sitSide(-1, { arms: { L: ikA(-.16, -.28, 1), R: ikA(.18, -.28, -1) }, face: FACE(t, 1, look(SOFT, [.6, 0])) }), BULBLIT(pc));
  else walker(ctx, BABLU, BWALK, HB, t, { face: FACE(t, 1, SOFT) }, p => CANP(p));
  carPeople(ctx, t, { lean: .4 }); headFlare(ctx, CAB, t < CABRUN.ts + .6 ? 1 : 0); finNight(ctx);
});
// ======================= S5 — through the driver's window: a girl at the wheel; behind her, a man bent close to her neck =======================
shotAt(S4a, ST(3), 'cut', (ctx, lt, t) => {
  _T = t; night(t);
  rig(t, [[-0.45, 1.22, -5.0], [-0.45, 1.12, -1.4], 34], [[-0.47, 1.2, -4.5], [-0.47, 1.12, -1.4], 33], KS(lt, 0, ST(3) - S4a), { hand: .006 });
  draw3D(ctx, { bloom: .6 });
  const g = KE(t, CUE.gardan2 - .2, CUE.gardan2 + .6);
  carPeople(ctx, t, { lean: lerp(.6, 1, g), manLean: lerp(.1, .22, g), girlFace: look(SCARED, [.2, .1]) });
  glint(ctx, vw(CAB, [-.3, .98, .3]), bump(t, CUE.gardan2 + .2, CUE.gardan2 + .9, .2));
  finNight(ctx);
});

// ======================= S6 — she hands him the note through the window; he lifts it into the light =======================
const S6a = 25.25;
shotAt(ST(3), S6a, 'cut', (ctx, lt, t) => {
  _T = t; night(t);
  rig(t, [[0.9, 1.5, -6.2], [-1.25, 1.2, -1.9], 40], [[0.7, 1.1, -5.6], [-1.45, 1.8, -2.2], 44], KS(lt, 1.6, S6a - ST(3)), { hand: .008 });
  draw3D(ctx, { bloom: .65 });
  const give = bump(t, CUE.diya3 - .7, CUE.diya3 + .25, .3), has = t > CUE.diya3, up = KE(t, CUE.roshni3 - .5, CUE.roshni3 + .3);
  const hw = [-1.35, 1.15, -2.14], bt = L3(hw, [-1.7, 2.05, -2.6], up);
  carPeople(ctx, t, { girlOpts: { ik: give > .05 ? { near: { p: L3(vw(CAB, [.2, 1.0, .5]), hw, give), hand: 'hold' } } : null, prop: give > .05 && !has ? PR(noteProp, { hand: hk(pGirl(), hw), rot: .3 }) : null } });
  who(ctx, BABLU, B_WIN, HB, { arms: { L: ikA(-.16, -.3, 1), R: ikA(.2, -.3, -1) }, ik: has ? { near: { p: bt, hand: 'hold' } } : (give > .5 ? { near: { p: hw, hand: 'open' } } : null),
    prop: has ? PR(noteProp, { hand: hk(B_WIN, bt), rot: lerp(-.1, -1.2, up), glow: up }) : null, face: FACE(t, 1, up > .4 ? look(SQUINT, [0, -1]) : lookTo(SOFT, B_WIN, pGirl())) }, CANP(B_WIN));
  finNight(ctx);
});
// ======================= S7 — on the note's blank edge, written in kajal: "मदद" =======================
shotAt(S6a, ST(4), 'cut', (ctx, lt, t) => {
  _T = t; night(t); const k = KS(t, S6a + .4, CUE.madad3 - .5);
  noteShot(ctx, t, [-0.95, 1.6, -2.75], [-1.2, 5.6, -0.9], { d: lerp(.42, .17, k), anchor: [lerp(0, -.052, k), lerp(0, -.012, k)], nroll: lerp(-.2, -.06, k) + Math.sin(t * 1.1) * .012, tilt: lerp(.12, 0, k),
    glow: .35 + .25 * k, msg: KE(t, CUE.madad3 - .45, CUE.madad3 + .35), fov: 40, blur: 16, fingers: [[[-.07, -.03], .5]], fscale: .55 });
  finNight(ctx, .6);
});

// ======================= S8 — his heart hammers; his face stays perfectly calm =======================
shotAt(ST(4), ST(5), 'cut', (ctx, lt, t) => {
  _T = t; night(t); const beat = heartPulse(t, [CUE.dil4, CUE.dil4 + .3, 29.9, 30.2]);
  rig(t, [[-4.6, 1.5, -1.0], [-1.75, 1.3, -2.42], 34], [[-4.3, 1.48, -1.15], [-1.75, 1.36, -2.42], 30], KS(lt, 0, ST(5) - ST(4)), { hand: .005 });
  CAM3.fov -= beat * 1.6; CAM3.updateProjectionMatrix();
  draw3D(ctx, { bloom: .6 });
  carPeople(ctx, t, { fg: true });
  const glance = bump(t, 30.3, 31.1, .2), ok = KE(t, CUE.shaant4 - .3, CUE.shaant4 + .3);
  who(ctx, BABLU, B_WIN, HB, { arms: { L: ikA(-.18, -.34, 1), R: ikA(.22, -.36, -1) }, hands: { L: 'hold' }, prop: PR(noteProp, { hand: 'L', rot: .2 }),
    face: FACE(t, 1, ok > .5 ? look(POLITE, [.5, .1]) : look(CALM, [lerp(.5, -.3, glance), lerp(.05, .25, glance)])) }, CANP(B_WIN));
  vignetteRed(ctx, beat); finNight(ctx);
});

// ======================= S9 — "Madam, the machine's stuck… two minutes." The nozzle stays in the tank =======================
const S9a = 35.85;
shotAt(ST(5), S9a, 'cut', (ctx, lt, t) => {
  _T = t; night(t);
  rig(t, [[0.4, 1.5, -6.4], [-1.2, 1.15, -2.0], 40], [[0.25, 1.45, -5.7], [-1.25, 1.15, -2.0], 39], KS(lt, 0, S9a - ST(5)), { hand: .008 });
  draw3D(ctx, { bloom: .65 });
  carPeople(ctx, t);
  const talking = t < 35.6, thumb = bump(t, CUE.atak5 - .2, 35.2, .3);
  who(ctx, BABLU, B_WIN, HB, { arms: { L: ikA(-.2, -.36, 1), R: thumb > .3 ? ikA(.36, -.62, -1) : ikA(.22, -.4, -1) }, hands: { R: thumb > .3 ? 'thumb' : 'open' },
    face: FACE(t, 1, talking ? TALK(t, lookTo(POLITE, B_WIN, pGirl()), 1) : lookTo(POLITE, B_WIN, pGirl())) }, CANP(B_WIN));
  finNight(ctx);
});
shotAt(S9a, ST(6), 'cut', (ctx, lt, t) => {   // close: the nozzle left locked in the tank, the hose taut back to the machine
  _T = t; night(t);
  rig(t, [[2.0, 1.15, -4.7], [0.65, .8, -2.0], 34], [[1.8, 1.05, -4.2], [0.65, .78, -2.0], 30], KS(lt, 0, ST(6) - S9a), { hand: .006 });
  draw3D(ctx, { bloom: .65 });
  finNight(ctx);
});

// ======================= S10 — the man in the back shouts; Bablu keeps hitting the machine =======================
const S10a = 40.85;
shotAt(ST(6), S10a, 'cut', (ctx, lt, t) => {
  _T = t; night(t);
  rig(t, [[1.9, 1.25, -5.6], [-0.2, 1.12, -1.5], 34], [[1.7, 1.22, -5.0], [-0.25, 1.12, -1.5], 32], KS(lt, 0, S10a - ST(6)), { hand: .01, roll: -.03 });
  draw3D(ctx, { bloom: .6 });
  const sh = t > CUE.chillaya6 - .3;
  carPeople(ctx, t, { lean: 1, manLean: sh ? .26 : .14, manFace: sh ? TALK(t, look(SHOUT, [-.6, 0]), 3) : look(MENACE, [-.5, 0]), girlFace: look(SCARED, [.1, .2]) });
  finNight(ctx);
});
const THUMPS = [CUE.thokta6 - .05, 41.5, 41.95, 42.45, 42.95, 43.45, 43.95, 44.45];
const thumpK = t => heartPulse(t, THUMPS);
shotAt(S10a, 42.3, 'cut', (ctx, lt, t) => {
  _T = t; night(t); const k = thumpK(t);
  D1.position.x = 2.6 + k * .012;
  rig(t, [[2.4, 1.55, -7.6], [2.1, 1.3, -2.8], 40], [[2.35, 1.5, -6.9], [2.1, 1.35, -2.8], 38], KS(lt, 0, 42.3 - S10a), { hand: .008, shake: k * .01 });
  draw3D(ctx, { bloom: .65 });
  const hit = THUMPS.reduce((a, b) => t >= b - .18 ? b : a, 0), ph = clamp((t - (hit - .18)) / .45);
  const fy = 1.85 - Math.sin(ph * Math.PI) * .02, fist = [1.98, ph < .4 ? lerp(1.95, 1.55, ph / .4) : lerp(1.55, 1.8, (ph - .4) / .6), -3.0];
  who(ctx, BABLU, B_D1, HB, { arms: { L: ikA(-.2, -.36, 1), R: ikA(.22, -.36, -1) }, ik: { near: { p: fist, hand: 'fist' } }, face: FACE(t, 1, look(CALM, [-.2, -.2])) }, CANP(B_D1));
  D1.position.x = 2.6; finNight(ctx);
});
// ======================= S11 — in his pocket, the call to 112 keeps running =======================
shotAt(42.3, ST(7), 'cut', (ctx, lt, t) => {
  _T = t; night(t, { phone: true, near: .01 }); setCall(102 + (t - 42.3)); const k = thumpK(t);
  PHONEG.position.set(300, 1.2 - k * .006, 0); PHONEG.ph.rotation.z = .08 + k * .03;
  const zz = lerp(.44, .36, KS(lt, 0, ST(7) - 42.3));
  cam3(add3([299.99, 1.15, zz], HAND(t, .002)), [299.98, 1.15, 0], 40, -.04);
  draw3D(ctx, { bloom: .8, bloomR: 20 });
  finNight(ctx, .55);
});

// ======================= S12 — seven minutes… each one like an hour =======================
const S12a = 46.95;
shotAt(ST(7), S12a, 'cut', (ctx, lt, t) => {   // the office clock: the minute hand ticks round, 1:07 … 1:14
  _T = t; night(t);
  rig(t, [[3.4, 2.36, 7.75], [3.4, 2.35, 9.44], 40], [[3.38, 2.35, 8.05], [3.4, 2.35, 9.44], 40], KS(lt, 0, S12a - ST(7)), { hand: .003 });
  draw3D(ctx, { bloom: .6 }); finNight(ctx);
});
shotAt(S12a, ST(8), 'cut', (ctx, lt, t) => {   // high and wide from the road: the cab going nowhere, Bablu at his machine, the empty highway
  _T = t; night(t);
  rig(t, [[-4.2, 4.2, -10.5], [0.4, 1.0, -1.8], 44], [[-3.8, 3.8, -9.6], [0.4, 1.0, -1.8], 42], KS(lt, 0, ST(8) - S12a), { hand: .006 });
  draw3D(ctx, { bloom: .65 });
  carPeople(ctx, t, { lean: .9 });
  const tap = Math.sin(t * 9) > .6 ? 1 : 0;
  who(ctx, BABLU, B_D1, HB, { arms: { L: ikA(-.2, -.36, 1), R: ikA(.22, -.36, -1) }, ik: { near: { p: [1.98, 1.6 - tap * .06, -3.0], hand: 'open' } }, face: FACE(t, 1, look(CALM, [-.2, -.2])) }, CANP(B_D1));
  finNight(ctx);
});

// ======================= S13 — then blue and red lights: a police jeep swings in off the highway =======================
const S13a = 50.4;
shotAt(ST(8), S13a, 'cut', (ctx, lt, t) => {
  _T = t; night(t, { exp: 1.5 });
  const jp = vw(JEEP, [0, 1, 0]);
  rig(t, [[9.4, .9, -7.4], jp, 46], [[8.0, 1.1, -6.8], L3(jp, [1.8, 1.0, -1.4], .4), 46], KS(lt, .15, S13a - ST(8) - .2), { hand: .01, look: L3(jp, [1.8, 1.0, -1.4], KE(t, 49.6, 50.3) * .4), shake: t > JEEPRUN.ts - .1 && t < JEEPRUN.ts + .3 ? .006 : 0 });
  draw3D(ctx, { bloom: .85 });
  carPeople(ctx, t, { lean: .7, manFace: look(CAUGHTM, [-.6, 0]), lit: p => POLP(p, t, { amb: '#9ea8d4' }) });
  who(ctx, BABLU, B_D1, HB, { arms: { L: ikA(-.2, -.36, 1), R: ikA(.22, -.36, -1) }, face: FACE(t, 1, look(SOFT, [.7, 0])) }, POLP(B_D1, t));
  polWash(ctx, t, .9); finNight(ctx, .6);
});
// ======================= S14 — the inspector twists the knife out of the man's hand =======================
const pMan = [0.25, 0, -2.6], pC1 = [-0.75, 0, -2.62], pC2 = [1.25, 0, -2.6];
shotAt(S13a, ST(9), 'cut', (ctx, lt, t) => {
  _T = t; night(t);
  rig(t, [[0.3, 1.65, -9.4], [0.25, 1.25, -2.4], 42], [[0.3, 1.55, -8.5], [0.25, 1.3, -2.4], 40], KS(lt, 0, ST(9) - S13a), { hand: .01 });
  draw3D(ctx, { bloom: .75 });
  const grab = KE(t, CUE.chaaku8 - .5, CUE.chaaku8), snatch = KE(t, CUE.chheen8 - .1, CUE.chheen8 + .45), held = t > CUE.chheen8 + .1;
  const knifeUp = [lerp(.05, -.15, grab), lerp(1.55, 1.95, grab), -2.62];
  const mo = pose3D(MAN, pMan, HM, { t: _T, arms: { L: ikA(-.2, -.36, 1), R: ikA(.22, -.36, -1) }, ik: { far: { p: [lerp(.7, .95, grab), 1.0, -2.62] }, near: { p: held ? [.0, 1.35, -2.62] : knifeUp, hand: held ? 'open' : 'fist' } }, prop: held ? null : PR(knifeProp, { hand: hk(pMan, knifeUp), rot: -.4 }), face: FACE(t, 3, held ? SAD : look(CAUGHTM, [-.5, -.1])) });
  const kw = held ? L3(knifeUp, [-1.5, 2.0, -2.62], snatch) : knifeUp;
  drawAll([[pMan, () => stickLit(ctx, mo, POLP(pMan, t))],
    [pC1, () => who(ctx, COP1, pC1, HC1, { arms: { L: ikA(-.2, -.36, 1), R: ikA(.22, -.36, -1) }, ik: { near: { p: kw, hand: held ? 'hold' : 'fist' } }, prop: held ? PR(knifeProp, { hand: hk(pC1, kw), rot: -.6 }) : null, face: FACE(t, 4, look(STERN, [.6, -.1])) }, POLP(pC1, t))],
    [pC2, () => who(ctx, COP2, pC2, HC2, { arms: { L: ikA(-.2, -.36, 1), R: ikA(.22, -.36, -1) }, ik: { near: { p: [.85, 1.05, -2.62], hand: 'fist' } }, face: FACE(t, 5, look(STERN, [-.6, 0])) }, POLP(pC2, t))]]);
  polWash(ctx, t, .7); finNight(ctx);
});

// ======================= S15 — "Why did you look at the note?" He laughs: "a fake note once cost me a month's pay, madam." =======================
const pG2 = [-0.55, 0, -2.62], pB2 = [0.7, 0, -2.58];
shotAt(ST(9), ST(10), 'cut', (ctx, lt, t) => {
  _T = t; night(t);
  rigPath(t, [[[0.1, 1.55, -8.4], [0.1, 1.2, -2.5], 40], [[0.2, 1.5, -7.2], [0.12, 1.25, -2.5], 38], [[0.75, 1.5, -5.6], [0.6, 1.3, -2.5], 35]], KS(lt, 0, ST(10) - ST(9)), { hand: .007 });
  draw3D(ctx, { bloom: .7 });
  // behind them, the constable walks the man to the jeep
  const away = KE(t, 52.8, 58.5), pMw = L3([1.8, 0, -1.9], [4.6, 0, -1.6], away);
  if (lt < 3.4) drawAll([[pMw, () => who(ctx, MAN, pMw, HM, { arms: { L: ikA(-.06, -.4, 1), R: ikA(.06, -.4, -1) }, face: FACE(t, 3, SAD) }, POLP(pMw, t, { alpha: .9 }))],
    [add3(pMw, [.8, 0, .05]), () => who(ctx, COP2, add3(pMw, [.8, 0, .05]), HC2, { arms: { L: ikA(-.2, -.36, 1), R: ikA(.22, -.36, -1) }, face: FACE(t, 5, STERN) }, POLP(pMw, t))]]);
  const ask = t > CUE.poocha9 - .3 && t < 54.9, laugh = t > CUE.hansa9 - .4 && t < CUE.hansa9 + 1.1, tell = t > 56.0 && t < 58.9;
  drawAll([[pG2, () => who(ctx, GIRL, pG2, HG, { arms: { L: ikA(-.2, -.38, 1), R: ask ? ikA(.06, -.5, -1) : ikA(.2, -.38, -1) }, hands: { R: ask ? 'open' : 'relaxed' }, face: FACE(t, 7, ask ? TALK(t, lookTo(ASK, pG2, pB2), 2) : t > 57.4 ? lookTo(KINDG, pG2, pB2) : lookTo(SOFT, pG2, pB2)) }, CANP(pG2))],
    [pB2, () => who(ctx, BABLU, pB2, HB, { arms: { L: laugh ? ikA(-.08, -.98, 1) : ikA(-.2, -.36, 1), R: tell ? ikA(.3, -.55, -1) : ikA(.22, -.36, -1) }, hands: { L: laugh ? 'open' : 'relaxed', R: tell ? 'open' : 'relaxed' },
      face: FACE(t, 1, laugh ? LAUGH : tell ? TALK(t, lookTo(KINDG, pB2, pG2), 1) : lookTo(SOFT, pB2, pG2)) }, CANP(pB2))]]);
  polWash(ctx, t, .35 * (1 - away)); finNight(ctx);
});

// ======================= S16 — the moral: later, alone again, the next note up to his bulb; a crane up and away into the night =======================
shotAt(ST(10), END, 'cut', (ctx, lt, t) => {
  _T = t; const dur = END - ST(10);
  night(t, { cab: false, jeep: false, clock: 52 });
  rigPath(t, [[[-2.9, 1.6, -8.6], [-3.1, 1.35, -4.3], 40], [[-2.2, 3.2, -16], [-3.0, 1.8, -3], 46], [[-12, 22, -48], [-1, 2, 0], 50]], KS(lt, .3, dur + .4), { hand: .006 });
  draw3D(ctx, { bloom: .6 });
  const pc = [BCHAIR[0], palY(.48, HB), BCHAIR[2]], up = KE(t, 59.8, 60.8);
  who(ctx, BABLU, pc, HB, sitSide(-1, { headTilt: lerp(0, -.12, up), arms: { L: ikA(-.16, -.28, 1), R: ikA(lerp(.2, .34, up), lerp(-.34, -.68, up), -1) }, hands: { R: 'hold' }, prop: PR(noteProp, { rot: lerp(-.2, -1.3, up), glow: up }), face: FACE(t, 1, up > .5 ? look(SQUINT, [-.2, -.9]) : SOFT) }), BULBLIT(pc));
  moths(ctx, t, BULBP, 5); finNight(ctx); fadeIO(ctx, lt, dur, .25, 1.6);
});
