// ---------- shots: "लालटेन" — 2 a.m. at a level crossing: a wedding car stalls on the rails; an old gatekeeper runs at the train with his lantern ----------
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
const HKK = 1.62, HGR = 1.72, HBR = 1.56, HDR = 1.68;
const END = 60.8;
const SOFT = { eyes: 'normal', mouth: 'soft' };
const DOZE = { eyes: 'half', mouth: 'soft', browAng: .05 };
const ALERT = { eyes: 'wide', mouth: 'o', browUp: .7 };
const SCARED = { eyes: 'wide', mouth: 'flat', browAng: .3, browUp: .5 };
const PANIC = { eyes: 'wide', mouth: 'o', browAng: .35, browUp: .6 };
const GRIT = { eyes: 'normal', mouth: 'flat', browAng: -.42 };
const STRAIN = { eyes: 'squint', mouth: 'flat', browAng: -.3 };
const PANT = { eyes: 'normal', mouth: 'o', browAng: .2 };
const KINDK = { eyes: 'happy', mouth: 'smile' };
const TEARY = { eyes: 'normal', mouth: 'wobble', browAng: .38, browUp: .3, tear: 1 };

// ---- the train's run: 18 m/s, brakes on "ब्रेक", stops 8 m short of the car on "रुकी" ----
const TV = 18, TB0 = CUE.brake6, TB1 = CUE.ruki7, TSTOP = -8, TD = TV * (TB1 - TB0) / 2;
const trainX = t => t < TB0 ? TSTOP - TD - TV * (TB0 - t) : t < TB1 ? (() => { const u = (t - TB0) / (TB1 - TB0); return TSTOP - TD + TD * (1 - (1 - u) * (1 - u)); })() : TSTOP;

// ---- light on them, grades ----
const HUTP = [5.6, 2.05, 3.3];
const NIGHTP = (p, o = {}) => Object.assign({ amb: '#7a88c8', key: [p[0] + 8, 9, p[2] - 10], keyCol: 'rgba(150,175,255,.4)', shade: 'rgba(6,10,40,.5)', rim: .28 }, o);
const BULBP = (p, o = {}) => Object.assign({ amb: '#8a8cc0', key: HUTP, keyCol: 'rgba(255,214,150,.55)', shade: 'rgba(8,10,40,.5)', warm: HUTP, warmR: 900, warmCol: 'rgba(255,190,110,.22)', rim: .25 }, o);
const LANTP = (p, o = {}) => Object.assign({ amb: '#7a7cb8', key: add3(p, [.3, 1.1, .4]), keyCol: 'rgba(255,150,70,.6)', shade: 'rgba(8,8,36,.5)', warm: add3(p, [.3, 1.0, .4]), warmR: 700, warmCol: 'rgba(255,120,50,.28)', rim: .25 }, o);
const BEAMP = (p, t, o = {}) => { const d = Math.max(1, p[0] - trainX(t)), k = clamp(40 / d); return Object.assign({ amb: '#8a90c8', key: [trainX(t), 4, 0], keyCol: `rgba(255,245,215,${(.25 + .6 * k).toFixed(3)})`, shade: 'rgba(8,10,40,.5)', rim: .3 + .4 * k, warm: [trainX(t), 3, 0], warmR: 1400, warmCol: `rgba(255,240,210,${(.35 * k).toFixed(3)})` }, o); };
const finNight = (ctx, k = .75) => finish(ctx, k, 'rgba(2,4,20,', '#3a5aff', .14);
const finDawn = (ctx, k = .5) => finish(ctx, k, 'rgba(40,20,30,', '#ffd0b0', .12);

// ---- camera moves and effects ----
function orbit(t, c, r, h, a0, a1, k, fov, lookY, o = {}) { const a = lerp(a0, a1, k); cam3(add3(add3(c, [Math.sin(a) * r, h, Math.cos(a) * r]), HAND(t, o.hand ?? .01)), [c[0], c[1] + lookY, c[2]], fov + Math.sin(t * .4) * .25, o.roll || 0); }
function smear(ctx, amt) { if (amt <= .02) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); for (let i = 1; i <= 6; i++) { ctx.globalAlpha = .22; ctx.drawImage(ctx.canvas, amt * i * 26, 0); ctx.globalAlpha = .22; ctx.drawImage(ctx.canvas, -amt * i * 26, 0); } ctx.restore(); }
const whipOut = (ctx, lt, dur, d = .22) => smear(ctx, clamp((lt - (dur - d)) / d) ** 2);
const whipIn = (ctx, lt, d = .18) => smear(ctx, (1 - clamp(lt / d)) ** 2);
function groundMist(ctx, t, a = .22) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen'; ctx.filter = 'blur(40px)';
  for (let i = 0; i < 6; i++) { const y = H * (.62 + i * .06), x = ((t * (12 + i * 5) + i * 300) % (W + 600)) - 300; ctx.fillStyle = `rgba(150,170,220,${a * (.5 + .5 * Math.sin(t * .3 + i))})`; ctx.beginPath(); ctx.ellipse(x, y, 420, 50, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(x - 700, y + 20, 380, 40, 0, 0, TAU); ctx.fill(); } ctx.restore(); }
function beamCone(ctx, t, k = 1) {   // the headlight's shaft through the mist, from the engine's lamp toward the camera's side of the frame
  const c = scr([trainX(t) - .9, 4.0, 0]); if (c[2] > 1 || k <= 0) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen'; ctx.filter = 'blur(30px)';
  const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], 900); g.addColorStop(0, `rgba(255,248,225,${.55 * k})`); g.addColorStop(.25, `rgba(255,240,210,${.18 * k})`); g.addColorStop(1, 'rgba(255,240,210,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }
function sparks(ctx, t, pW, on, n = 26) { if (!on) return; const c = scr(pW); if (c[2] > 1) return; const R = rng(Math.floor(t * 30)); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen'; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const a = -Math.PI * (.05 + R() * .5), r = 30 + R() * 220; ctx.strokeStyle = `rgba(255,${170 + R() * 80},80,${.5 + R() * .5})`; ctx.lineWidth = 2 + R() * 2; ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * .6); ctx.stroke(); }
  const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], 160); g.addColorStop(0, 'rgba(255,200,120,.6)'); g.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = g; ctx.fillRect(c[0] - 160, c[1] - 160, 320, 320); ctx.restore(); }
function pebbles(ctx, t, k) { if (k <= 0) return; const R = rng(Math.floor(t * 20)); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < 30; i++) { const x = R() * W, y = H * (.62 + R() * .3), j = R() * 14 * k; ctx.fillStyle = 'rgba(160,160,170,.8)'; ctx.beginPath(); ctx.arc(x, y - j, 2 + R() * 3, 0, TAU); ctx.fill(); } ctx.restore(); }
function whiteout(ctx, k) { if (k <= 0) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = `rgba(255,248,230,${.75 * k})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }

// ---- who sits in the car (their lower bodies hidden by the car's body, drawn over them) ----
const SEAT = .3 + .4 * 1.3;
const pDrv = [-.43, palY(SEAT, HDR), -.45], pGr = [.46, palY(SEAT, HGR), .98], pBr = [-.44, palY(SEAT, HBR), .98];
function carPeople(ctx, t, o = {}) { const shake = o.shake || 0, j = i => Math.sin(t * 17 + i) * .004 * shake;
  drawAll([[pDrv, () => who(ctx, DRIVER2, add3(pDrv, [j(1), 0, 0]), HDR, sitD({ arms: { L: ikA(-.1, -.42, 1), R: ikA(.25 + (o.key ? Math.sin(t * 9) * .03 : 0), -.42, -1) }, face: FACE(t, 5, o.drvFace || SCARED) }), o.lit || NIGHTP(pDrv))],
    [pGr, () => who(ctx, GROOM, add3(pGr, [j(2), 0, 0]), HGR, sitD({ arms: { L: ikA(-.16, -.3, 1), R: ikA(.2, -.3, -1) }, face: FACE(t, 6, o.face || SCARED) }), o.lit || NIGHTP(pGr))],
    [pBr, () => who(ctx, BRIDE2, add3(pBr, [j(3), 0, 0]), HBR, sitD({ arms: { L: ikA(-.16, -.3, 1), R: ikA(.2, -.3, -1) }, face: FACE(t, 7, o.face || SCARED) }), o.lit || NIGHTP(pBr))]]);
  fgPass(ctx, [CARBODY]); }
const pChair = [4.6, .5 - .3125 * HKK, 3.1];

// ======================= S0 — the hook: 2 a.m., a decorated car stalls across the rails; far off, a train's whistle =======================
const S0a = 4.4;
shotAt(0, S0a, 'cut', (ctx, lt, t) => {   // a crane down out of the night over the mustard fields to the crossing: the wedding car rolls onto the rails — and stops
  _T = t; const cz = lerp(9, 0, KS(t, 0, CUE.band0 - .3));
  setMood('night', t, { carZ: cz, flicker: t > CUE.band0 - .4 && t < CUE.band0 + .3, trainX: trainX(t) });
  rig(t, [[12, 10, 18], [0, .6, 1], 46], [[6.5, 3.6, 10], [0, .9, 0], 44], KS(lt, 0, S0a), { hand: .006 });
  draw3D(ctx, { bloom: .55 });
  groundMist(ctx, t, .2); finNight(ctx);
});
shotAt(S0a, ST(1), 'cut', (ctx, lt, t) => {   // close on the car's flickering lamps; the camera turns away down the line — a single light in the fog, and the whistle
  _T = t; setMood('night', t, { flicker: t < 5.4, carLights: t < 5.4 ? 1 : .35, trainX: trainX(t), glowBoost: 3 });
  const k = KS(lt, 1.8, ST(1) - S0a); cam3(add3([3.2, 1.25, -4.2], HAND(t, .008)), L3([0, .8, -.6], [-200, 4, -1], k), lerp(42, 30, k));
  draw3D(ctx, { bloom: .6 });
  carPeople(ctx, t, { key: 1 });
  beamCone(ctx, t, k * .5); groundMist(ctx, t, .22); finNight(ctx); whipOut(ctx, lt, ST(1) - S0a);
});

// ======================= S1 — the gatekeeper: Ramdeen kaka, sixty, an old red lantern =======================
shotAt(ST(1), ST(2), 'cut', (ctx, lt, t) => {   // a slow dolly past the marigolds to the hut's porch: he dozes on his chair under the bulb, the lantern on his knee — then his eyes snap open
  _T = t; setMood('night', t, { carLights: .35, trainX: trainX(t) });
  rig(t, [[2.6, 1.5, -1.8], [4.8, 1.05, 3.1], 44], [[3.7, 1.3, .3], [4.7, 1.05, 3.1], 38], KS(lt, 0, ST(2) - ST(1)));
  draw3D(ctx, { bloom: .6 });
  const wake = KE(t, 12.6, 13.2), lift = KE(t, CUE.laltain1 - .5, CUE.laltain1 + .2);
  who(ctx, KAKA, pChair, HKK, sitSide(-1, { headTilt: lerp(.25, 0, wake), arms: { L: ikA(-.16, -.28, 1), R: ikA(lerp(.18, .28, lift), lerp(-.28, -.55, lift), -1) }, hands: { R: 'hold' }, prop: PR(lanternProp, { swing: Math.sin(t * 2) * .05 }), face: FACE(t, 1, wake > .5 ? look(ALERT, [-.8, 0]) : DOZE) }), BULBP(pChair));
  groundMist(ctx, t, .15); finNight(ctx);
});

// ======================= S2 — the wedding car: the bride and groom frozen in the back; the driver turning the key again and again =======================
shotAt(ST(2), ST(3), 'cut', (ctx, lt, t) => {   // a half-orbit round the car: the marigold garlands, the ribbons, faces at the windows
  _T = t; setMood('night', t, { carLights: .35, trainX: trainX(t) });
  orbit(t, [0, .9, .2], 4.4, .55, 2.3, 1.3, KS(lt, 0, ST(3) - ST(2)), 42, .15);
  draw3D(ctx, { bloom: .55 });
  carPeople(ctx, t, { key: t > CUE.chaabi2 - .5, shake: t > CUE.chaabi2 - .5 ? 1 : 0 });
  groundMist(ctx, t, .18); finNight(ctx);
});

// ======================= S3 — the phone is dead; they push — the car won't budge =======================
const S3a = 25.2;
shotAt(ST(3), S3a, 'cut', (ctx, lt, t) => {   // at the hut wall: the old black phone at his ear, the hook rattled, nothing
  _T = t; setMood('night', t, { carLights: .35, trainX: trainX(t) });
  rig(t, [[4.6, 1.55, .7], [6.2, 1.4, 3.4], 40], [[5.0, 1.5, 1.3], [6.25, 1.45, 3.4], 36], KS(lt, 0, S3a - ST(3)), { hand: .007 });
  draw3D(ctx, { bloom: .55 });
  const rattle = t > CUE.line3 - .2 ? Math.sin(t * 22) * .02 : 0, p = [6.35, 0, 3.05];
  who(ctx, KAKA, p, HKK, { flip: 1, arms: { L: ikA(-.16, -.3, 1), R: ikA(.1, -.86, -1) }, hands: { R: 'hold' }, headTilt: .1, prop: PR(phoneProp, { hand: 'R', rot: -.4 + rattle * 8 }), face: FACE(t, 1, t > CUE.line3 ? TALK(t, look(PANIC, [-.4, 0]), 1) : TALK(t, look(ALERT, [-.4, 0]), 1)) }, BULBP(p));
  finNight(ctx);
});
shotAt(S3a, ST(4), 'cut', (ctx, lt, t) => {   // low, from the front: the old man and the driver heaving at the boot; the car doesn't move; far behind them, the light is bigger
  _T = t; setMood('night', t, { carLights: .35, trainX: trainX(t) });
  rig(t, [[-5.6, 1.5, 7.2], [.4, 1.0, 1.8], 46], [[-5.0, 1.4, 6.6], [.4, 1.0, 1.8], 44], KS(lt, 0, ST(4) - S3a), { shake: .002 });
  draw3D(ctx, { bloom: .6 });
  const heave = Math.abs(Math.sin(t * 4.2)), pK = [-.55, .3, 3.35], pD = [.55, .3, 3.35];
  drawAll([[pK, () => who(ctx, KAKA, pK, HKK, { flip: -1, lean: .16 + heave * .05, arms: { L: ikA(.36, -.55, 1), R: ikA(.4, -.55, -1) }, hands: { L: 'open', R: 'open' }, face: FACE(t, 1, STRAIN) }, NIGHTP(pK))],
    [pD, () => who(ctx, DRIVER2, pD, HDR, { flip: -1, lean: .16 + heave * .05, arms: { L: ikA(.36, -.55, 1), R: ikA(.4, -.55, -1) }, hands: { L: 'open', R: 'open' }, face: FACE(t, 5, STRAIN) }, NIGHTP(pD))]]);
  fgPass(ctx, [CARBODY, CARG]); beamCone(ctx, t, .35); groundMist(ctx, t, .2); finNight(ctx);
});

// ======================= S4 — the whistle again, closer; the rails begin to shake =======================
shotAt(ST(4), ST(5), 'cut', (ctx, lt, t) => {   // at rail height, looking down the line: the rail humming, pebbles hopping, the headlight swelling in the fog
  _T = t; const k = KE(t, 28.6, 31.2);
  setMood('night', t, { carLights: .35, trainX: trainX(t), glowBoost: 2 + k, exp: 1.7, hemi: 1.1 });
  cam3(add3([-1.5, .62, -1.15], [Math.sin(t * 50) * .004 * k, Math.sin(t * 43) * .004 * k, 0]), [-60, .8, -.6], lerp(38, 30, KS(lt, 0, ST(5) - ST(4))));
  draw3D(ctx, { bloom: .7 });
  pebbles(ctx, t, k); beamCone(ctx, t, .5 + k * .4); groundMist(ctx, t, .2); finNight(ctx, .6);
});

// ======================= S5 — he grabs the lantern and runs at the train: between the tracks and the dark, as hard as he can =======================
const S5a = 34.3;
const RUN = [[CUE.daud5 - .3, [1.6, 0, -2.6]], [S5a + .2, [-3.5, .3, -1.9]], [CUE.brake6 - .5, [-27, .3, -1.9]], [CUE.brake6 + .1, [-28.5, 0, -3.1]]];
shotAt(ST(5), S5a, 'cut', (ctx, lt, t) => {   // close: the lantern lifted into his face; he turns and goes; the camera swings with him
  _T = t; setMood('night', t, { carLights: .35, trainX: trainX(t) });
  const p0 = [2.6, 0, -2.2], go = t > CUE.daud5 - .3;
  const camP = go ? L3([4.6, 1.45, -5.2], [3.8, 1.3, -6.4], KE(t, CUE.daud5 - .3, S5a)) : [4.6, 1.45, -5.2], look2 = go ? L3([2.6, 1.2, -2.2], [-6, 1.0, -2.0], KE(t, CUE.daud5 - .3, S5a)) : [2.6, 1.25, -2.2];
  cam3(add3(camP, HAND(t, .01)), look2, 40);
  draw3D(ctx, { bloom: .6 });
  const up = KE(t, CUE.uthai5 - .4, CUE.uthai5 + .2);
  if (!go) who(ctx, KAKA, p0, HKK, { flip: -1, arms: { L: ikA(-.16, -.3, 1), R: ikA(lerp(.18, .26, up), lerp(-.3, -.72, up), -1) }, hands: { R: 'hold' }, prop: PR(lanternProp, {}), face: FACE(t, 1, look(GRIT, [-.6, -.1])) }, LANTP(p0));
  else walker(ctx, KAKA, RUN, HKK, t, { armsFn: (a) => ({ L: a.L, R: ikA(.28, -.72, -1) }), hands: { R: 'hold' }, prop: PR(lanternProp, { swing: Math.sin(t * 9) * .3 }), face: FACE(t, 1, GRIT) }, p => LANTP(p));
  beamCone(ctx, t, .45); groundMist(ctx, t, .2); finNight(ctx);
});
shotAt(S5a, ST(6), 'cut', (ctx, lt, t) => {   // from behind him: a small old man running at a wall of light, the red lantern swinging
  _T = t; setMood('night', t, { carLights: .35, trainX: trainX(t), glowBoost: 1.6 });
  const p = track(t, RUN).p; cam3(add3(add3(p, [.6, 1.35, -5.2]), HAND(t, .014)), add3(p, [-.9, 1.05, 0]), 46);
  draw3D(ctx, { bloom: .7 });
  walker(ctx, KAKA, RUN, HKK, t, { armsFn: (a) => ({ L: a.L, R: ikA(.28, -.8, -1) }), hands: { R: 'hold' }, prop: PR(lanternProp, { swing: Math.sin(t * 9) * .35 }), face: FACE(t, 1, GRIT) }, p2 => BEAMP(p2, t));
  beamCone(ctx, t, .8); groundMist(ctx, t, .22); finNight(ctx, .6);
});

// ======================= S6 — the lantern waving in the air; the engine's light falls on him; the brakes scream =======================
const S6a = 41.4;
shotAt(ST(6), S6a, 'cut', (ctx, lt, t) => {   // from the train's side: he faces the light, the lantern swung high over his head; the light floods everything
  _T = t; setMood('night', t, { carLights: .35, trainX: trainX(t), glowBoost: 2 });
  const p = track(t, RUN).p; cam3(add3(add3(p, [-4.2, 1.15, .6]), HAND(t, .012)), add3(p, [0, 1.3, 0]), 42);
  draw3D(ctx, { bloom: .8 });
  const wave = Math.sin(t * 7);
  who(ctx, KAKA, p, HKK, { flip: 1, arms: { L: ikA(-.2, -.4, 1), R: ikA(.2 + wave * .12, -1.0, -1) }, hands: { R: 'hold', L: 'open' }, prop: PR(lanternProp, { swing: wave * .45 }), face: FACE(t, 1, t > CUE.roshni6 - .3 ? look(STRAIN, [0, 0]) : GRIT) }, BEAMP(p, t));
  whiteout(ctx, KE(t, CUE.roshni6 - .4, S6a) * .6); finNight(ctx, .5);
});
shotAt(S6a, ST(7), 'cut', (ctx, lt, t) => {   // low by the wheels: the engine slides past, steel on steel, sparks pouring off the rails
  _T = t; setMood('night', t, { carLights: .35, trainX: trainX(t) });
  cam3(add3([-2.6, .75, -3.4], [Math.sin(t * 61) * .012, Math.sin(t * 47) * .012, 0]), [-16, 1.4, -.2], 44);
  draw3D(ctx, { bloom: .7 });
  const x = trainX(t); for (const dx of [-4.9, -3.1, -13.9, -12.1]) sparks(ctx, t, [x + dx, .5, -.9], t < TB1, 22);
  groundMist(ctx, t, .2); finNight(ctx, .6);
});

// ======================= S7 — the train stops… ten steps from the car =======================
shotAt(ST(7), ST(8), 'cut', (ctx, lt, t) => {   // the wide, from the field: the engine's nose, the gap, the car with its garlands; a slow push in on the gap
  _T = t; setMood('night', t, { carLights: .6, trainX: trainX(t) });
  rig(t, [[4.6, 1.9, -2.6], [-10, 2.2, .2], 46], [[3.8, 1.75, -2.4], [-10, 2.2, .2], 42], KS(lt, 0, ST(8) - ST(7)));
  draw3D(ctx, { bloom: .6 });
  carPeople(ctx, t, { face: { eyes: 'wide', mouth: 'o', browUp: .6 } });
  groundMist(ctx, t, .24); finNight(ctx);
});

// ======================= S8 — the bride touches his feet; panting, he smiles: "go home, child" =======================
const pKe = [-1.9, 0, -2.9], pBe = [-.7, 0, -3.0], pGe = [.5, 0, -3.2];
shotAt(ST(8), ST(9), 'cut', (ctx, lt, t) => {   // by the car in the engine's light: she bends to his feet; the groom's hands folded; he waves them on
  _T = t; setMood('night', t, { carLights: .6, trainX: TSTOP });
  rig(t, [[-.7, 1.55, -9.0], [-.7, 1.0, -2.9], 44], [[-.7, 1.45, -8.0], [-.7, 1.05, -2.9], 42], KS(lt, 0, ST(9) - ST(8)));
  draw3D(ctx, { bloom: .55 });
  const bend = bump(t, CUE.pair8 - .3, CUE.pair8 + 1.6, .5), wave = t > CUE.jao8 - .3 ? Math.sin(t * 6) : 0;
  drawAll([[pKe, () => who(ctx, KAKA, pKe, HKK, { flip: 1, lean: -.04 + Math.sin(t * 5) * .015, arms: { L: ikA(-.16, -.3, 1), R: wave ? ikA(.3 + wave * .04, -.78, -1) : ikA(.2, -.32, -1) }, hands: { R: wave ? 'wave' : 'hold' }, prop: wave ? null : PR(lanternProp, {}), face: FACE(t, 1, t > CUE.muskura8 - .3 ? TALK(t, KINDK, 1) : PANT) }, LANTP(pKe))],
    [pBe, () => who(ctx, BRIDE2, pBe, HBR, { flip: -1, lean: -bend * .3, headTilt: -bend * .18, arms: { L: ikA(lerp(-.1, .3, bend), lerp(-.35, -.05, bend), 1), R: ikA(lerp(.12, .34, bend), lerp(-.36, -.06, bend), -1) }, face: FACE(t, 7, TEARY) }, NIGHTP(pBe))],
    [pGe, () => who(ctx, GROOM, pGe, HGR, { flip: -1, arms: { L: ikA(-.02, -.5, 1), R: ikA(.03, -.5, -1) }, face: FACE(t, 6, look({ eyes: 'normal', mouth: 'soft', browAng: .3 }, [-.7, 0])) }, NIGHTP(pGe))]]);
  groundMist(ctx, t, .18); finNight(ctx);
});

// ======================= S9 — the moral: dawn; kaka back on his broken chair, the lantern beside him; a crane up over the crossing and the fields =======================
shotAt(ST(9), END, 'cut', (ctx, lt, t) => {
  _T = t; const dur = END - ST(9);
  setMood('dawn', t, { carLights: 0, carZ: -40, trainX: -900, beam: 0 });
  rigPath(t, [[[3.0, 1.3, .2], [4.6, 1.0, 3.1], 40], [[1.5, 3.5, -4], [4.0, .8, 2.5], 46], [[-6, 14, -18], [6, 0, 10], 52]], KS(lt, .4, dur), { hand: .006 });
  draw3D(ctx, { bloom: .55 });
  who(ctx, KAKA, pChair, HKK, sitSide(-1, { headTilt: .06, arms: { L: ikA(-.16, -.28, 1), R: ikA(.18, -.28, -1) }, hands: { R: 'hold' }, prop: PR(lanternProp, {}), face: FACE(t, 1, look(KINDK, [-.6, -.2])) }), { amb: '#f4e2dc', key: [-30, 6, -20], keyCol: 'rgba(255,200,140,.55)', shade: 'rgba(50,30,50,.34)' });
  finDawn(ctx, .45); fadeIO(ctx, lt, dur, .3, 1.5);
});
