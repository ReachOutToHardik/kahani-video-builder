// ---------- shots: "चाणक्य का दीया" — a Greek envoy finds the empire's great minister in a mud hut, and learns what a lamp is worth ----------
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
const HC = 1.6, HE = 1.72, HG = 1.76;
const pC = [DESK[0], palY(.03, HC), DESK[1] - .46];                  // Chanakya, cross-legged behind the chowki
const pEs = [STOOL[0], .44 - .3125 * HE, STOOL[1]];                   // the envoy on the reed stool
const END = 65.4;
const SOFT = { eyes: 'normal', mouth: 'soft' };
const FOCUS = { eyes: 'normal', mouth: 'flat', browAng: -.12, look: [.1, .75] };     // eyes down on the leaf
const CALM = { eyes: 'normal', mouth: 'soft', browAng: .05 };
const SMILE = { eyes: 'normal', mouth: 'smile', browAng: .08 };
const BLOW = { eyes: 'normal', mouth: 'pout', browAng: -.05, look: [-.8, .5] };
const AWED = { eyes: 'wide', mouth: 'o', browUp: .7 };
const DREAMY = { eyes: 'happy', mouth: 'smile' };
const HUFF = { eyes: 'normal', mouth: 'talk', browAng: -.4 };
const MOVED = { eyes: 'normal', mouth: 'soft', browAng: .3, browUp: .35 };
const chan = (ctx, t, o = {}, lit) => who(ctx, CHANAKYA, pC, HC, sitD(Object.assign({ arms: { L: ikA(-.16, -.3, 1), R: ikA(.18, -.3, -1) }, face: FACE(t, 3, CALM) }, o)), lit);
const envoySit = (ctx, t, o = {}, lit) => who(ctx, ENVOY, pEs, HE, sitSide(1, Object.assign({ arms: { L: ikA(-.16, -.27, 1), R: ikA(.18, -.28, -1) }, face: FACE(t, 5, SOFT) }, o)), lit);

// ---- the light on them ----
const LAMPP = (top, o = {}) => Object.assign({ amb: '#9a8ab0', key: top, keyCol: 'rgba(255,168,80,.6)', shade: 'rgba(20,16,60,.45)', warm: top, warmR: 1000, warmCol: 'rgba(255,150,60,.26)', rim: .22 }, o);
const MOONL2 = (o = {}) => Object.assign({ amb: '#6a7cc8', key: [-.85, 1.4, 3.5], keyCol: 'rgba(130,160,255,.4)', shade: 'rgba(4,8,40,.5)', rim: .3 }, o);
const TORCHP = (p, tp, o = {}) => Object.assign({ amb: '#6a78c0', key: tp, keyCol: 'rgba(255,160,80,.55)', shade: 'rgba(4,4,20,.6)', warm: tp, warmR: 900, warmCol: 'rgba(255,140,60,.24)', rim: .3 }, o);
const DUSKP = (p, o = {}) => Object.assign({ amb: '#e6d2c6', key: add3(p, [20, 5, -12]), keyCol: 'rgba(255,170,100,.55)', shade: 'rgba(40,20,40,.4)' }, o);
const DREAMP = (p, o = {}) => Object.assign({ amb: '#f2dcb8', key: [PX, 3, -19], keyCol: 'rgba(255,220,150,.5)', shade: 'rgba(40,20,10,.32)', warm: [PX, 2, -18], warmR: 1300, warmCol: 'rgba(255,200,120,.2)' }, o);
const finNight = (ctx, k = 1) => finish(ctx, k * .7, 'rgba(2,4,20,', '#3a5aff', .16);
const finLamp = (ctx, k = 1.05) => finish(ctx, k * .65, 'rgba(6,6,24,', '#ffa860', .12);
const finDusk = (ctx, k = .7) => finish(ctx, k, 'rgba(30,12,10,', '#ffb070', .16);
function finDream(ctx) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen'; const g = ctx.createRadialGradient(W / 2, H / 2, H * .22, W / 2, H / 2, H * .6); g.addColorStop(0, 'rgba(255,220,160,0)'); g.addColorStop(1, 'rgba(255,220,160,.5)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); finish(ctx, .5, 'rgba(40,20,0,', '#ffd890', .22); }

// ---- 2D effects ----
function fireflies(ctx, t, n = 14, seed = 5, box = [80, 500, 1000, 1500]) { const R = rng(seed); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) { const x = box[0] + (R() * (box[2] - box[0]) + Math.sin(t * .5 + i) * 60), y = box[1] + (R() * (box[3] - box[1]) + Math.cos(t * .4 + i * 2) * 40), a = Math.max(0, Math.sin(t * (1.3 + R()) + i * 3)) ** 2;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 18); g.addColorStop(0, `rgba(220,255,140,${.9 * a})`); g.addColorStop(1, 'rgba(220,255,140,0)'); ctx.fillStyle = g; ctx.fillRect(x - 18, y - 18, 36, 36); } ctx.restore(); }
function smokeWisp(ctx, pW, t0, t, k = 1) { const dt = t - t0; if (dt < 0 || dt > 3.2) return; const c = scr(pW); if (c[2] > 1) return; const d = scr([pW[0], pW[1] + .1, pW[2]]), s = Math.abs(c[1] - d[1]) * 10;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineCap = 'round'; for (let j = 0; j < 3; j++) { ctx.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24, y = c[1] - u * s * (.4 + dt * .35), x = c[0] + Math.sin(u * 6 + t * 2 + j) * s * .05 * u * (1 + dt); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.lineWidth = s * (.012 + j * .006); ctx.strokeStyle = `rgba(200,200,210,${(.35 - j * .08) * k * Math.max(0, 1 - dt / 3.2)})`; ctx.filter = `blur(${2 + j * 3 + dt * 3}px)`; ctx.stroke(); } ctx.restore(); }
function sparks(ctx, pW, t, on) { if (!on) return; const c = scr(pW); if (c[2] > 1) return; const R = rng(Math.floor(t * 14)); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 9; i++) { const a = R() * TAU, r = 10 + R() * 60; ctx.strokeStyle = `rgba(255,${180 + R() * 70},90,${.5 + R() * .5})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r); ctx.stroke(); }
  const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], 90); g.addColorStop(0, 'rgba(255,200,120,.5)'); g.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = g; ctx.fillRect(c[0] - 90, c[1] - 90, 180, 180); ctx.restore(); }
function motes(ctx, pW, t, n = 30) { const c = scr(pW); if (c[2] > 1) return; const R = rng(9); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) { const a = R() * TAU, r = 60 + R() * 380, x = c[0] + Math.cos(a + t * .05) * r, y = c[1] - 100 + Math.sin(a) * r * .8 - ((t * (8 + R() * 10)) % 200); ctx.fillStyle = `rgba(255,220,170,${.25 + .35 * Math.abs(Math.sin(t + i))})`; ctx.beginPath(); ctx.arc(x, y, 1.3 + R() * 1.8, 0, TAU); ctx.fill(); } ctx.restore(); }
// a guard carrying a torch, and the torch's 3D light that goes with it
const torchTip = (p) => add3(p, [.12, 1.95, .1]);
function guard(ctx, pr, keys, t, lit, o = {}) { return walker(ctx, pr, keys, HG, t, Object.assign({ prop: props(PR(torchProp, { t }), PR(spearProp, {})), armsFn: (a) => ({ L: a.L, R: ikA(.2, -.62, -1) }) }, o), lit); }

// ======================= S0 — the hook: a foreign envoy at the door; the great minister blows out the lamp =======================
const S0a = 3.3;
const ENV_PATH = [[0, [-.4, GY, 11.5]], [S0a, [-.7, GY, 6.8]]], G1_PATH = [[0, [-1.6, GY, 12.6]], [S0a, [-1.9, GY, 7.9]]], G2_PATH = [[0, [.9, GY, 12.4]], [S0a, [.6, GY, 7.7]]];
shotAt(0, S0a, 'cut', (ctx, lt, t) => {   // the bank at night: the envoy between two torch-bearers, walking up the path to a hut with one lit window; the Ganga silver behind
  _T = t; const g1 = track(t, G1_PATH).p, g2 = track(t, G2_PATH).p;
  setMood('night', t, { sun: 3.0, hemi: 1.1, exp: 1.7, torches: [torchTip(g1), torchTip(g2)] });
  rig(t, [[2.6, 2.3, 20.5], [-.4, 1.3, 1.0], 40], [[2.3, 2.1, 18.8], [-.4, 1.3, 1.0], 38], KS(lt, 0, S0a));
  draw3D(ctx, { bloom: .6 });
  drawAll([[g1, () => guard(ctx, GUARD, G1_PATH, t, TORCHP(g1, torchTip(g1)))], [g2, () => guard(ctx, GUARD2, G2_PATH, t, TORCHP(g2, torchTip(g2)))],
    [track(t, ENV_PATH).p, () => walker(ctx, ENVOY, ENV_PATH, HE, t, { face: FACE(t, 5, look(SOFT, [0, -.2])) }, p => TORCHP(p, torchTip(g1)))]]);
  fireflies(ctx, t, 16, 5, [60, 700, 1020, 1500]); finNight(ctx);
});
shotAt(S0a, ST(1), 'cut', (ctx, lt, t) => {   // inside, from where the front wall would be: Chanakya at his leaves; the envoy at the door; he leans — and blows the lamp out
  _T = t; const k = KE(t, CUE.bujha0 - .5, CUE.bujha0), out = t > CUE.bujha0 + .1;
  setMood('night', t, { cut: true, raj: out ? 0 : 1, blow: k, doorL: 1.4 });
  rig(t, [[.2, 1.5, 6.4], [-.2, .95, -.4], 40], [[.15, 1.46, 5.9], [-.2, .95, -.4], 38], KS(lt, 0, ST(1) - S0a));
  draw3D(ctx, { bloom: .55 });
  const lit = out ? MOONL2() : LAMPP(RAJTOP);
  drawAll([[pC, () => chan(ctx, t, { headTilt: lerp(0, -.12, k), lean: lerp(0, -.08, k), face: FACE(t, 3, k > .2 ? BLOW : look(CALM, [-.7, .1])) }, lit)],
    [[-.85, 0, 1.45], () => who(ctx, ENVOY, [-.85, 0, 1.45], HE, { flip: 1, face: FACE(t, 5, look(t > CUE.bujha0 ? AWED : SOFT, [.6, .1])) }, out ? MOONL2({ amb: '#2c3460' }) : LAMPP(RAJTOP, { keyCol: 'rgba(255,168,80,.4)' }))]]);
  fgPass(ctx, [DESKG]); smokeWisp(ctx, RAJTOP, CUE.bujha0, t); motes(ctx, RAJTOP, t, out ? 0 : 20);
  out ? finNight(ctx, 1.3) : finLamp(ctx);
});

// ======================= S1 — what he had pictured: the minister of an empire in a palace of gold, a hundred servants =======================
const S1a = 10.4;
shotAt(ST(1), S1a, 'cut', (ctx, lt, t) => {   // dusk on the bank, hours earlier: he walks along the Ganga, smiling, imagining
  _T = t; setMood('dusk', t, {});
  const E = [[ST(1), [5.2, GY, -3.4]], [S1a, [8.6, GY, -3.6]]], G1 = [[ST(1), [3.6, GY, -3.2]], [S1a, [7.0, GY, -3.4]]];
  rig(t, [[6.0, 1.45, 3.2], [7.0, .9, -5.0], 46], [[7.2, 1.42, 3.0], [8.0, .9, -5.0], 44], KS(lt, 0, S1a - ST(1)));
  draw3D(ctx, { bloom: .6 });
  drawAll([[track(t, G1).p, () => walker(ctx, GUARD, G1, HG, t, { prop: PR(spearProp, {}) }, p => DUSKP(p))],
    [track(t, E).p, () => walker(ctx, ENVOY, E, HE, t, { headTilt: .08, face: FACE(t, 5, look(DREAMY, [.3, -.6])) }, p => DUSKP(p))]]);
  finDusk(ctx);
});
shotAt(S1a, ST(2), 'cut', (ctx, lt, t) => {   // the dream: a hall of polished pillars, lamps on tall stands, attendants bowing; the gold doors swing open
  _T = t; setMood('dream', t, { gold: KE(t, CUE.sone1 - .3, CUE.sone1 + 1.3) });
  rig(t, [[PX, 1.7, 12], [PX, 2.0, -20], 50], [[PX, 1.6, 2.5], [PX, 2.1, -20], 50], KS(lt, 0, ST(2) - S1a));
  draw3D(ctx, { bloom: .8 });
  const crowd = []; for (let i = 0; i < 14; i++) { const sx = i % 2 ? 1 : -1, z = 8 - Math.floor(i / 2) * 4.4, bow = KE(t, CUE.naukar1 - 1 + i * .05, CUE.naukar1 - .3 + i * .05);
    crowd.push([i % 3 === 1 ? ATT_F : ATT_M, [PX + sx * 2.6, 0, z], i % 3 === 1 ? 1.56 : 1.7, { flip: -sx, lean: bow * .25 * -sx * 0 + bow * .2, headTilt: bow * .15, prop: i % 4 === 0 ? PR(trayProp, {}) : PR(chauriProp, { t, seed: i }), arms: { L: ikA(-.14, -.32, 1), R: ikA(.2, -.62, -1) }, face: { eyes: bow > .5 ? 'happy' : 'normal', mouth: 'smile' } }]); }
  crowdPass(ctx, crowd, DREAMP([PX, 0, 0]), { blur: 1.2, near: 1.2, dim: 1.05, sat: 1 });
  finDream(ctx); fadeIO(ctx, lt, ST(2) - S1a, .4, 0, '255,230,180');
});

// ======================= S2 — what he found: a little hut on the Ganga; inside, by a lamp, the minister writing on palm leaves =======================
const S2a = 18.9;
shotAt(ST(2), S2a, 'cut', (ctx, lt, t) => {   // the envoy stops on the path: the hut, the river, the moon
  _T = t; const E = [[ST(2), [.2, GY, 9.0]], [16.4, [-.1, GY, 7.6]]], G1 = [[ST(2), [-1.2, GY, 9.8]], [16.6, [-1.5, GY, 8.4]]], g1 = track(t, G1).p;
  setMood('night', t, { sun: 3.0, hemi: 1.1, exp: 1.7, torches: [torchTip(g1)] });
  rig(t, [[3.8, 2.4, 14.5], [-.3, 1.3, -1.5], 42], [[3.4, 2.1, 12.8], [-.3, 1.3, -1.5], 40], KS(lt, 0, S2a - ST(2)));
  draw3D(ctx, { bloom: .6 });
  drawAll([[g1, () => guard(ctx, GUARD, G1, t, TORCHP(g1, torchTip(g1)))],
    [track(t, E).p, () => walker(ctx, ENVOY, E, HE, t, { face: FACE(t, 5, look(t > CUE.kutiya2 - .2 ? AWED : SOFT, [-.3, -.2])) }, p => TORCHP(p, torchTip(g1)))]]);
  fireflies(ctx, t, 18, 7, [60, 600, 1020, 1500]); finNight(ctx);
});
shotAt(S2a, ST(3), 'cut', (ctx, lt, t) => {   // inside: the lamp, the leaf, the stylus scratching
  _T = t; setMood('night', t, { cut: true, raj: 1 });
  rig(t, [[.55, 1.15, 2.2], [.2, .78, -1.0], 38], [[.45, 1.08, 1.75], [.2, .78, -1.0], 34], KS(lt, 0, ST(3) - S2a), { hand: .006 });
  draw3D(ctx, { bloom: .55 });
  const wr = Math.sin(t * 7) * .02;
  chan(ctx, t, { headTilt: .12, arms: { L: ikA(-.08, -.36, 1), R: ikA(.06 + wr, -.37 + Math.abs(wr), -1) }, prop: PR(stylusProp, { styWob: wr * 4 }), face: FACE(t, 3, FOCUS) }, LAMPP(RAJTOP));
  fgPass(ctx, [DESKG]); motes(ctx, RAJTOP, t, 26); finLamp(ctx);
});

// ======================= S3 — the envoy ducks in; Chanakya looks up — and blows the lamp out =======================
const S3a = 25.9;
shotAt(ST(3), S3a, 'cut', (ctx, lt, t) => {   // from the back of the hut: the low door, the envoy stooping through it in the moonlight
  _T = t; setMood('night', t, { raj: 1, doorL: 1.5 });
  rig(t, [[1.45, 1.35, -1.55], [-.85, 1.1, 2.0], 46], [[1.35, 1.32, -1.35], [-.85, 1.05, 2.0], 44], KS(lt, 0, S3a - ST(3)));
  draw3D(ctx, { bloom: .55 });
  const E = [[ST(3), [-.85, 0, 3.0]], [24.4, [-.85, 0, 1.2]]], duck = bump(t, 23.3, 24.0, .3);
  walker(ctx, ENVOY, E, HE, t, { lean: duck * .35, headTilt: duck * .2, face: FACE(t, 5, look(SOFT, [.4, .1])) }, p => LAMPP(RAJTOP, { keyCol: 'rgba(255,168,80,.45)' }));
  finLamp(ctx);
});
shotAt(S3a, ST(4), 'cut', (ctx, lt, t) => {   // close: he looks at the envoy, leans to the brass lamp, and blows — the flame bends, gutters, dies
  _T = t; const k = KE(t, CUE.phoonk3, CUE.bujha3 - .1), out = t > CUE.bujha3;
  setMood('night', t, { cut: true, raj: out ? 0 : 1, blow: k });
  rig(t, [[-.05, 1.0, 1.75], [.0, .78, -1.0], 34], [[-.1, .98, 1.45], [-.02, .76, -1.0], 31], KS(lt, 0, ST(4) - S3a), { hand: .005 });
  draw3D(ctx, { bloom: .55 });
  chan(ctx, t, { headTilt: lerp(0, -.14, k), lean: lerp(0, -.1, k), face: FACE(t, 3, k > .05 ? BLOW : look(CALM, [-.8, -.1])) }, out ? MOONL2() : LAMPP(RAJTOP));
  fgPass(ctx, [DESKG]); smokeWisp(ctx, RAJTOP, CUE.bujha3, t, 1.2); out ? finNight(ctx, 1.3) : finLamp(ctx);
});

// ======================= S4 — without a word, he lights the other lamp: "बैठिए।" =======================
shotAt(ST(4), ST(5), 'cut', (ctx, lt, t) => {
  _T = t; const lit = t > CUE.jalaya4 - .2, sp = t > CUE.doosra4 - .3 && t < CUE.jalaya4 - .1;
  setMood('night', t, { cut: true, raj: 0, apna: lit ? KE(t, CUE.jalaya4 - .2, CUE.jalaya4 + .3) : 0 });
  rig(t, [[.45, 1.1, 2.4], [.35, .82, -1.0], 38], [[.4, 1.08, 2.05], [.35, .84, -1.0], 36], KS(lt, 0, ST(5) - ST(4)));
  draw3D(ctx, { bloom: .55 });
  const sit = KE(t, CUE.baithiye4 - .2, CUE.baithiye4 + .3);
  chan(ctx, t, { arms: { L: ikA(lerp(-.16, -.42, sit), lerp(-.3, -.5, sit), 1), R: ikA(lit ? .18 : .32, lit ? -.3 : -.33, -1) }, hands: sit > .3 ? { L: 'open' } : {}, face: FACE(t, 3, sit > .3 ? TALK(t, look(CALM, [-.8, 0]), 3) : look(FOCUS, [.6, .6])) }, lit ? LAMPP(APNATOP) : MOONL2());
  fgPass(ctx, [DESKG]); sparks(ctx, APNATOP, t, sp && Math.floor(t * 6) % 2 === 0); lit ? finLamp(ctx) : finNight(ctx, 1.3);
});

// ======================= S5 — the envoy, stung: "मेरे आते ही रोशनी बदल दी?" =======================
shotAt(ST(5), ST(6), 'cut', (ctx, lt, t) => {
  _T = t; setMood('night', t, { cut: true, raj: 0, apna: 1 });
  rig(t, [[-.3, 1.45, 4.2], [-.75, 1.15, .3], 42], [[-.35, 1.43, 3.8], [-.78, 1.17, .3], 40], KS(lt, 0, ST(6) - ST(5)));
  draw3D(ctx, { bloom: .5 });
  const pt = KE(t, CUE.roshni5 - .6, CUE.roshni5);
  drawAll([[[-.95, 0, .55], () => who(ctx, ENVOY, [-.95, 0, .55], HE, { flip: 1, arms: { L: ikA(-.16, -.3, 1), R: ikA(lerp(.2, .42, pt), lerp(-.3, -.62, pt), -1) }, hands: pt > .3 ? { R: 'point' } : {}, face: FACE(t, 5, TALK(t, look(HUFF, [.8, .1]), 5)) }, LAMPP(APNATOP, { keyCol: 'rgba(255,168,80,.45)' }))],
    [pC, () => chan(ctx, t, { face: FACE(t, 3, look(CALM, [-.8, 0])) }, LAMPP(APNATOP))]]);
  fgPass(ctx, [DESKG]); finLamp(ctx);
});

// ======================= S6 — Chanakya smiles: "that lamp burned the state's oil, for the state's work" =======================
const S6a = 39.8, S6b = 42.4;
shotAt(ST(6), S6a, 'cut', (ctx, lt, t) => {
  _T = t; setMood('night', t, { cut: true, raj: 0, apna: 1 });
  rig(t, [[.25, 1.12, 2.1], [.3, .9, -1.0], 36], [[.2, 1.1, 1.8], [.3, .9, -1.0], 33], KS(lt, 0, S6a - ST(6)));
  draw3D(ctx, { bloom: .5 });
  const pt = KE(t, 38.8, 39.3);
  chan(ctx, t, { arms: { L: ikA(lerp(-.16, -.4, pt), lerp(-.3, -.42, pt), 1), R: ikA(.18, -.3, -1) }, hands: pt > .4 ? { L: 'point' } : {}, face: FACE(t, 3, TALK(t, look(SMILE, [-.6, .3]), 3)) }, LAMPP(APNATOP));
  fgPass(ctx, [DESKG]); finLamp(ctx);
});
shotAt(S6a, S6b, 'cut', (ctx, lt, t) => {   // the dead brass lamp, its plaque: राजकोष — the treasury's
  _T = t; setMood('night', t, { cut: true, raj: 0, apna: 1 });
  rig(t, [[RAJ[0] + .12, RAJ[1] + .3, RAJ[2] + .85], [RAJ[0], RAJ[1] + .12, RAJ[2] + .06], 24], [[RAJ[0] + .04, RAJ[1] + .13, RAJ[2] + .55], [RAJ[0], RAJ[1] + .035, RAJ[2] + .09], 16], KS(lt, 0, S6b - S6a), { hand: .003 });
  draw3D(ctx, { bloom: .5 }); smokeWisp(ctx, RAJTOP, S6a - 2.5, t, .5); finLamp(ctx, .9);
});
shotAt(S6b, ST(7), 'cut', (ctx, lt, t) => {   // the stack of state papers beside it
  _T = t; setMood('night', t, { cut: true, raj: 0, apna: 1 });
  rig(t, [[DESK[0] + .1, DESKY + .65, DESK[1] + .95], [DESK[0] + .2, DESKY + .02, DESK[1] - .05], 32], [[DESK[0] + .45, DESKY + .55, DESK[1] + .85], [DESK[0] + .4, DESKY + .02, DESK[1] - .1], 28], KS(lt, 0, ST(7) - S6b), { hand: .003 });
  draw3D(ctx, { bloom: .5 }); finLamp(ctx, .9);
});

// ======================= S7 — "what we speak of now is mine… so the oil will be mine too" =======================
const S7a = 47.1;
shotAt(ST(7), S7a, 'cut', (ctx, lt, t) => {
  _T = t; setMood('night', t, { cut: true, raj: 0, apna: 1 });
  rig(t, [[.35, 1.12, 2.0], [.3, .92, -1.0], 34], [[.32, 1.12, 1.75], [.3, .94, -1.0], 31], KS(lt, 0, S7a - ST(7)));
  draw3D(ctx, { bloom: .5 });
  const heart = KE(t, CUE.apni7 - .5, CUE.apni7);
  chan(ctx, t, { arms: { L: ikA(-.16, -.3, 1), R: ikA(lerp(.18, -.02, heart), lerp(-.3, -.52, heart), -1) }, face: FACE(t, 3, TALK(t, look(SMILE, [-.5, .1]), 3)) }, LAMPP(APNATOP));
  fgPass(ctx, [DESKG]); finLamp(ctx);
});
shotAt(S7a, ST(8), 'cut', (ctx, lt, t) => {   // his own lamp: a clay diya, a wick, a little oil
  _T = t; setMood('night', t, { cut: true, raj: 0, apna: 1 });
  rig(t, [[APNA[0] - .05, APNA[1] + .22, APNA[2] + .62], [APNA[0], APNA[1] + .06, APNA[2]], 30], [[APNA[0] - .02, APNA[1] + .14, APNA[2] + .45], [APNA[0], APNA[1] + .05, APNA[2]], 27], KS(lt, 0, ST(8) - S7a), { hand: .003 });
  draw3D(ctx, { bloom: .4 }); motes(ctx, APNATOP, t, 16); finLamp(ctx, .9);
});

// ======================= S8 — the envoy, quiet; then: "a land whose minister counts even a lamp's oil — no one can defeat it" =======================
const S8a = 53.6;
shotAt(ST(8), S8a, 'cut', (ctx, lt, t) => {   // the two of them, one small flame between: the envoy seated, looking from the dead lamp to the living one
  _T = t; setMood('night', t, { cut: true, raj: 0, apna: 1 });
  rig(t, [[-.45, 1.5, 4.4], [-.45, .9, -.8], 50], [[-.45, 1.45, 4.0], [-.45, .9, -.8], 48], KS(lt, 0, S8a - ST(8)));
  draw3D(ctx, { bloom: .55 });
  const lk = Math.sin((t - ST(8)) * 1.1);
  drawAll([[pEs, () => envoySit(ctx, t, { face: FACE(t, 5, look(MOVED, [lk > 0 ? .9 : .7, lk > 0 ? .5 : .3])) }, LAMPP(APNATOP, { keyCol: 'rgba(255,168,80,.45)' }))], [pC, () => chan(ctx, t, { face: FACE(t, 3, look(CALM, [-.8, .1])) }, LAMPP(APNATOP))]]);
  fgPass(ctx, [DESKG]); finLamp(ctx);
});
shotAt(S8a, ST(9), 'cut', (ctx, lt, t) => {   // closer on the envoy: his hand to his heart, a slow bow of the head
  _T = t; setMood('night', t, { cut: true, raj: 0, apna: 1 });
  rig(t, [[-.4, 1.3, 2.3], [-1.1, 1.05, -.6], 36], [[-.5, 1.28, 2.0], [-1.12, 1.07, -.6], 33], KS(lt, 0, ST(9) - S8a));
  draw3D(ctx, { bloom: .5 });
  const bow = KE(t, CUE.hara8 - .2, CUE.hara8 + .6);
  envoySit(ctx, t, { headTilt: bow * .18, lean: bow * .08, arms: { L: ikA(-.16, -.27, 1), R: ikA(-.02, -.52, -1) }, face: FACE(t, 5, TALK(t, look(MOVED, [.8, .2]), 5)) }, LAMPP(APNATOP, { keyCol: 'rgba(255,168,80,.5)' }));
  finLamp(ctx);
});

// ======================= S9 — the moral: through the hut's latticed window, one small flame; we rise over the thatch to the river and the sleeping city =======================
shotAt(ST(9), END, 'cut', (ctx, lt, t) => {
  _T = t; const dur = END - ST(9);
  setMood('night', t, { sun: 3.0, hemi: 1.1, exp: 1.7, raj: 0, apna: 1, doorL: .6 });
  rigPath(t, [[[1.15, 1.26, 3.0], [.9, .7, -.8], 40], [[2.0, 2.4, 8.0], [.6, 1.1, -1], 44], [[4.6, 8.5, 13.5], [-.5, -.5, -5], 46]], KS(lt, .4, dur));
  draw3D(ctx, { bloom: .65 });
  const show = 1 - KE(lt, 1.5, 3.0); if (show > 0) { ctx.save(); ctx.globalAlpha = show; drawAll([[pEs, () => envoySit(ctx, t, { face: FACE(t, 5, MOVED) }, LAMPP(APNATOP))], [pC, () => chan(ctx, t, { face: FACE(t, 3, SMILE) }, LAMPP(APNATOP))]]); ctx.restore(); fgPass(ctx, [FRONTG]); }
  fireflies(ctx, t, 18, 9, [60, 900, 1020, 1700]); finNight(ctx); fadeIO(ctx, lt, dur, .3, 1.4);
});
