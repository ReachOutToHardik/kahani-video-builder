// ---------- shots: "पहरा" — a stranger stayed awake all night across from a girl travelling alone; she was scared of him till morning ----------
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
// the hand that holds the phone: palm and wrist behind it, the thumb over the left edge, four fingers curled round the right edge, a shawl sleeve
const HSKIN = '#eab894';
function hoseStroke(ctx, pts, wid, fill, cap = 'round') { ctx.save(); ctx.lineCap = cap; ctx.lineJoin = 'round';
  const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); if (pts.length === 3) ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]); else pts.slice(1).forEach(q => ctx.lineTo(q[0], q[1])); };
  path(); ctx.lineWidth = wid + 7; ctx.strokeStyle = INK; ctx.stroke(); path(); ctx.lineWidth = wid; ctx.strokeStyle = fill; ctx.stroke(); ctx.restore(); }
function holdHandBack(ctx, w, h, sleeve = '#7a2434') {
  hoseStroke(ctx, [[-w * .05, h * .4], [-w * .18, h * .62], [-w * .42, h * .9]], w * .34, HSKIN);   // wrist
  hoseStroke(ctx, [[-w * .2, h * .6], [-w * .32, h * .74], [-w * .5, h * .95]], w * .5, sleeve, 'butt');   // her maroon shawl (or his school shirt)
  ctx.save(); ctx.strokeStyle = 'rgba(255,220,200,.25)'; ctx.lineWidth = w * .02; ctx.beginPath(); ctx.moveTo(-w * .38, h * .58); ctx.lineTo(-w * .02, h * .66); ctx.stroke(); ctx.restore();
  ctx.beginPath(); ctx.ellipse(0, h * .37, w * .6, h * .15, 0, 0, TAU); ctx.fillStyle = HSKIN; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke();   // palm, mostly hidden
}
function holdHandFront(ctx, w, h) {
  ctx.lineWidth = 3.5; ctx.strokeStyle = INK;
  for (let i = 0; i < 4; i++) { const fy = h * (.1 + i * .072), fw = w * (.13 - i * .006), fh = w * .118;   // fingertips curled over the right edge
    ctx.beginPath(); ctx.roundRect(w / 2 - w * .045, fy, fw, fh, fh * .48); ctx.fillStyle = HSKIN; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w / 2 + w * .03, fy + fh * .2); ctx.quadraticCurveTo(w / 2 + w * .06, fy + fh * .5, w / 2 + w * .03, fy + fh * .8); ctx.strokeStyle = 'rgba(150,80,50,.35)'; ctx.lineWidth = 2; ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; }
  hoseStroke(ctx, [[-w * .5, h * .47], [-w * .6, h * .34], [-w * .39, h * .3]], w * .14, HSKIN);   // the thumb over the left edge
  ctx.save(); ctx.translate(-w * .385, h * .3); ctx.rotate(-.25); ctx.beginPath(); ctx.roundRect(-w * .045, -w * .04, w * .07, w * .08, w * .03); ctx.fillStyle = 'rgba(255,232,222,.85)'; ctx.fill(); ctx.strokeStyle = 'rgba(120,60,40,.4)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
}

// ---- her phone, close up, in screen space: a chat in dark mode, typed letter by letter ----
function drawChat(ctx, x, y, w, h, t, o) {
  ctx.fillStyle = '#0d1418'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,.03)'; for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(x + ((i * 97) % 100) / 100 * w, y + ((i * 61) % 100) / 100 * h, w * .02, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#1c262c'; ctx.fillRect(x, y, w, w * .3); ctx.fillStyle = '#c8d0d4'; ctx.font = `600 ${w * .045}px Poppins`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('11:52', x + w * .07, y + w * .06);
  circle(ctx, x + w * .16, y + w * .19, w * .07); ctx.fillStyle = '#c86a8a'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 ${w * .07}px ${DEVF}`; ctx.textAlign = 'center'; ctx.fillText('रि', x + w * .16, y + w * .195);
  ctx.textAlign = 'left'; ctx.fillStyle = '#eef2f4'; ctx.font = `700 ${w * .075}px ${DEVF}`; ctx.fillText('रिया', x + w * .27, y + w * .17); ctx.fillStyle = '#8a9aa2'; ctx.font = `500 ${w * .042}px Poppins`; ctx.fillText('online', x + w * .27, y + w * .235);
  const bub = (txt, out, by, tm, a = 1) => { ctx.save(); ctx.globalAlpha = a; ctx.font = `600 ${w * .068}px ${DEVF}`; const tw = Math.min(w * .7, ctx.measureText(txt).width), bw = tw + w * .1, bh = w * .14, bx = out ? x + w * .95 - bw : x + w * .05;
    ctx.fillStyle = out ? '#1f6a5a' : '#25323a'; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, w * .03); ctx.fill(); ctx.fillStyle = '#f2f6f6'; ctx.textAlign = 'left'; ctx.fillText(txt, bx + w * .04, by + bh * .48);
    ctx.font = `500 ${w * .032}px Poppins`; ctx.fillStyle = 'rgba(220,235,235,.6)'; ctx.textAlign = 'right'; ctx.fillText(tm + (out ? '  ✓✓' : ''), bx + bw - w * .03, by + bh * .86); ctx.restore(); };
  bub('पहुँच गई?', false, y + w * .42, '11:48'); bub('नहीं… ट्रेन में हूँ', true, y + w * .62, '11:49');
  const msg = 'सामने वाला बहुत अजीब है।', chars = [...msg], k = clamp((t - o.t0) / (o.t1 - o.t0)), shown = chars.slice(0, Math.round(k * chars.length)).join(''), sent = t >= o.tSend;
  if (sent) { const s = KE(t, o.tSend, o.tSend + .25); bub(msg, true, y + w * .82 + (1 - s) * w * .1, '11:52', s); }
  const iy = y + h - w * .78; ctx.fillStyle = '#1c262c'; ctx.fillRect(x, iy, w, h - (iy - y));
  ctx.fillStyle = '#2a363c'; ctx.beginPath(); ctx.roundRect(x + w * .04, iy + w * .04, w * .74, w * .13, w * .065); ctx.fill();
  ctx.font = `600 ${w * .06}px ${DEVF}`; ctx.textAlign = 'left'; ctx.fillStyle = sent ? '#6a7a82' : '#f2f6f6'; ctx.fillText(sent ? 'मैसेज लिखें' : shown + ((t * 2 % 1) < .5 ? '|' : ''), x + w * .08, iy + w * .108);
  circle(ctx, x + w * .88, iy + w * .105, w * .065); ctx.fillStyle = '#1f8a6a'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x + w * .86, iy + w * .075); ctx.lineTo(x + w * .915, iy + w * .105); ctx.lineTo(x + w * .86, iy + w * .135); ctx.closePath(); ctx.fill();
  const ky = iy + w * .22; for (let r = 0; r < 4; r++) for (let c = 0; c < 10 - (r === 3 ? 4 : 0); c++) { const kw = w * .085, kx = x + w * .04 + c * w * .093 + (r === 3 ? w * .19 : 0), kyy = ky + r * w * .12, hit = !sent && t > o.t0 && t < o.t1 && Math.floor(t * 9) % 23 === (r * 10 + c) % 23;
    ctx.fillStyle = hit ? '#5a6a72' : '#2e3a40'; ctx.beginPath(); ctx.roundRect(kx, kyy, r === 3 ? kw * 6.6 : kw, w * .1, w * .015); ctx.fill(); }
}
function phoneUI(ctx, cx, cy, w, t, o = {}) {
  const h = w * 2.06, r = w * .12; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(cx, cy); ctx.rotate(o.rot || 0);
  ctx.save(); ctx.filter = `blur(${w * .06}px)`; ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.roundRect(-w / 2 + w * .03, -h / 2 + w * .06, w, h, r); ctx.fill(); ctx.restore();
  holdHandBack(ctx, w, h, o.sleeve);
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, r); ctx.fillStyle = '#121216'; ctx.fill(); ctx.lineWidth = w * .012; ctx.strokeStyle = '#34343a'; ctx.stroke();
  const sx = -w / 2 + w * .045, sy = -h / 2 + w * .045, sw = w - w * .09, sh = h - w * .09; ctx.save(); ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, r * .75); ctx.clip();
  drawChat(ctx, sx, sy, sw, sh, t, o); ctx.restore();
  ctx.beginPath(); ctx.arc(0, -h / 2 + w * .085, w * .016, 0, TAU); ctx.fillStyle = '#000'; ctx.fill();
  holdHandFront(ctx, w, h);
  ctx.restore();
  // the screen's glow on her (and the dark)
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen'; const g = ctx.createRadialGradient(cx, cy, w * .4, cx, cy, w * 1.6); g.addColorStop(0, 'rgba(90,130,140,.25)'); g.addColorStop(1, 'rgba(90,130,140,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}

// a file folder held open on the lap: her CV for the interview
function fileProp(ctx, k, p, b, side, o) { if (k !== 'R') return; const op = o.open ?? 1; ctx.save(); ctx.translate(-.02, -.4);
  ctx.beginPath(); ctx.roundRect(-.13, -.08, .26 * (.55 + .45 * op), .17, .012); fillStroke(ctx, '#2a5a9a', .009);
  if (op > .3) { ctx.beginPath(); ctx.roundRect(-.11, -.065, .2, .14, .006); fillStroke(ctx, '#f6f4ee', .006); for (let i = 0; i < 5; i++) line(ctx, -.09, -.04 + i * .025, .06 - (i % 2) * .04, -.04 + i * .025, .004, 'rgba(40,40,60,.6)'); }
  ctx.restore(); }

// ---- people ----
const sitSide = (flip, o = {}) => Object.assign({ flip, legs: PROFILE_SIT, legLen: 1.55, shadow: false }, o);
const PALTHI = { L: [-1.3, 2.8], R: [1.3, -2.8] };
const sitD = (o = {}) => Object.assign({ legs: PALTHI, shadow: false }, o);
const palY = (seat, h) => seat - .3 / .96 * h - .04;
const pyS = h => SEAT - .3125 * h;
function seatShadow(ctx, p, w = .5, a = .5) { const c = scr(p), e = scr([p[0] + w / 2, p[1], p[2]]); if (c[2] > 1) return; const rx = Math.abs(e[0] - c[0]); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = `blur(${Math.max(4, rx * .12)}px)`; ctx.fillStyle = `rgba(4,6,14,${a})`; ctx.beginPath(); ctx.ellipse(c[0], c[1], rx, rx * .22, 0, 0, TAU); ctx.fill(); ctx.restore(); }
const HM = 1.5, HS = 1.72, HAU = 1.48, HB = 1.68, HC = 1.64;
const pS = [-.68, pyS(HS), -.95], pM = [.68, pyS(HM), -.95], pAu = [.15, palY(SEAT, HAU), 1.16];
const END = 65.6;
const SOFT = { eyes: 'normal', mouth: 'soft' };
const SCARED = { eyes: 'wide', mouth: 'flat', browAng: .3, browUp: .5 };
const UNEASY = { eyes: 'normal', mouth: 'flat', browAng: .28, browUp: .3 };
const AWAKE = { eyes: 'normal', mouth: 'flat', browAng: -.08, lids: .28 };   // him: steady, unblinking, tired
const PRETEND = { eyes: 'normal', mouth: 'flat', browAng: .25, lids: .86 };
const TIPSY = { eyes: 'half', mouth: 'smirk', browAng: -.1 };
const TIPSYL = { eyes: 'happy', mouth: 'laugh' };
const BACKOFF = { eyes: 'wide', mouth: 'o', browUp: .6 };
const STARE = { eyes: 'normal', mouth: 'flat', browAng: -.46 };

// ---- the light on them ----
const sweepK = (t, x) => { const sx = sweepX(t); return Math.exp(-((sx - x) ** 2) / 5); };
const NIGHTP = (p, t, o = {}) => { const k = sweepK(t, p[0]); return Object.assign({ amb: '#4a5894', key: [Math.round(p[0] / 2.4) * 2.4, CEIL - .2, -.1], keyCol: 'rgba(100,130,255,.42)', shade: 'rgba(2,4,20,.6)', rim: .22,
  warm: [sweepX(t), 1.3, -2.2], warmR: 1300, warmCol: `rgba(255,170,90,${(.42 * k).toFixed(3)})`, tex: .22 }, o); };
const DUSKP = (p, o = {}) => Object.assign({ amb: '#e6d8d0', key: [p[0] - .6, 1.25, -2.6], keyCol: 'rgba(255,170,100,.55)', shade: 'rgba(30,20,40,.42)', warm: [p[0], 1.2, -2.0], warmR: 900, warmCol: 'rgba(255,150,80,.2)' }, o);
const MORNP = (p, o = {}) => Object.assign({ amb: '#f0e6da', key: [p[0] - .8, 1.3, -3.2], keyCol: 'rgba(255,226,180,.52)', shade: 'rgba(30,24,34,.34)', warm: [p[0], 1.2, -2.4], warmR: 1000, warmCol: 'rgba(255,220,170,.16)' }, o);
const PLATP = (p, o = {}) => Object.assign({ amb: '#ece2d6', key: add3(p, [-12, 10, -6]), keyCol: 'rgba(255,232,196,.42)', shade: 'rgba(30,26,40,.34)' }, o);
const FLASHP = (p, o = {}) => Object.assign({ amb: '#3e4a84', key: [p[0] + 2, 2.2, .6], keyCol: 'rgba(120,150,255,.4)', shade: 'rgba(2,4,20,.66)', rim: .3, tex: .2 }, o);
const finNight = (ctx, k = 1) => finish(ctx, k, 'rgba(2,4,14,', '#3a5aff', .14);
const finDusk = (ctx, k = .8) => finish(ctx, k, 'rgba(24,10,20,', '#ffa060', .16);
const finMorn = (ctx, k = .55) => finish(ctx, k, 'rgba(30,20,10,', '#ffe0b0', .1);
function finFlash(ctx) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = 'rgba(128,128,128,.7)'; ctx.fillRect(0, 0, W, H); ctx.restore();
  finish(ctx, 1.4, 'rgba(0,2,10,', '#4a6aff', .22); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const g = ctx.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, H * .62); g.addColorStop(0, 'rgba(200,210,255,0)'); g.addColorStop(1, 'rgba(200,210,255,.12)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }
const tubeOff = t => t < CUE.batti3 ? 1 : (t < CUE.batti3 + .25 ? (Math.sin(t * 90) > 0 ? .8 : 0) : 0);   // the tubes flicker out

// the stranger sitting up, awake; Meera across, by the window
const man = (ctx, t, o = {}, lit) => who(ctx, STRANGER, pS, HS, sitSide(1, Object.assign({ headTilt: -.02, arms: { L: ikA(-.17, -.27, 1), R: ikA(.19, -.28, -1) }, face: FACE(t, 9, look(AWAKE, [.7, .1])) }, o)), lit);
const meera = (ctx, t, o = {}, lit) => who(ctx, MEERA, pM, HM, sitSide(-1, Object.assign({ headTilt: .04, arms: { L: ikA(-.16, -.27, 1), R: ikA(.18, -.28, -1) }, face: FACE(t, 4, look(UNEASY, [.6, .2])) }, o)), lit);
const aunty = (ctx, t, o = {}, lit) => who(ctx, AUNTY_R, pAu, HAU, sitD(Object.assign({ flip: -1, arms: { L: ikA(-.12, -.32, 1), R: ikA(.14, -.33, -1) }, face: FACE(t, 6, SOFT) }, o)), lit);

// ======================= S0 — the hook: through the bars at night, a man who doesn't sleep; across from him, a girl who can't =======================
const S0a = 3.7;
shotAt(0, S0a, 'cut', (ctx, lt, t) => {   // outside the moving train, looking in through the bars: his face in the blue night lamp; a trackside light sweeps across
  _T = t; setMood('night', t, { nightL: 1, sweep: 1, sweepPh: 1.6 });
  rig(t, [[1.0, 1.3, -3.9], [-.45, 1.15, -.95], 34], [[.85, 1.28, -3.5], [-.5, 1.17, -.95], 32], KS(lt, 0, S0a), { hand: .006 });
  draw3D(ctx, { bloom: .5 });
  man(ctx, t, { face: FACE(t, 9, look(AWAKE, [.75, .05])) }, NIGHTP(pS, t + 1.6, { rim: .35 }));
  fgPass(ctx, [MAINWALLG]); finNight(ctx, 1.1);
});
shotAt(S0a, ST(1), 'cut', (ctx, lt, t) => {   // inside: Meera across from him, knees up, the bag hugged tight, eyes wide in the dark
  _T = t; setMood('night', t, { cutSide: true, cutBays: [2], nightL: 1, sweep: 1 });
  rig(t, [[.05, 1.28, 1.35], [.62, 1.0, -.98], 38], [[.15, 1.25, 1.05], [.64, 1.02, -.98], 34], KS(lt, 0, ST(1) - S0a), { hand: .008 });
  draw3D(ctx, { bloom: .45 });
  meera(ctx, t, { headTilt: .06, arms: { L: ikA(-.1, -.4, 1), R: ikA(.13, -.42, -1) }, prop: PR(bagLapProp, {}), face: FACE(t, 4, look(SCARED, [.8, .1])) }, NIGHTP(pM, t, { rim: .3 }));
  finNight(ctx, 1.1);
});

// ======================= S1 — the evening before: her first time travelling alone; an interview in Delhi =======================
shotAt(ST(1), ST(2), 'cut', (ctx, lt, t) => {   // dusk through the window, the fields running gold; she checks her file
  _T = t; setMood('dusk', t, { cutSide: true, cutBays: [2], tube: 1 });
  rig(t, [[-.35, 1.32, 1.85], [.55, 1.0, -1.0], 42], [[-.2, 1.3, 1.5], [.58, 1.02, -1.0], 39], KS(lt, 0, ST(2) - ST(1)));
  draw3D(ctx, { bloom: .55 });
  const file = KE(t, 11.4, 11.9);
  meera(ctx, t, { headTilt: lerp(-.04, .1, file), arms: { L: ikA(lerp(-.16, -.1, file), lerp(-.27, -.4, file), 1), R: ikA(lerp(.18, .14, file), lerp(-.28, -.42, file), -1) },
    prop: file > .05 ? PR(fileProp, { open: file }) : null, face: FACE(t, 4, file > .5 ? look(SOFT, [.4, .6]) : look(Object.assign({}, SOFT, { mouth: 'smile' }), [-.6, .1])) }, DUSKP(pM));
  finDusk(ctx);
});

// ======================= S2 — across from her: a beard, red eyes, not a word =======================
const S2a = 16.0;
shotAt(ST(2), S2a, 'cut', (ctx, lt, t) => {   // over her shoulder: the man on the opposite berth
  _T = t; setMood('dusk', t, { tube: 1 });
  rig(t, [[.25, 1.34, 2.3], [-.5, 1.1, -.95], 38], [[.1, 1.32, 1.95], [-.55, 1.12, -.95], 35], KS(lt, 0, S2a - ST(2)));
  draw3D(ctx, { bloom: .45 });
  DOF = { f: camDist(pS), k: .6 };
  drawAll([[pS, () => man(ctx, t, { redEyes: .6 }, DUSKP(pS))], [pM, () => meera(ctx, t, { face: FACE(t, 4, look(UNEASY, [.8, .2])) }, DUSKP(pM))]]);
  finDusk(ctx);
});
shotAt(S2a, ST(3), 'cut', (ctx, lt, t) => {   // closer and closer: the beard, the red eyes, the shut mouth
  _T = t; setMood('dusk', t, { tube: 1 });
  rig(t, [[.05, 1.32, 1.4], [-.62, 1.18, -.95], 36], [[-.12, 1.33, 1.1], [-.64, 1.22, -.95], 32], KS(lt, 0, ST(3) - S2a), { hand: .006 });
  draw3D(ctx, { bloom: .45 });
  man(ctx, t, { redEyes: .65, headTilt: -.04, face: FACE(t + 1, 9, look(AWAKE, [.9, .05])) }, DUSKP(pS, { keyCol: 'rgba(255,160,90,.6)' }));
  finDusk(ctx, 1);
});

// ======================= S3 — lights out; the coach sleeps; he doesn't =======================
shotAt(ST(3), ST(4), 'cut', (ctx, lt, t) => {   // the dollhouse: the whole bay from beyond the side wall; the tubes die, the blue lamp comes on
  _T = t; const on = tubeOff(t);
  setMood(on > .5 ? 'dusk' : 'night', t, { tube: on, nightL: on > .5 ? 0 : 1, cutSide: true, cutBays: [1, 2, 3], sweep: 1, sweepPh: 3, hemi: on > .5 ? .5 : .14, sun: on > .5 ? .2 : .5 });
  rig(t, [[.15, 1.45, 3.6], [0, 1.2, -.7], 52], [[-.15, 1.38, 3.05], [-.25, 1.18, -.8], 48], KS(lt, 0, ST(4) - ST(3)));
  draw3D(ctx, { bloom: .45 });
  const lit = p => on > .5 ? DUSKP(p, { key: [p[0], 2.3, .6], keyCol: 'rgba(240,244,255,.35)' }) : NIGHTP(p, t + 3);
  drawAll([[pS, () => man(ctx, t, {}, lit(pS))], [pM, () => meera(ctx, t, { arms: { L: ikA(-.1, -.4, 1), R: ikA(.13, -.42, -1) }, prop: PR(bagLapProp, {}), face: FACE(t, 4, look(UNEASY, [-.6, .2])) }, lit(pM))]]);
  finNight(ctx, on > .5 ? .7 : 1);
});

// ======================= S4 — she hugs her bag, pretends to sleep, and messages a friend =======================
const S4a = 28.0;
shotAt(ST(4), S4a, 'cut', (ctx, lt, t) => {   // the bag pulled in tight; then her head against the berth, eyes almost shut, one still watching
  _T = t; setMood('night', t, { nightL: 1, sweep: 1, sweepPh: 5 });
  rig(t, [[.1, 1.25, 1.3], [.66, 1.02, -.98], 36], [[.25, 1.22, .95], [.68, 1.06, -.98], 31], KS(lt, 0, S4a - ST(4)), { hand: .008 });
  draw3D(ctx, { bloom: .45 });
  const grip = KE(t, CUE.bag4 - .2, CUE.bag4 + .3), fake = KE(t, CUE.natak4 - .3, CUE.natak4 + .4);
  meera(ctx, t, { headTilt: lerp(.04, .26, fake), lean: lerp(0, .08, fake), arms: { L: ikA(-.1, lerp(-.34, -.42, grip), 1), R: ikA(.13, lerp(-.36, -.44, grip), -1) }, prop: PR(bagLapProp, { bagY: lerp(-.3, -.38, grip) }),
    face: FACE(t, 4, fake > .5 ? look(PRETEND, [.9, .1]) : look(SCARED, [.8, .1])) }, NIGHTP(pM, t + 5, { rim: .3 }));
  finNight(ctx, 1.1);
});
shotAt(S4a, ST(5), 'cut', (ctx, lt, t) => {   // her phone under the dupatta: "सामने वाला बहुत अजीब है।"
  _T = t; setMood('night', t, { nightL: 1 });
  cam3([.2, 1.0, -.6], [.7, .85, -1.0], 40); draw3D(ctx, { blur: 18, bloom: .4 });
  phoneUI(ctx, W * .5 + Math.sin(t * .9) * 6, H * .52 + Math.sin(t * .7) * 8, 640, t, { rot: .05, sleeve: '#7a2a4a', t0: CUE.message4 + .1, t1: CUE.ajeeb4 - .2, tSend: CUE.ajeeb4 + .15 });
  finNight(ctx, 1.2);
});

// ======================= S5 — two in the morning: she opens her eyes; he's still awake, watching the door =======================
const S5a = 34.25;
shotAt(ST(5), S5a, 'cut', (ctx, lt, t) => {   // close: her eyes opening, slowly
  _T = t; setMood('night', t, { nightL: .8, sweep: 1, sweepPh: 2 });
  rig(t, [[.4, 1.22, .75], [.7, 1.12, -.98], 28], [[.45, 1.2, .55], [.71, 1.14, -.98], 25], KS(lt, 0, S5a - ST(5)), { hand: .005 });
  draw3D(ctx, { bloom: .45 });
  const open = KE(t, CUE.aankh5 - .6, CUE.aankh5 + .5);
  meera(ctx, t, { headTilt: .24, lean: .07, arms: { L: ikA(-.1, -.42, 1), R: ikA(.13, -.44, -1) }, prop: PR(bagLapProp, { bagY: -.38 }), face: { blink: 0, eyes: 'normal', mouth: 'flat', browAng: .2, lids: lerp(.92, .25, open), look: [.9, .1] } }, NIGHTP(pM, t + 2, { rim: .3 }));
  finNight(ctx, 1.2);
});
shotAt(S5a, ST(6), 'cut', (ctx, lt, t) => {   // what she sees: him, upright, eyes on the door at the end of the dark coach
  _T = t; setMood('night', t, { nightL: .8, vest: 1.6, sweep: 1, sweepPh: 4 });
  rig(t, [[.25, 1.3, 1.2], [-.62, 1.15, -.95], 34], [[.2, 1.3, 1.05], [-.5, 1.18, -.85], 38], KS(lt, 0, ST(6) - S5a));
  draw3D(ctx, { bloom: .55 });
  const turn = KE(t, CUE.darwaze5 - .6, CUE.darwaze5 + .2);
  man(ctx, t, { headTilt: lerp(-.02, .06, turn), face: FACE(t, 9, look(AWAKE, [lerp(.6, .95, turn), lerp(.05, .35, turn)])), redEyes: 1 }, NIGHTP(pS, t + 4, { rim: .35 }));
  finNight(ctx, 1.1);
});

// ======================= S6 — morning: a station; he picks up his jhola and gets off without a word =======================
const S6a = 40.7;
shotAt(ST(6), S6a, 'cut', (ctx, lt, t) => {   // sun through the bars; he stands, takes his jhola off the hook; she watches, half awake
  _T = t; setMood('morning', t, { cutSide: true, cutBays: [2], door: 1 });
  rig(t, [[.35, 1.35, 2.4], [-.1, 1.05, -.9], 46], [[.2, 1.32, 2.1], [-.2, 1.08, -.9], 44], KS(lt, 0, S6a - ST(6)));
  draw3D(ctx, { bloom: .5 });
  const up = KE(t, 39.0, 39.9), take = KE(t, 39.9, 40.4);
  drawAll([
    [pS, () => up < .5 ? man(ctx, t, { redEyes: 1, face: FACE(t, 9, look(AWAKE, [.3, .2])) }, MORNP(pS)) : who(ctx, STRANGER, [-.5, 0, -.75], HS, { flip: 1, arms: { L: ikA(-.16, -.3, 1), R: ikA(.17, lerp(-.3, -.5, take), -1) }, face: FACE(t, 9, look(AWAKE, [.2, -.3])), redEyes: 1, prop: take > .9 ? PR(jholaProp, {}) : null }, MORNP([-.5, 0, -.75]))],
    [pM, () => meera(ctx, t, { headTilt: .16, arms: { L: ikA(-.1, -.4, 1), R: ikA(.13, -.42, -1) }, prop: PR(bagLapProp, { bagY: -.38 }), face: FACE(t, 4, look(UNEASY, [.9, .0])) }, MORNP(pM))]]);
  finMorn(ctx);
});
shotAt(S6a, ST(7), 'cut', (ctx, lt, t) => {   // down the aisle to the open door; he steps out into the light
  _T = t; setMood('morning', t, { door: 1, jhola: false });
  rig(t, [[-1.9, 1.45, .62], [3.5, 1.1, .4], 48], [[-1.6, 1.44, .62], [3.8, 1.1, .2], 46], KS(lt, 0, ST(7) - S6a));
  draw3D(ctx, { bloom: .7 });
  const keys = [[S6a - .1, [.2, 0, .62]], [42.3, [4.7, 0, .62]], [42.9, [4.9, 0, -.6]], [43.6, [4.9, -.45, -2.2]]];
  if (t < 43.4) walker(ctx, STRANGER, keys, HS, t, { prop: PR(jholaProp, {}), redEyes: .6 }, p => MORNP(p, { keyCol: 'rgba(255,230,190,.6)' }));
  fgPass(ctx, [MAINWALLG]); finMorn(ctx);
});

// ======================= S7 — the aunty on the side berth: "all night, drunk boys kept coming this way… every time, he stood up" =======================
const S7a = 46.6, S7b = 49.9;
shotAt(ST(7), S7a, 'cut', (ctx, lt, t) => {   // the aunty, cross-legged under her shawl, leans across the aisle
  _T = t; setMood('morning', t, { door: 1, jhola: false });
  rig(t, [[.35, 1.2, -1.25], [.15, .92, 1.15], 42], [[.3, 1.18, -1.1], [.15, .95, 1.15], 38], KS(lt, 0, S7a - ST(7)));
  draw3D(ctx, { bloom: .5 });
  aunty(ctx, t, { headTilt: -.06, arms: { L: ikA(-.12, -.32, 1), R: ikA(lerp(.14, .3, KE(t, 44.8, 45.3)), lerp(-.33, -.5, KE(t, 44.8, 45.3)), -1) }, face: FACE(t, 6, TALK(t, look(KIND, [-.3, .2]), 6)) }, MORNP(pAu, { key: [.2, 1.4, -2.5] }));
  finMorn(ctx);
});
shotAt(S7a, S7b, 'cut', (ctx, lt, t) => {   // last night, in blue: three drunk boys swaying down the aisle from the door, a bottle, laughing
  _T = t; setMood('flash', t, { nightL: 1.6, vest: 4, hemi: .35 });
  rig(t, [[-.6, 1.38, .62], [3.0, 1.12, .58], 32], [[-.3, 1.36, .62], [2.4, 1.12, .58], 30], KS(lt, 0, S7b - S7a), { hand: .012 });
  draw3D(ctx, { bloom: .5 });
  const sw = (i) => Math.sin(t * 3.1 + i * 2) * .07;
  const boys = [[DRUNK1, [[S7a, [4.6, 0, .62]], [S7b, [2.0, 0, .62]]], { prop: PR(bottleProp, {}), face: FACE(t, 21, look(TIPSYL, [-.6, .1])) }], [DRUNK2, [[S7a, [5.3, 0, .55]], [S7b, [2.8, 0, .55]]], { face: FACE(t, 22, look(TIPSY, [-.7, .2])) }], [DRUNK3, [[S7a, [5.9, 0, .7]], [S7b, [3.4, 0, .7]]], { face: FACE(t, 23, TALK(t, look(TIPSY, [-.7, .1]), 3)) }]];
  boys.forEach(([pr, keys, o], i) => walker(ctx, pr, keys, HB, t, Object.assign({ lean: sw(i), headTilt: sw(i + 1) * 1.5 }, o), p => FLASHP(p)));
  finFlash(ctx);
});
shotAt(S7b, ST(8), 'cut', (ctx, lt, t) => {   // and every time, he stood up in the aisle — and they turned back
  _T = t; setMood('flash', t, { nightL: 2.4, vest: 4, hemi: .5, cutSide: true, cutBays: [2, 3] });
  rig(t, [[.9, 1.25, 4.7], [.85, 1.08, .55], 44], [[.85, 1.25, 4.4], [.82, 1.1, .55], 42], KS(lt, 0, ST(8) - S7b), { hand: .012 });
  draw3D(ctx, { bloom: .5 });
  const stand = KE(t, 50.6, 51.3), back = KE(t, CUE.khade7, CUE.khade7 + 1.0), sw = i => Math.sin(t * 3.1 + i * 2) * .07;
  const pMan = L3([-.45, 0, -.4], [.2, 0, .62], stand);
  drawAll([
    [pMan, () => stand < .05 ? man(ctx, t, { redEyes: 1, face: FACE(t, 9, look(STARE, [.9, .2])) }, FLASHP(pS)) : who(ctx, STRANGER, pMan, HS, { flip: 1, arms: { L: ikA(.05, -.32, 1), R: ikA(.1, -.33, -1) }, face: FACE(t, 9, look(STARE, [.9, .05])), redEyes: 1 }, FLASHP(pMan, { keyCol: 'rgba(150,170,255,.5)' }))],
    [[1.1 + back * 1.2, 0, .58], () => who(ctx, DRUNK1, [1.1 + back * 1.2, 0, .58], HB, { flip: -1, lean: sw(0) - back * .1, prop: PR(bottleProp, {}), arms: { L: ikA(.05, -.3, 1), R: ikA(.2, -.5, -1) }, face: FACE(t, 21, look(back > .2 ? BACKOFF : TIPSYL, [-.7, .1])) }, FLASHP([1.6, 0, .58]))],
    [[1.75 + back * 1.2, 0, .5], () => who(ctx, DRUNK2, [1.75 + back * 1.2, 0, .5], HB, { flip: -1, lean: sw(1) - back * .08, face: FACE(t, 22, look(back > .3 ? BACKOFF : TIPSY, [-.7, .1])) }, FLASHP([2.3, 0, .5]))]]);
  finFlash(ctx);
});

// ======================= S8 — she lunges to the window: the platform, the crowd; he's gone. She never even asked his name =======================
const S8a = 55.0, S8b = 57.4;
shotAt(ST(8), S8a, 'cut', (ctx, lt, t) => {   // from the platform: her face at the bars, searching
  _T = t; setMood('morning', t, { door: 1, jhola: false, bag: false });
  rig(t, [[-.5, 1.15, -3.7], [.1, 1.1, -1.2], 34], [[-.42, 1.14, -3.35], [.12, 1.1, -1.2], 31], KS(lt, 0, S8a - ST(8)));
  draw3D(ctx, { bloom: .5 });
  const rush = KE(t, CUE.khidki8 - .2, CUE.khidki8 + .3), pW = L3([.55, pyS(HM), -.95], [.12, pyS(HM) + .05, -1.18], rush);
  who(ctx, MEERA, pW, HM, sitSide(-1, { legs: { L: [-.6, 1.2], R: [.6, -1.2] }, flip: 1, headTilt: Math.sin(t * 2.6) * .08 * rush, arms: { L: ikA(lerp(.1, -.02, rush), lerp(-.38, -.72, rush), 1), R: ikA(lerp(.14, .3, rush), lerp(-.38, -.74, rush), -1) },
    face: FACE(t, 4, look(WORRY, [Math.sin(t * 2.6) * .9, .1])) }), MORNP(pW, { key: [-1, 1.5, -3.5], keyCol: 'rgba(255,230,190,.6)' }));
  fgPass(ctx, [MAINWALLG]); finMorn(ctx);
});
shotAt(S8a, S8b, 'cut', (ctx, lt, t) => {   // her eyes over the platform: chai, coolies, a hundred backs — none of them his
  _T = t; setMood('morning', t, { door: 1 });
  rig(t, [[.1, 1.15, -1.8], [-4, .55, -5.5], 52], [[.1, 1.15, -1.8], [3.5, .55, -5.5], 52], KS(lt, 0, S8b - S8a), { hand: .01 });
  draw3D(ctx, { bloom: .5 });
  const crowd = []; const R = rng(1201); const pal = [RAVI, AMAN, ANKIT, NEHA, AUNTY, DRUNK3, UNCLE, ARJUN, PRIYA, SANA, DRIVER, SHARMA];
  for (let i = 0; i < 34; i++) { const x0 = -9 + R() * 18, z = -2.7 - R() * 5.5, v = (R() - .5) * 1.6, pr = pal[i % pal.length]; crowd.push([pr, [x0 + v * (t - S8a), PLY, z], 1.55 + R() * .2, { flip: v < 0 ? -1 : 1, t, face: { eyes: 'normal', mouth: 'flat' } }]); }
  crowd.push([CHAIWALA, [-6, PLY, -8.0], HC, { flip: 1, prop: PR(glassProp, {}), face: TALK(t, SOFT, 2) }]);
  crowdPass(ctx, crowd, PLATP([0, 0, -5]), { blur: 1.4, near: 1.2 });
  finMorn(ctx);
});
shotAt(S8b, ST(9), 'cut', (ctx, lt, t) => {   // she sinks back; his berth, empty in the sun
  _T = t; setMood('morning', t, { cutSide: true, cutBays: [2], door: 1, jhola: false });
  rig(t, [[-.1, 1.28, 1.4], [.64, 1.0, -.98], 38], [[0, 1.26, 1.1], [.66, 1.02, -.98], 34], KS(lt, 0, ST(9) - S8b));
  draw3D(ctx, { bloom: .5 });
  meera(ctx, t, { headTilt: .1, face: FACE(t, 4, look(SAD, [-.8, .2])) }, MORNP(pM));
  finMorn(ctx);
});

// ======================= S9 — the moral: on the platform, a man with a jhola walks away into the crowd; the train pulls out =======================
shotAt(ST(9), END, 'cut', (ctx, lt, t) => {
  _T = t; const dur = END - ST(9), go = Math.max(0, t - 60.2);
  setMood('morning', t, { door: 0, trainX: .35 * go * go });
  rig(t, [[-8, 1.05, -4.6], [2, 1.0, -3.8], 46], [[-8.6, 1.9, -5.2], [3, 1.1, -3.6], 50], KS(lt, 0, dur));
  draw3D(ctx, { bloom: .55 });
  const crowd = []; const R = rng(1301); const pal = [RAVI, AMAN, ANKIT, NEHA, AUNTY, UNCLE, ARJUN, PRIYA, SANA, DRIVER, SHARMA];
  for (let i = 0; i < 16; i++) { const x0 = -3 + R() * 22, z = -3.2 - R() * 5.0, v = (R() - .5) * 1.4; crowd.push([pal[i % pal.length], [x0 + v * (t - ST(9)), PLY, z], 1.55 + R() * .2, { flip: v < 0 ? -1 : 1, face: { eyes: 'normal', mouth: 'flat' } }]); }
  crowdPass(ctx, crowd, PLATP([0, 0, -5]), { blur: 1.4, near: 2.5 });
  walker(ctx, STRANGER, [[ST(9), [-4.6, PLY, -4.3]], [END, [3.2, PLY, -4.6]]], HS, t, { prop: PR(jholaProp, {}), redEyes: .4 }, p => PLATP(p));
  finMorn(ctx, .6); fadeIO(ctx, lt, dur, .3, 1.4);
});
