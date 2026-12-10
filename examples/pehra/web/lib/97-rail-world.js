// ---------- 3D world (three.js) for "पहरा": a sleeper coach at night, the line outside, a platform in the morning ----------
// Everything is built from rounded, bevelled and lathed shapes (no raw boxes), lit by real lights, with a cheap bloom.
const T3 = window.THREE;
const R3 = new T3.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
R3.setPixelRatio(1); R3.setSize(W, H, false);
R3.shadowMap.enabled = true; R3.shadowMap.type = T3.PCFSoftShadowMap;
R3.toneMapping = T3.ACESFilmicToneMapping; R3.outputColorSpace = T3.SRGBColorSpace;
const SC = new T3.Scene();
const CAM3 = new T3.PerspectiveCamera(40, W / H, .05, 900);
const FG = 1, NEAR = 20;  // NEAR: the seats across the aisle (window-seat shot)
const V3 = (x, y, z) => new T3.Vector3(x, y, z);

// ---------------- canvas textures ----------------
const TX_TEXT = [];   // textures with Devanagari: redrawn once the fonts are in
function canTex(w, h, fn, rep = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h);
  const t = new T3.CanvasTexture(c); if (srgb) t.colorSpace = T3.SRGBColorSpace;
  t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; t._fn = fn; t._g = g; return t;
}
function reTex(t) { const c = t.image; t._g.clearRect(0, 0, c.width, c.height); t._fn(t._g, c.width, c.height); t.needsUpdate = true; }
function blotches(g, w, h, n, cols, r0, r1, a, seed) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = R() * h, r = r0 + R() * (r1 - r0), c = cols[Math.floor(R() * cols.length)];
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c.replace('A', a)); gr.addColorStop(1, c.replace('A', 0));
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { g.save(); g.translate(dx, dy); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); }
  }
}
function grainy(g, w, h, amt, seed) { const id = g.getImageData(0, 0, w, h), R = rng(seed); for (let i = 0; i < id.data.length; i += 4) { const v = (R() - .5) * amt; id.data[i] += v; id.data[i + 1] += v; id.data[i + 2] += v; } g.putImageData(id, 0, 0); }
const DEVF = "'Nirmala UI', Poppins";

// ---------------- geometry kit: rounded boxes, tubes, lathes, organic blobs ----------------
const M = (o) => new T3.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0 }, o));
function put(geo, mat, x, y, z, parent, o = {}) {
  const m = new T3.Mesh(geo, mat); m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz;
  if (o.s) m.scale.set(o.s[0], o.s[1], o.s[2]);
  m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; parent.add(m); return m;
}
// a box with every edge and corner rounded (radius r), base at y = 0
function rboxGeo(w, h, d, r = .04, seg = 3) {
  r = Math.max(1e-4, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)); const S = seg * 2 + 1, half = .5 / S;
  const g = new T3.BoxGeometry(1, 1, 1, S, S, S), p = g.attributes.position, n = g.attributes.normal, v = new T3.Vector3();
  const bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), sx = Math.sign(x), sy = Math.sign(y), sz = Math.sign(z);
    v.set(x - sx * half, y - sy * half, z - sz * half).normalize();
    p.setXYZ(i, sx * bx + v.x * r, sy * by + v.y * r, sz * bz + v.z * r); n.setXYZ(i, v.x, v.y, v.z);
  }
  return g.translate(0, h / 2, 0);
}
const rb = (w, h, d, r, mat, x, y, z, p, o = {}) => put(rboxGeo(w, h, d, r, o.seg || 3), mat, x, y, z, p, o);
// texture laid in world metres on a rounded box (walls, slabs): su × sv metres per repeat
function wsUV(geo, ox, oy, oz, su, sv) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + ox, y = p.getY(i) + oy, z = p.getZ(i) + oz, ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, x / su, z / sv); else if (ax >= az) uv.setXY(i, z / su, y / sv); else uv.setXY(i, x / su, y / sv);
  }
  uv.needsUpdate = true; return geo;
}
function wrb(w, h, d, r, mat, x, y, z, p, su = 2, sv = 2.9, o = {}) { const g = rboxGeo(w, h, d, r, o.seg || 2); wsUV(g, x, y, z, su, sv); return put(g, mat, x, y, z, p, o); }
const cyl = (r0, r1, h, mat, x, y, z, p, o = {}) => put(new T3.CylinderGeometry(r1, r0, h, o.seg || 20).translate(0, h / 2, 0), mat, x, y, z, p, o);
const plane = (w, h, mat, x, y, z, p, o = {}) => put(new T3.PlaneGeometry(w, h), mat, x, y, z, p, Object.assign({ cast: false }, o));
function tubeP(pts, r, mat, parent, o = {}) {
  const c = new T3.CatmullRomCurve3(pts.map(q => V3(q[0], q[1], q[2])), !!o.closed, 'catmullrom', .5);
  return put(new T3.TubeGeometry(c, o.seg || Math.max(8, pts.length * 10), r, o.rs || 8, !!o.closed), mat, 0, 0, 0, parent, o);
}
function sagPts(a, b, dip, n = 9) { const out = []; for (let i = 0; i <= n; i++) { const u = i / n; out.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u) - dip * 4 * u * (1 - u), lerp(a[2], b[2], u)]); } return out; }
const wire = (a, b, dip, parent, r = .012) => tubeP(sagPts(a, b, dip), r, MAT.wire, parent, { rs: 5, cast: false });
function lathe(prof, mat, x, y, z, parent, o = {}) { return put(new T3.LatheGeometry(prof.map(q => new T3.Vector2(q[0], q[1])), o.seg || 28), mat, x, y, z, parent, o); }
function rodBetween(a, b, r, mat, parent, o = {}) {
  const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const m = new T3.Mesh(new T3.CylinderGeometry(r, r, len, o.seg || 8), mat); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); m.castShadow = o.cast !== false; m.receiveShadow = true; parent.add(m); return m;
}
// a lumpy organic blob (foliage, bushes): an icosphere pushed in and out by smooth noise
function blob(r, mat, x, y, z, parent, o = {}) {
  const g = new T3.IcosahedronGeometry(r, o.det ?? 3), p = g.attributes.position, s = o.seed || 1, a = o.amp ?? .22, v = new T3.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    const k = 1 + a * (Math.sin(n.x * 4.1 + s) * Math.sin(n.y * 3.7 + s * 1.3) * Math.sin(n.z * 4.4 + s * .7) + .45 * Math.sin(n.x * 9 + n.z * 7 + s * 2));
    p.setXYZ(i, v.x * k * (o.sx || 1), v.y * k * (o.sy || 1), v.z * k * (o.sz || 1));
  }
  g.computeVertexNormals(); return put(g, mat, x, y, z, parent, o);
}
function glowSprite(col, s, parent, x, y, z, op = .9) { const sp = new T3.Sprite(new T3.SpriteMaterial({ map: TX.glow, color: col, transparent: true, opacity: op, depthWrite: false, blending: T3.AdditiveBlending, fog: false })); sp.scale.set(s, s, 1); sp.position.set(x, y, z); parent.add(sp); return sp; }
function rrShape(w, h, r) { const s = new T3.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
// a flat panel with rounded corners whose UVs run 0..1 across it (windows, signs, posters)
function rrPanelGeo(w, h, r) { const g = new T3.ShapeGeometry(rrShape(w, h, r), 6), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g; }
const panel = (w, h, r, mat, x, y, z, p, o = {}) => put(rrPanelGeo(w, h, r), mat, x, y, z, p, Object.assign({ cast: false }, o));
// a curved roof sheet: an arc of a cylinder of radius R lying along x, its crest at topY, spanning `span` metres across z
function arcRoof(R, len, span, mat, x, topY, z, parent, o = {}) { const L = 2 * Math.asin(Math.min(.99, span / 2 / R)); const g = new T3.CylinderGeometry(R, R, len, 36, 1, true, Math.PI / 2 - L / 2, L).rotateZ(Math.PI / 2); if (o.ry) g.rotateY(o.ry); return put(g, mat, x, topY - R, z, parent, Object.assign({}, o, { ry: 0 })); }

// ---------------- textures (all drawn in code) ----------------
const TX = {};
TX.glow = canTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.2, 'rgba(255,255,255,.45)'); gr.addColorStop(.5, 'rgba(255,255,255,.1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }, [1, 1], false);
function oldWall(o) {   // plaster paint that has lived through monsoons: streaks, damp, grime low, cracks, flakes (2 m × 2.9 m)
  return canTex(512, 742, (g, w, h) => {
    const R = rng(o.seed); g.fillStyle = o.base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 200; i++) { g.fillStyle = R() < .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.04)'; g.fillRect(R() * w, R() * h, 2 + R() * 30, 40 + R() * 160); }
    blotches(g, w, h, 40, o.stains, 30, 140, .26, o.seed + 3);
    for (let i = 0; i < 9; i++) { const x = R() * w, len = h * (.2 + R() * .5), gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, 'rgba(40,34,26,.3)'); gr.addColorStop(1, 'rgba(40,34,26,0)'); g.fillStyle = gr; g.fillRect(x, 0, 4 + R() * 12, len); }   // rain streaks from the top
    g.strokeStyle = 'rgba(40,30,20,.3)'; g.lineWidth = 1.3;
    for (let i = 0; i < 4; i++) { let x = R() * w, y = R() * h * .7; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (R() - .5) * 24; y += 8 + R() * 16; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < (o.peel || 0); i++) { const x = R() * w, y = R() * h * .8, r = 5 + R() * 14; g.beginPath(); for (let k = 0; k <= 10; k++) { const a = k / 10 * TAU, rr = r * (.6 + R() * .6); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * .7); } g.closePath(); g.fillStyle = o.under || '#e4dccb'; g.fill(); g.strokeStyle = 'rgba(50,40,30,.4)'; g.lineWidth = 1.2; g.stroke(); }
    const gf = g.createLinearGradient(0, h, 0, h - 90); gf.addColorStop(0, 'rgba(25,18,10,.5)'); gf.addColorStop(1, 'rgba(25,18,10,0)'); g.fillStyle = gf; g.fillRect(0, h - 90, w, 90);
    grainy(g, w, h, 18, o.seed + 9);
  });
}
const WALLCOL = [['#d9a7a0', '#f0d8d2'], ['#a9c8b4', '#dcece0'], ['#e2cf8e', '#f2e8c4'], ['#9fb8d4', '#d8e4f0'], ['#e8e0d0', '#f6f2e8'], ['#c8a07a', '#e8d4be'], ['#b8b0c8', '#e0dcea']];
TX.walls = WALLCOL.map((c, i) => oldWall({ seed: 100 + i * 7, base: c[0], under: c[1], stains: ['rgba(90,80,60,A)', 'rgba(255,250,235,A)', 'rgba(60,70,60,A)'], peel: 6 + i % 3 * 4 }));
TX.concrete = canTex(512, 512, (g, w, h) => {   // the gali: broom-finished concrete, cracks, patches, a dark drain line (3.8 m wide)
  const R = rng(21); g.fillStyle = '#6e6a62'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) { g.fillStyle = R() < .5 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.05)'; g.fillRect(0, R() * h, w, 1 + R() * 3); }
  blotches(g, w, h, 30, ['rgba(30,28,24,A)', 'rgba(150,146,136,A)', 'rgba(40,50,40,A)'], 20, 100, .32, 22);
  g.strokeStyle = 'rgba(20,18,15,.28)'; g.lineWidth = 1.5; for (let i = 0; i < 4; i++) { let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (R() - .5) * 50; y += (R() - .5) * 50; g.lineTo(x, y); } g.stroke(); }
  g.fillStyle = 'rgba(20,20,22,.85)'; g.fillRect(w * .47, 0, w * .06, h); g.fillStyle = 'rgba(90,88,80,.9)'; for (let y = 0; y < h; y += 64) g.fillRect(w * .465, y, w * .07, 44);   // the covered drain
  grainy(g, w, h, 16, 23);
});
TX.shutter = canTex(256, 256, (g, w, h) => { const R = rng(41); g.fillStyle = '#6a6e72'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y + 6, w, 2); }
  blotches(g, w, h, 20, ['rgba(120,70,40,A)', 'rgba(30,30,30,A)'], 10, 50, .4, 42); g.fillStyle = '#2a2a2e'; g.fillRect(w / 2 - 10, h - 22, 20, 14); grainy(g, w, h, 16, 43); });
function winTex(seed, lit) {   // a window: glass, a grille, a curtain; lit ones glow warm (or TV-blue)
  return canTex(128, 160, (g, w, h) => {
    const R = rng(seed); g.fillStyle = lit === 2 ? '#3a5a9a' : (lit ? '#f2c27a' : '#0c1018'); g.fillRect(0, 0, w, h);
    if (lit) { const gr = g.createRadialGradient(w * .5, h * .4, 4, w * .5, h * .5, w * .9); gr.addColorStop(0, lit === 2 ? 'rgba(170,200,255,.7)' : 'rgba(255,240,200,.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    else { g.fillStyle = 'rgba(80,100,140,.18)'; g.beginPath(); g.moveTo(0, h * .1); g.lineTo(w * .6, 0); g.lineTo(w * .2, h); g.lineTo(0, h); g.fill(); }
    const cc = ['#8a3a4a', '#3a6a5a', '#c8a04a', '#5a4a8a'][Math.floor(R() * 4)];   // curtains, half-drawn
    g.fillStyle = lit ? cc : 'rgba(40,40,50,.85)'; g.globalAlpha = lit ? .75 : .6; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * (.25 + R() * .25), 0); g.quadraticCurveTo(w * .2, h * .6, w * .12, h); g.lineTo(0, h); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = '#141416'; g.lineWidth = 4; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); } for (const y of [.33, .66]) { g.beginPath(); g.moveTo(0, h * y); g.lineTo(w, h * y); g.stroke(); }
    g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(i * w / 4 + w / 8, h * .5, w / 10, 0, TAU); g.stroke(); }   // the round grille motifs
    g.strokeStyle = '#3a3a3e'; g.lineWidth = 8; g.strokeRect(0, 0, w, h);
  });
}
TX.winDark = [0, 1, 2, 3].map(i => winTex(200 + i, 0)); TX.winLit = winTex(210, 1); TX.winTV = winTex(211, 2);
function signTex(txt, bg, fg, seed) {   // a painted shop board (no brands)
  const t = canTex(512, 128, (g, w, h) => { const R = rng(seed); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 0, w, 10);
    g.fillStyle = fg; g.font = `700 64px ${DEVF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 4);
    blotches(g, w, h, 10, ['rgba(30,25,20,A)'], 10, 40, .35, seed); grainy(g, w, h, 14, seed + 1); }); TX_TEXT.push(t); return t;
}
TX.signs = [['शर्मा जनरल स्टोर', '#c83a2a', '#fff4d8'], ['साईं टेलर्स', '#2a5a9a', '#ffffff'], ['गुप्ता मेडिकल', '#2a7a4a', '#ffffff'], ['न्यू मोबाइल पॉइंट', '#e8b82a', '#1a1a2a'], ['अन्नपूर्णा भोजनालय', '#8a2a5a', '#ffe8c8'], ['ओम हार्डवेयर', '#3a3a8a', '#ffd84a'], ['लक्ष्मी स्वीट्स', '#d8682a', '#ffffff']].map((s, i) => signTex(s[0], s[1], s[2], 300 + i));

// ======================= the mohalla's own textures =======================
TX.brick = canTex(512, 512, (g, w, h) => {   // exposed brick (Yadav ji's house): uneven bricks, mortar, a few chips (2 m)
  const R = rng(131); g.fillStyle = '#a89a88'; g.fillRect(0, 0, w, h);
  const bw = 58, bh = 19;
  for (let r = 0; r * bh < h + bh; r++) for (let c = -1; c * bw < w + bw; c++) { const x = c * bw + (r % 2) * bw / 2, y = r * bh, v = .78 + R() * .32, dk = R() < .15;
    g.fillStyle = `rgb(${(dk ? 118 : 162) * v},${(dk ? 58 : 80) * v},${(dk ? 42 : 54) * v})`; g.fillRect(x + 2, y + 2, bw - 3, bh - 3);
    if (R() < .25) { g.fillStyle = 'rgba(255,230,200,.12)'; g.fillRect(x + 3, y + 3, bw - 6, 3); }
    if (R() < .12) { g.fillStyle = 'rgba(40,20,10,.35)'; g.beginPath(); g.arc(x + R() * bw, y + bh / 2, 3 + R() * 5, 0, TAU); g.fill(); } }
  blotches(g, w, h, 26, ['rgba(40,30,20,A)', 'rgba(220,210,190,A)', 'rgba(40,60,30,A)'], 20, 90, .22, 132); grainy(g, w, h, 20, 133);
});
TX.tin = canTex(256, 512, (g, w, h) => {   // a galvanised sheet gone to rust: streaks run down the slope
  const R = rng(141); g.fillStyle = '#9a9ea0'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { g.fillStyle = R() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; g.fillRect(R() * w, 0, 2 + R() * 6, h); }
  blotches(g, w, h, 34, ['rgba(150,72,28,A)', 'rgba(100,50,25,A)', 'rgba(50,50,50,A)'], 8, 60, .55, 142);
  for (let i = 0; i < 26; i++) { const x = R() * w, y = R() * h * .7, l = 60 + R() * 200, gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(130,60,20,.5)'); gr.addColorStop(1, 'rgba(130,60,20,0)'); g.fillStyle = gr; g.fillRect(x, y, 3 + R() * 5, l); }
  grainy(g, w, h, 18, 143);
});
TX.earth = canTex(512, 512, (g, w, h) => {   // a swept mud yard: pebbles, tufts of grass (4 m)
  const R = rng(151); g.fillStyle = '#9a7e5c'; g.fillRect(0, 0, w, h);
  blotches(g, w, h, 40, ['rgba(120,95,65,A)', 'rgba(70,52,34,A)', 'rgba(170,150,120,A)'], 20, 110, .4, 152);
  for (let i = 0; i < 2600; i++) { const v = R(); g.fillStyle = `rgba(${60 + v * 120},${50 + v * 100},${40 + v * 70},${.4 + R() * .4})`; g.beginPath(); g.ellipse(R() * w, R() * h, 1 + R() * 3, 1 + R() * 2, R() * 3, 0, TAU); g.fill(); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(80,110,40,.5)'; g.lineWidth = 1.2; const x = R() * w, y = R() * h; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 10, y - 4 - R() * 8); g.stroke(); } }
  grainy(g, w, h, 18, 153);
});
TX.pave = canTex(512, 512, (g, w, h) => {   // Mishra ji's aangan: old brick paving, moss in the joints (2 m)
  const R = rng(161); g.fillStyle = '#6a5a4a'; g.fillRect(0, 0, w, h);
  const bw = 64, bh = 32;
  for (let r = 0; r * bh < h; r++) for (let c = -1; c * bw < w + bw; c++) { const x = c * bw + (r % 2) * bw / 2, y = r * bh, v = .75 + R() * .3; g.fillStyle = `rgb(${172 * v},${96 * v},${72 * v})`; g.fillRect(x + 2, y + 2, bw - 4, bh - 4); if (R() < .3) { g.fillStyle = 'rgba(60,40,30,.22)'; g.fillRect(x + 2, y + bh / 2, bw - 4, bh / 2 - 2); } }
  g.strokeStyle = 'rgba(70,100,40,.35)'; g.lineWidth = 2; for (let r = 0; r * bh < h; r++) if (R() < .4) { g.beginPath(); g.moveTo(0, r * bh + 1); g.lineTo(w, r * bh + 1); g.stroke(); }
  blotches(g, w, h, 30, ['rgba(40,30,20,A)', 'rgba(230,210,190,A)'], 20, 80, .2, 162); grainy(g, w, h, 18, 163);
});
TX.barkM = canTex(256, 512, (g, w, h) => {   // mango bark: dark, deeply fissured, grey lichen
  const R = rng(171); g.fillStyle = '#3e3228'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(14,10,8,${.35 + R() * .45})`; g.lineWidth = 1.5 + R() * 4; g.beginPath(); const x = R() * w; g.moveTo(x, 0); g.bezierCurveTo(x + 10, h * .3, x - 10, h * .6, x + 5, h); g.stroke(); }
  for (let i = 0; i < 70; i++) { g.strokeStyle = 'rgba(150,135,115,.25)'; g.lineWidth = 1; g.beginPath(); const x = R() * w, y = R() * h; g.moveTo(x, y); g.lineTo(x + 2, y + 18 + R() * 30); g.stroke(); }
  blotches(g, w, h, 24, ['rgba(160,165,140,A)', 'rgba(20,16,12,A)'], 6, 26, .5, 172); grainy(g, w, h, 20, 173);
});
TX.leafM = canTex(256, 256, (g, w, h) => {   // the canopy's mass: dense, glossy, dark mango leaves
  const R = rng(181); g.fillStyle = '#16301a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 700; i++) { const v = R(), x = R() * w, y = R() * h, a = R() * TAU, l = 14 + R() * 12; g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = `rgb(${22 + v * 46},${52 + v * 78},${22 + v * 28})`; g.beginPath(); g.moveTo(-l / 2, 0); g.quadraticCurveTo(0, -l * .22, l / 2, 0); g.quadraticCurveTo(0, l * .22, -l / 2, 0); g.fill();
    if (v > .6) { g.strokeStyle = 'rgba(220,240,180,.3)'; g.lineWidth = .8; g.beginPath(); g.moveTo(-l / 2, 0); g.lineTo(l / 2, 0); g.stroke(); } g.restore(); }
}, [2, 2]);
TX.leafCard = canTex(256, 256, (g, w, h) => {   // a whorl of long mango leaves at a twig's end, on transparent (for the cards round the canopy's edge)
  const R = rng(191); g.clearRect(0, 0, w, h);
  for (let i = 0; i < 15; i++) { const a = R() * TAU, len = 70 + R() * 44, wd = 11 + R() * 6, ang = a + (R() - .5) * .5, v = R(), droop = (R() - .5) * .5;
    g.save(); g.translate(w / 2 + Math.cos(a) * 10, h / 2 + Math.sin(a) * 10); g.rotate(ang);
    const leaf = () => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * .45, -wd + droop * 10, len, droop * 18); g.quadraticCurveTo(len * .5, wd + droop * 10, 0, 0); };
    leaf(); g.fillStyle = `rgb(${20 + v * 50},${50 + v * 80},${20 + v * 26})`; g.fill();
    const sh = g.createLinearGradient(0, -wd, 0, wd); sh.addColorStop(0, 'rgba(255,255,230,.16)'); sh.addColorStop(1, 'rgba(0,0,0,.22)'); leaf(); g.fillStyle = sh; g.fill();
    g.strokeStyle = 'rgba(210,235,160,.4)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(2, 0); g.quadraticCurveTo(len * .5, droop * 6, len - 4, droop * 17); g.stroke(); g.restore(); }
}, [1, 1]);
TX.niwar = canTex(128, 128, (g, w, h) => { g.fillStyle = '#c8b08a'; g.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 8) { g.fillStyle = 'rgba(90,70,40,.38)'; g.fillRect(i, 0, 3, h); g.fillRect(0, i, w, 3); } grainy(g, w, h, 16, 201); }, [3, 6]);
function doorTex(base, seed) { return canTex(128, 256, (g, w, h) => { const R = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 4; for (const [y0, y1] of [[14, 110], [130, 240]]) g.strokeRect(14, y0, w - 28, y1 - y0);
  g.fillStyle = 'rgba(255,255,255,.08)'; for (const [y0, y1] of [[14, 110], [130, 240]]) g.fillRect(16, y0 + 2, w - 32, 6);
  blotches(g, w, h, 18, ['rgba(140,110,80,A)', 'rgba(30,20,10,A)'], 4, 18, .6, seed + 1);   // paint flaking to wood
  g.fillStyle = '#c8a040'; g.fillRect(w - 26, h * .5 - 4, 12, 8); grainy(g, w, h, 16, seed + 2); }); }
TX.doorY = doorTex('#3a6aa0', 211); TX.doorM = doorTex('#6a3a1e', 212);
TX.cement = canTex(256, 256, (g, w, h) => { const R = rng(221); g.fillStyle = '#7a7670'; g.fillRect(0, 0, w, h); blotches(g, w, h, 26, ['rgba(40,36,30,A)', 'rgba(170,165,150,A)'], 14, 60, .3, 222);
  g.strokeStyle = 'rgba(30,26,22,.35)'; g.lineWidth = 1.4; for (let i = 0; i < 5; i++) { let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - .5) * 40; y += (R() - .5) * 40; g.lineTo(x, y); } g.stroke(); } grainy(g, w, h, 14, 223); });
TX.oxide = canTex(256, 256, (g, w, h) => { const R = rng(231); g.fillStyle = '#8a3428'; g.fillRect(0, 0, w, h); blotches(g, w, h, 20, ['rgba(60,20,14,A)', 'rgba(200,110,90,A)'], 20, 70, .22, 232);
  g.strokeStyle = 'rgba(30,10,8,.5)'; g.lineWidth = 2; for (let i = 0; i <= w; i += 128) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } grainy(g, w, h, 10, 233); });
function quiltTex(base, fl, seed) { return canTex(256, 256, (g, w, h) => { const R = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 30; i++) { const x = R() * w, y = R() * h, r = 8 + R() * 10; g.fillStyle = fl; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; g.beginPath(); g.ellipse(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6, r * .5, r * .3, a, 0, TAU); g.fill(); } g.fillStyle = '#f2d27a'; g.beginPath(); g.arc(x, y, r * .25, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.setLineDash([5, 5]); g.lineWidth = 1.5; for (let i = 32; i < w; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } g.setLineDash([]);
  grainy(g, w, h, 12, seed + 1); }); }
TX.quilts = [['#b8283a', '#f2a8b8', 241], ['#2a5a9a', '#a8d0f0', 242], ['#e8902a', '#fff0c0', 243], ['#3a7a4a', '#d8f0a8', 244], ['#7a3a8a', '#f0c0f0', 245], ['#c84a2a', '#ffe0a0', 246]].map(q => quiltTex(q[0], q[1], q[2]));
TX.sheetW = canTex(256, 256, (g, w, h) => { g.fillStyle = '#e8e6de'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(60,90,160,.35)'; g.lineWidth = 3; for (let i = 0; i < w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } grainy(g, w, h, 10, 251); });
TX.calendar = canTex(256, 360, (g, w, h) => { g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, w, h);   // a wall calendar: a sunrise over a lotus pond (no deity drawn), the month's grid
  const sg = g.createLinearGradient(0, 20, 0, 200); sg.addColorStop(0, '#f2a040'); sg.addColorStop(1, '#f8d880'); g.fillStyle = sg; g.fillRect(16, 16, w - 32, 190);
  g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(w / 2, 120, 40, 0, TAU); g.fill(); g.fillStyle = '#4a8aa8'; g.fillRect(16, 150, w - 32, 56);
  g.fillStyle = '#e86a9a'; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(w / 2 + (k - 2.5) * 10, 165, 6, 18, (k - 2.5) * .3, 0, TAU); g.fill(); }
  g.fillStyle = '#8a1a1a'; g.font = `700 30px ${DEVF}`; g.textAlign = 'center'; g.fillText('शुभ लाभ', w / 2, 240);
  g.strokeStyle = 'rgba(60,40,30,.45)'; g.lineWidth = 1; for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) g.strokeRect(20 + c * 31, 260 + r * 22, 31, 22);
}); TX_TEXT.push(TX.calendar);
TX.plateM = canTex(256, 80, (g, w, h) => { g.fillStyle = '#f2ead0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a1a1a'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#8a1a1a'; g.font = `700 36px ${DEVF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('मिश्रा निवास', w / 2, h / 2 + 2); }); TX_TEXT.push(TX.plateM);
TX.inside = canTex(128, 256, (g, w, h) => { const gr = g.createRadialGradient(w * .6, h * .45, 4, w * .5, h * .5, h * .7); gr.addColorStop(0, '#d89048'); gr.addColorStop(.5, '#6a3a1a'); gr.addColorStop(1, '#1a0e08'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(20,10,6,.7)'; g.fillRect(0, h * .7, w * .7, h * .3); }, [1, 1]);

// ---------------- materials ----------------
const MAT = {
  wire: M({ color: 0x0a0a0c, roughness: .6 }), iron: M({ color: 0x2a2e32, roughness: .45, metalness: .45 }), steel: M({ color: 0x9aa2aa, roughness: .3, metalness: .55, emissive: 0x0c0e10 }),
  frame: M({ color: 0x3a3430, roughness: .6 }), slab: M({ color: 0x8e887c, roughness: .9 }), tank: M({ color: 0x18191c, roughness: .55 }), coping: M({ color: 0xd8d0c0, roughness: .8 }),
  walls: TX.walls.map(t => M({ map: t, roughness: .9 })), shutter: M({ map: TX.shutter, roughness: .5, metalness: .35 }),
  winDark: TX.winDark.map(t => M({ map: t, roughness: .2, metalness: .3 })), winLit: new T3.MeshBasicMaterial({ map: TX.winLit, color: 0xd8c8a8 }), winTV: new T3.MeshBasicMaterial({ map: TX.winTV, color: 0xa8b8d8 }),
  pot: M({ color: 0xa8542e, roughness: .8 }), leaf: M({ map: TX.leafM, color: 0xc8e0b0, roughness: .8 }), leafDark: M({ map: TX.leafM, color: 0x9ab890, roughness: .8 }),
  cloth: [0x9a4a4a, 0x4a5a8a, 0xb89a4a, 0xd8d2c4, 0x5a7a5a, 0xa87090].map(c => M({ color: c, roughness: .95, side: T3.DoubleSide })),
  brick: M({ map: TX.brick, roughness: .92 }), tin: M({ map: TX.tin, roughness: .45, metalness: .35, side: T3.DoubleSide }), tinNew: M({ color: 0xc8d0d6, roughness: .22, metalness: .75, side: T3.DoubleSide, emissive: 0x101214 }),
  earth: M({ map: TX.earth, roughness: .95 }), pave: M({ map: TX.pave, roughness: .9 }), concrete: M({ map: TX.concrete, roughness: .8 }), cement: M({ map: TX.cement, roughness: .7 }), oxide: M({ map: TX.oxide, roughness: .3, metalness: .05 }),
  bark: M({ map: TX.barkM, roughness: .95 }), canopy: M({ map: TX.leafM, roughness: .55 }), card: M({ map: TX.leafCard, alphaTest: .42, side: T3.DoubleSide, roughness: .5 }),
  mango: M({ color: 0xffffff, roughness: .38 }), stem: M({ color: 0x4a3a1e, roughness: .8 }),
  wood: M({ color: 0x7a5432, roughness: .7 }), woodDark: M({ color: 0x3a2618, roughness: .7 }), niwar: M({ map: TX.niwar, roughness: .95 }),
  doorY: M({ map: TX.doorY, roughness: .6 }), doorM: M({ map: TX.doorM, roughness: .55 }), inside: new T3.MeshBasicMaterial({ map: TX.inside, color: 0x000000 }),
  wallM: M({ map: oldWall({ seed: 260, base: '#e6cf94', under: '#f2e8c4', stains: ['rgba(90,80,60,A)', 'rgba(255,250,235,A)', 'rgba(60,70,60,A)'], peel: 8 }), roughness: .9 }),
  wallY: M({ map: oldWall({ seed: 261, base: '#93b4cc', under: '#dce8f0', stains: ['rgba(70,80,90,A)', 'rgba(255,255,255,A)', 'rgba(60,70,60,A)'], peel: 14 }), roughness: .9 }),
  wallR: M({ map: oldWall({ seed: 262, base: '#b4d0bc', under: '#e8f0e8', stains: ['rgba(80,90,80,A)', 'rgba(255,255,250,A)'], peel: 3 }), roughness: .85 }),
  plinth: M({ color: 0x7a3a2a, roughness: .8 }), sheet: M({ map: TX.sheetW, roughness: .9 }), quilts: TX.quilts.map(t => M({ map: t, roughness: .95 })),
  plastic: M({ color: 0x2a6ab8, roughness: .4 }), clay: M({ color: 0xa8603a, roughness: .85 }), steelPot: M({ color: 0xc8ccd0, roughness: .2, metalness: .85, emissive: 0x202224 }),
  water: M({ color: 0x1a2028, roughness: .05, metalness: .6, transparent: true, opacity: .8 }), rock: M({ color: 0x6a6660, roughness: .9 }), rubber: M({ color: 0x141416, roughness: .9 }),
};

// ---------------- sky, stars, lights, fog ----------------
const SKY = new T3.Mesh(new T3.SphereGeometry(600, 32, 16), new T3.ShaderMaterial({
  side: T3.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new T3.Color(0x04060f) }, mid: { value: new T3.Color(0x0e1530) }, low: { value: new T3.Color(0x3a2a32) } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > .08 ? mix(mid, top, smoothstep(.08, .6, h)) : mix(low, mid, smoothstep(-.04, .08, h)); gl_FragColor = vec4(c,1.); }',
})); SKY.renderOrder = -10; SC.add(SKY);
{ const R = rng(7), pos = []; for (let i = 0; i < 260; i++) { const a = R() * TAU, e = .15 + R() * 1.2; pos.push(Math.cos(a) * Math.cos(e) * 580, Math.sin(e) * 580, Math.sin(a) * Math.cos(e) * 580); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); const st = new T3.Points(g, new T3.PointsMaterial({ color: 0xaab4d8, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: .55 })); SKY.add(st); }
const HEMI = new T3.HemisphereLight(0x3a4a7a, 0x141210, .3); SC.add(HEMI);
const SUN = new T3.DirectionalLight(0x8a9ad8, .3); SUN.castShadow = true; SUN.shadow.mapSize.set(2048, 2048);   // the moon
Object.assign(SUN.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 160 }); SUN.shadow.bias = -.0005; SUN.shadow.normalBias = .04;
SC.add(SUN); SC.add(SUN.target);
SC.fog = new T3.Fog(0x0e1428, 25, 110);
const LIGHTS = [HEMI, SUN];
function pointL(col, I, dist, decay, x, y, z, parent) { const l = new T3.PointLight(col, I, dist, decay); l.position.set(x, y, z); parent.add(l); LIGHTS.push(l); return l; }

// a tapered, slightly knotty tube along a curve (trunk, limbs, roots, the डाली); bark grain runs along it
function taper(pts, r0, r1, mat, parent, o = {}) {
  const c = new T3.CatmullRomCurve3(pts.map(q => V3(q[0], q[1], q[2])), false, 'catmullrom', .5), ts = o.seg || Math.max(14, pts.length * 9), rs = o.rs || 12, len = c.getLength();
  const g = new T3.TubeGeometry(c, ts, 1, rs, false), p = g.attributes.position, uv = g.attributes.uv, v = new T3.Vector3();
  for (let i = 0; i <= ts; i++) { const u = i / ts, cp = c.getPointAt(u), r = lerp(r0, r1, Math.pow(u, o.pow || 1)) * (1 + (o.knot || 0) * Math.sin(u * 19 + (o.seed || 0)) * Math.sin(u * 7.3 + 1));
    for (let j = 0; j <= rs; j++) { const k = i * (rs + 1) + j; v.fromBufferAttribute(p, k).sub(cp).multiplyScalar(r * (1 + (o.lump || .06) * Math.sin(j * 2.3 + i * .7))).add(cp); p.setXYZ(k, v.x, v.y, v.z); uv.setXY(k, j / rs * Math.max(1, r0 * 6), u * len / .8); } }
  g.computeVertexNormals(); const m = put(g, mat, 0, 0, 0, parent, o); m._curve = c; return m;
}
const ROADG = new T3.Group(); SC.add(ROADG);   // everything outdoors
const OUT = ROADG;

// a building front (the neighbours): rounded block, world-scaled plaster, windows with chajjas, a parapet, a water tank
let _bseed = 1;
function building(cx, cz, w, d, floors, face, o = {}) {
  const R = rng(o.seed || (_bseed++ * 13)), h = floors * 3.0 + .4, mi = o.col ?? Math.floor(R() * MAT.walls.length), mat = MAT.walls[mi];
  wrb(w, h, d, .08, mat, cx, 0, cz, o.parent || ROADG, 2, 2.9);
  const P = o.parent || ROADG, n = { '+z': [0, 1], '-z': [0, -1], '+x': [1, 0], '-x': [-1, 0] }[face], ry = Math.atan2(n[0], n[1]);
  const half = (n[0] ? d : w) / 2, fd = (n[0] ? w : d) / 2;
  const pos = (u, y, out) => { const ux = n[1] ? u * (n[1] > 0 ? 1 : -1) : 0, uz = n[0] ? u * (n[0] > 0 ? -1 : 1) : 0; return [cx + n[0] * (fd + out) + ux, y, cz + n[1] * (fd + out) + uz]; };
  if (o.shop) { const sw = Math.min(w * .7, 3.4), p1 = pos(0, 0, .01); plane(sw, 2.5, MAT.shutter, p1[0], 1.4, p1[2], P, { ry });
    const ch = pos(0, 0, .45); rb(sw + .6, .08, .9, .03, MAT.slab, ch[0], 2.72, ch[2], P, { ry }); }
  else if (!o.noDoor) { const du = (R() - .5) * (half - 1), dp = pos(du, 0, .02); rb(1.0, 2.15, .1, .03, M({ color: [0x5a3418, 0x2a4a6a, 0x6a2a2a, 0x3a5a3a][Math.floor(R() * 4)], roughness: .55 }), dp[0], .02, dp[2], P, { ry });
    const st = pos(du, 0, .35); rb(1.4, .18, .7, .05, MAT.slab, st[0], 0, st[2], P, { ry }); }
  for (let f = (o.win0 ?? 1); f < floors; f++) { const y = f * 3.0 + .9, nw = Math.max(1, Math.floor((half * 2 - .6) / 2.2));
    for (let k = 0; k < nw; k++) { const u = (k - (nw - 1) / 2) * 2.2, lit = R() < (o.litP ?? .18), p = pos(u, 0, .02);
      rb(1.32, 1.42, .12, .04, MAT.frame, p[0], y - .08, p[2], P, { ry });
      const pg = pos(u, 0, .085); const wm = plane(1.16, 1.26, lit ? MAT.winLit : MAT.winDark[Math.floor(R() * 4)], pg[0], y + .63, pg[2], P, { ry }); if (lit) LITWIN.push(wm);
      const pc = pos(u, 0, .3); rb(1.8, .07, .62, .03, MAT.slab, pc[0], y + 1.45, pc[2], P, { ry }); } }
  const top = floors * 3.0 + .4, pp = pos(0, 0, -.08); rb(n[0] ? .16 : w, .85, n[0] ? d : .16, .05, mat, pp[0], top, pp[2], P);
  const pq = pos(0, 0, -.08); rb(n[0] ? .26 : w + .06, .08, n[0] ? d + .06 : .26, .03, MAT.coping, pq[0], top + .85, pq[2], P);
  if (R() < .8) { const tk = pos((R() - .5) * half, 0, -fd * .8); lathe([[0, 0], [.62, 0], [.66, .2], [.64, .35], [.67, .5], [.65, .65], [.67, .8], [.62, 1.0], [.3, 1.12], [.18, 1.14], [.18, 1.22], [0, 1.22]], MAT.tank, tk[0], top + .35, tk[2], P);
    rb(1.5, .35, 1.5, .04, MAT.slab, tk[0], top, tk[2], P); }
  return { top, h };
}
const LITWIN = [];
function lamp(x, z, dir = 1, lit = true, parent = ROADG) {
  lathe([[0, 0], [.13, 0], [.12, .3], [.085, .4], [.06, 7.4], [0, 7.4]], MAT.steel, x, 0, z, parent, { seg: 16 });
  const tip = [x, 7.55, z + dir * 1.7]; tubeP([[x, 7.0, z], [x, 7.5, z + dir * .3], [x, 7.65, z + dir * 1.0], tip], .045, MAT.steel, parent, { rs: 8 });
  rb(.32, .14, .7, .06, MAT.steel, tip[0], tip[1] - .1, tip[2] + dir * .2, parent);
  const lensM = new T3.MeshBasicMaterial({ color: 0xffd090 }); panel(.22, .55, .06, lensM, tip[0], tip[1] - .105, tip[2] + dir * .2, parent, { rx: Math.PI / 2 });
  const sp = glowSprite(0xffa850, 2.6, parent, tip[0], tip[1] - .3, tip[2] + dir * .2, .85);
  const L = pointL(0xffa050, 0, 24, 1.4, tip[0], tip[1] - .5, tip[2] + dir * .2, parent);
  return { lensM, sp, L };
}
function poleWires(xs, z, parent = ROADG) {
  const tops = xs.map(x => { lathe([[0, 0], [.14, 0], [.1, 8.6], [0, 8.6]], M({ color: 0x8a867c, roughness: .9 }), x, 0, z, parent, { seg: 8 }); rb(1.4, .1, .1, .03, MAT.iron, x, 8.2, z, parent); return x; });
  for (let i = 0; i < tops.length - 1; i++) for (const [dz, dy] of [[-.6, 8.3], [0, 8.3], [.6, 8.3], [.2, 7.4]]) wire([tops[i], dy, z + dz], [tops[i + 1], dy, z + dz], .35 + (i % 3) * .1, parent);
}


// ======================= "पहरा": A SLEEPER COACH AT NIGHT, THE TRACK OUTSIDE, A PLATFORM IN THE MORNING =======================
// The coach: x along its length (the door end at +x), floor y 0, the main bays' windows at z -1.45 (the platform side), the aisle at z .4..85,
// the side berths against z +1.45. Bays every 2.4 m at x -4.8, -2.4, 0 (Meera's), 2.4; the vestibule and the door at x 3.6..6.0.
const COACHG = new T3.Group(); SC.add(COACHG);
const SIDEWALLG = new T3.Group(); COACHG.add(SIDEWALLG);     // the side wall (hidden for the dollhouse two-shots)
const MAINWALLG = new T3.Group(); COACHG.add(MAINWALLG);     // the window wall, inside and out (a foreground over people seen through a window)
const OUTSKIN = new T3.Group(); COACHG.add(OUTSKIN);
const NIGHTG = new T3.Group(); SC.add(NIGHTG);               // the line at night, sliding past
const NEARG = new T3.Group(); NIGHTG.add(NEARG); const FARG = new T3.Group(); NIGHTG.add(FARG);
const PLATG = new T3.Group(); SC.add(PLATG);                 // the station in the morning
const BAYS = [-4.8, -2.4, 0, 2.4], CX0 = -6.1, CX1 = 6.0, ZW = 1.45, WY0 = .8, WY1 = 1.52, CEIL = 2.42, SEAT = .52, DOORX = [4.5, 5.3], PLY = -.45;
const TRAIN_V = 20;

// ---- textures ----
TX.rexine = canTex(256, 256, (g, w, h) => { const R = rng(501); g.fillStyle = '#2c5a7c'; g.fillRect(0, 0, w, h);
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(0,0,20,.12)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 64) { g.fillStyle = 'rgba(10,20,40,.4)'; g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, y + 3, w, 2); }
  blotches(g, w, h, 14, ['rgba(10,20,30,A)', 'rgba(200,220,240,A)'], 8, 40, .18, 502); grainy(g, w, h, 12, 503); });
TX.lam = canTex(512, 742, (g, w, h) => { const R = rng(511); g.fillStyle = '#e4dccb'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) { g.fillStyle = R() < .5 ? 'rgba(120,110,90,.08)' : 'rgba(255,255,255,.12)'; g.fillRect(R() * w, R() * h, 2, 2); }
  blotches(g, w, h, 18, ['rgba(110,100,80,A)', 'rgba(60,60,60,A)'], 20, 90, .1, 512);
  const gf = g.createLinearGradient(0, h, 0, h - 120); gf.addColorStop(0, 'rgba(40,34,26,.35)'); gf.addColorStop(1, 'rgba(40,34,26,0)'); g.fillStyle = gf; g.fillRect(0, h - 120, w, 120); grainy(g, w, h, 10, 513); });
TX.coachOut = canTex(512, 742, (g, w, h) => { const R = rng(521); g.fillStyle = '#2a4c86'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { const x = R() * w, len = h * (.2 + R() * .6), gr = g.createLinearGradient(0, h - len, 0, h); gr.addColorStop(0, 'rgba(60,40,20,0)'); gr.addColorStop(1, 'rgba(60,40,20,.35)'); g.fillStyle = gr; g.fillRect(x, h - len, 3 + R() * 10, len); }
  g.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 2, h); for (let y = 0; y < h; y += 24) { g.fillStyle = 'rgba(255,255,255,.08)'; for (let x = 6; x < w; x += 128) g.fillRect(x, y, 3, 3); }
  blotches(g, w, h, 30, ['rgba(20,20,30,A)', 'rgba(140,110,80,A)'], 20, 120, .22, 522); grainy(g, w, h, 14, 523); });
TX.floorC = canTex(256, 256, (g, w, h) => { g.fillStyle = '#4a4844'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, y + 2, w, 1); }
  blotches(g, w, h, 20, ['rgba(20,16,10,A)', 'rgba(120,110,90,A)'], 10, 50, .3, 531); grainy(g, w, h, 16, 532); }, [6, 2]);
const BLANK = [['#7a2a2a', '#e8c070'], ['#2a4a6a', '#c8d8e8'], ['#4a5a2a', '#d8c890'], ['#5a3a6a', '#e8b8d0'], ['#6a4a2a', '#f0e0c0']];
TX.blankets = BLANK.map((c, i) => canTex(256, 256, (g, w, h) => { g.fillStyle = c[0]; g.fillRect(0, 0, w, h); g.fillStyle = c[1]; g.globalAlpha = .35;
  for (let k = 0; k < w; k += 32) { g.fillRect(k, 0, 6, h); g.fillRect(0, k, w, 6); } g.globalAlpha = 1; grainy(g, w, h, 22, 540 + i); }));
TX.platform = canTex(512, 512, (g, w, h) => { const R = rng(551); g.fillStyle = '#a49c8e'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { g.fillStyle = `rgba(${R() < .5 ? '255,255,255' : '0,0,0'},${.03 + R() * .05})`; g.fillRect(x + 1, y + 1, 62, 62); }
  g.strokeStyle = 'rgba(50,44,36,.35)'; g.lineWidth = 2; for (let k = 0; k <= w; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, h); g.moveTo(0, k); g.lineTo(w, k); g.stroke(); }
  blotches(g, w, h, 30, ['rgba(40,30,20,A)', 'rgba(120,40,30,A)', 'rgba(200,200,190,A)'], 10, 70, .3, 552); grainy(g, w, h, 18, 553); });
TX.board = canTex(512, 140, (g, w, h) => { g.fillStyle = '#f2c81a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a1a1a'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
  g.fillStyle = '#141414'; g.font = `700 78px ${DEVF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('शिवपुर जं.', w / 2, h / 2 + 6); grainy(g, w, h, 10, 561); }); TX_TEXT.push(TX.board);
TX.sNum = canTex(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#f4f0e4'; g.font = '700 84px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('S4', w / 2, h / 2 + 4); }, [1, 1]);
TX.toilet = canTex(256, 96, (g, w, h) => { g.fillStyle = '#1e5a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = `700 50px ${DEVF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('शौचालय', w / 2, h / 2 + 4); }); TX_TEXT.push(TX.toilet);
TX.chai = canTex(256, 96, (g, w, h) => { g.fillStyle = '#c8302a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff4d8'; g.font = `700 60px ${DEVF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('चाय', w / 2, h / 2 + 4); grainy(g, w, h, 12, 571); }); TX_TEXT.push(TX.chai);
TX.coachStrip = canTex(1024, 160, (g, w, h) => { g.fillStyle = '#2a4c86'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { const x = 40 + i * 110; g.fillStyle = '#0c0e14'; g.fillRect(x, 48, 70, 42); g.fillStyle = '#9aa0a8'; for (let k = 1; k < 4; k++) g.fillRect(x, 48 + k * 10.5, 70, 2); }
  g.fillStyle = 'rgba(60,40,20,.3)'; g.fillRect(0, h - 30, w, 30); grainy(g, w, h, 14, 581); });
TX.field = canTex(512, 512, (g, w, h) => { const R = rng(591); g.fillStyle = '#20221a'; g.fillRect(0, 0, w, h); blotches(g, w, h, 60, ['rgba(60,70,40,A)', 'rgba(10,10,8,A)', 'rgba(90,80,60,A)'], 10, 80, .4, 592);
  for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, y, w, 4); } grainy(g, w, h, 20, 593); }, [40, 12]);
TX.gravel = canTex(256, 256, (g, w, h) => { const R = rng(601); g.fillStyle = '#5a564e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${R() < .5 ? '20,18,16' : '200,190,170'},${.2 + R() * .3})`; g.beginPath(); g.arc(R() * w, R() * h, 1 + R() * 3, 0, TAU); g.fill(); } }, [30, 1]);

const MATR = {
  rex: M({ map: TX.rexine, roughness: .42 }), lam: M({ map: TX.lam, roughness: .6 }), lamDark: M({ color: 0x7a766c, roughness: .7 }), under: M({ color: 0x16181c, roughness: .9 }),
  out: M({ map: TX.coachOut, roughness: .55, metalness: .2 }), roof: M({ color: 0x4a4e54, roughness: .6, metalness: .3, side: T3.DoubleSide }), floor: M({ map: TX.floorC, roughness: .8 }),
  ceil: M({ color: 0xe8e4da, roughness: .85, side: T3.DoubleSide }), frame: M({ color: 0x8a8476, roughness: .45, metalness: .45 }), fan: M({ color: 0x30343a, roughness: .45, metalness: .5 }),
  tube: new T3.MeshBasicMaterial({ color: 0xf4f8ff }), night: new T3.MeshBasicMaterial({ color: 0x3a5cff }), blankets: TX.blankets.map(t => M({ map: t, roughness: .95 })),
  hair: M({ color: 0x141214, roughness: .6 }), pillow: M({ color: 0xe8e2d4, roughness: .95 }),
  plat: M({ map: TX.platform, roughness: .85 }), yellow: M({ color: 0xe8c020, roughness: .7 }), pillar: M({ color: 0xe4dac4, roughness: .8 }), pillarB: M({ color: 0x8a2a2a, roughness: .7 }),
  board: M({ map: TX.board, roughness: .55 }), sNum: new T3.MeshBasicMaterial({ map: TX.sNum, transparent: true, color: 0xb8b4aa }), toilet: M({ map: TX.toilet, roughness: .5 }), chai: M({ map: TX.chai, roughness: .6 }),
  strip: M({ map: TX.coachStrip, roughness: .55, metalness: .2 }), field: M({ map: TX.field, roughness: 1 }), gravel: M({ map: TX.gravel, roughness: 1 }), rail: M({ color: 0x8a8a8e, roughness: .3, metalness: .8 }),
  glassDark: M({ color: 0x0a0c12, roughness: .12, metalness: .5 }), bags: [0x2a2a30, 0x8a2a2a, 0x2a5a3a, 0x6a5030, 0x3a3a6a].map(c => M({ color: c, roughness: .8 })),
  bottle: M({ color: 0x9ac8e8, roughness: .1, transparent: true, opacity: .55 }), sleeper: M({ color: 0x5a4a3a, roughness: .9 }),
};

// ---- the walls: an inner laminate skin and an outer blue skin, with holes for the windows and the door ----
function subIv(iv, holes) { let out = [iv]; for (const h of holes) { const n = []; for (const [a, b] of out) { if (h[1] <= a || h[0] >= b) { n.push([a, b]); continue; } if (h[0] > a) n.push([a, h[0]]); if (h[1] < b) n.push([h[1], b]); } out = n; } return out.filter(([a, b]) => b - a > .01); }
function coachWall(zs, P) {
  const zi = zs * (ZW + .025), zo = zs * (ZW + .085), D = [DOORX], Wn = BAYS.map(x => [x - .55, x + .55]);
  const band = (y0, y1, holes, mat, z, p) => subIv([CX0, CX1], holes).forEach(([a, b]) => wrb(b - a, y1 - y0, .05, .012, mat, (a + b) / 2, y0, z, p, 2, 2.9));
  band(0, WY0, D, MATR.lam, zi, P); band(WY0, WY1, D.concat(Wn), MATR.lam, zi, P); band(WY1, CEIL, D, MATR.lam, zi, P); wrb(DOORX[1] - DOORX[0], CEIL - 2.05, .05, .012, MATR.lam, (DOORX[0] + DOORX[1]) / 2, 2.05, zi, P, 2, 2.9);
  band(-.62, 0, [], MATR.out, zo, P); band(0, WY0, D, MATR.out, zo, P); band(WY0, WY1, D.concat(Wn), MATR.out, zo, P); band(WY1, 2.62, D, MATR.out, zo, P); wrb(DOORX[1] - DOORX[0], 2.62 - 2.05, .05, .012, MATR.out, (DOORX[0] + DOORX[1]) / 2, 2.05, zo, P, 2, 2.9);
  for (const [a, b] of [DOORX]) { rb(.05, 2.05, .14, .01, MATR.frame, a - .02, 0, zs * 1.5, P); rb(.05, 2.05, .14, .01, MATR.frame, b + .02, 0, zs * 1.5, P); }
}
coachWall(-1, MAINWALLG); coachWall(1, SIDEWALLG);
const BARSG = BAYS.map(() => new T3.Group());
BAYS.forEach((x, k) => { for (const zs of [-1, 1]) { const P = zs < 0 ? BARSG[k] : SIDEWALLG; if (zs < 0) MAINWALLG.add(P);
  rb(1.16, .05, .16, .01, MATR.frame, x, WY0 - .03, zs * 1.5, P); rb(1.16, .05, .16, .01, MATR.frame, x, WY1 - .02, zs * 1.5, P);
  rb(.05, WY1 - WY0, .16, .01, MATR.frame, x - .58, WY0, zs * 1.5, P); rb(.05, WY1 - WY0, .16, .01, MATR.frame, x + .58, WY0, zs * 1.5, P);
  for (const dy of [.18, .36, .54]) rodBetween([x - .56, WY0 + dy, zs * 1.47], [x + .56, WY0 + dy, zs * 1.47], .012, MAT.steel, P);
  rodBetween([x, WY0, zs * 1.47], [x, WY1, zs * 1.47], .012, MAT.steel, P);
  rb(.55, .035, .3, .01, MATR.lam, x, .74, zs * 1.28, P); rodBetween([x, .74, zs * 1.42], [x, .6, zs * 1.44], .012, MAT.steel, P); } });   // the little window table
// floor, ceiling, ends, roof, skirt
wrb(CX1 - CX0, .06, 2.98, .01, MATR.floor, (CX0 + CX1) / 2, -.06, 0, COACHG, 1, 1);
plane(CX1 - CX0, 2.98, MATR.ceil, (CX0 + CX1) / 2, CEIL, 0, COACHG, { rx: Math.PI / 2 });
for (const zs of [-1, 1]) rb(CX1 - CX0, .14, .2, .04, MATR.lam, (CX0 + CX1) / 2, CEIL - .14, zs * 1.36, COACHG);   // the cornice
rb(.06, CEIL, 2.98, .01, MATR.lam, CX0 - .03, 0, 0, COACHG); rb(.06, CEIL, 2.98, .01, MATR.lam, CX1 + .03, 0, 0, COACHG);
rb(.05, 1.95, .78, .02, MATR.lamDark, CX1 - .01, 0, .5, COACHG); panel(.5, .28, .03, MATR.glassDark, CX1 - .045, 1.5, .5, COACHG, { ry: -Math.PI / 2 });   // the gangway door
panel(.62, .23, .02, MATR.toilet, CX1 - .04, 2.1, -.6, COACHG, { ry: -Math.PI / 2 });
arcRoof(3.2, CX1 - CX0, 3.12, MATR.roof, (CX0 + CX1) / 2, 2.95, 0, OUTSKIN); rb(CX1 - CX0, .9, 2.6, .05, MATR.under, (CX0 + CX1) / 2, -1.5, 0, OUTSKIN);
panel(.6, .3, .01, MATR.sNum, 4.0, 1.95, -1.565, OUTSKIN, { ry: Math.PI });
// the rest of this coach, and the coaches either side (only ever seen from the platform)
for (const [a, b] of [[CX0 - 10.4, CX0], [CX1 + .6, CX1 + 22.6], [CX0 - 33, CX0 - 11], [CX1 + 23.2, CX1 + 45.2]]) { rb(b - a, 3.1, 3.1, .25, MATR.strip, (a + b) / 2, -.55, 0, OUTSKIN); arcRoof(3.2, b - a, 3.12, MATR.roof, (a + b) / 2, 2.95, 0, OUTSKIN); }
for (const x of [CX1 + .3, CX0 - 10.7, CX1 + 22.9]) rb(.6, 2.6, 2.4, .1, MATR.under, x, -.3, 0, OUTSKIN);   // the gangway bellows
// the door (opens inward in the morning)
const DOORG = new T3.Group(); DOORG.position.set(DOORX[0], 0, -ZW - .02); COACHG.add(DOORG);
rb(.8, 2.04, .05, .02, MATR.out, .4, 0, -.03, DOORG); rb(.8, 2.04, .02, .02, MATR.lam, .4, 0, .01, DOORG); panel(.4, .35, .03, MATR.glassDark, .4, 1.55, .025, DOORG); panel(.4, .35, .03, MATR.glassDark, .4, 1.55, -.06, DOORG, { ry: Math.PI });
rodBetween([DOORX[0] - .08, .3, -1.38], [DOORX[0] - .08, 1.7, -1.38], .016, MAT.steel, COACHG); rodBetween([DOORX[1] + .08, .3, -1.38], [DOORX[1] + .08, 1.7, -1.38], .016, MAT.steel, COACHG);   // the grab rails

// ---- the bays: berths, partitions, chains, fans, the lights; sleepers under blankets ----
const SIDEB = [], FANS = [], TUBEM = [], NIGHTM = [];
function sleeperLump(x, y, z, along, seed, P) {   // someone asleep under a blanket: a lumpy shape, a pillow, a tuft of hair
  const R = rng(seed), m = MATR.blankets[Math.floor(R() * MATR.blankets.length)], len = 1.55;
  blob(.3, m, x, y + .13, z, P, { seed, amp: .28, sx: along === 'z' ? .72 : len / .6, sy: .42, sz: along === 'z' ? len / .6 : .72 });
  const hd = along === 'z' ? [x, y + .1, z + (R() < .5 ? -1 : 1) * .82] : [x + (R() < .5 ? -1 : 1) * .82, y + .1, z];
  rb(along === 'z' ? .4 : .28, .09, along === 'z' ? .28 : .4, .04, MATR.pillow, hd[0], y + .02, hd[2], P); blob(.11, MATR.hair, hd[0], hd[1] + .08, hd[2], P, { seed: seed + 1, amp: .15 });
}
BAYS.forEach((xc, k) => {
  const ours = xc === 0;
  rb(.06, CEIL, 1.88, .01, MATR.lam, xc - 1.2, 0, -.52, COACHG); if (k === BAYS.length - 1) rb(.06, CEIL, 1.88, .01, MATR.lam, xc + 1.2, 0, -.52, COACHG);
  for (const s of [-1, 1]) { const x = xc + s * .87;
    rb(.6, .11, 1.86, .035, MATR.rex, x, .41, -.52, COACHG); rb(.5, .37, 1.72, .02, MATR.under, x - s * .03, .03, -.55, COACHG); rb(.04, .35, 1.7, .01, MATR.frame, x - s * .29, .05, -.55, COACHG, { cast: false });
    rb(.6, .09, 1.86, .03, MATR.rex, x, 1.95, -.52, COACHG);                                                         // upper
    for (const dz of [.36]) { rodBetween([x - .27, 1.95, dz], [x - .27, CEIL, dz], .01, MAT.steel, COACHG); }
    if (ours) rb(.09, .6, 1.8, .03, MATR.rex, xc + s * 1.12, .56, -.55, COACHG);                                      // middle berth folded down: the backrest
    else { rb(.6, .09, 1.86, .03, MATR.rex, x, 1.2, -.52, COACHG); for (const dx of [-.27, .27]) rodBetween([x + dx, 1.29, .38], [x + dx, 1.95, .38], .007, MAT.steel, COACHG);
      rb(.08, .55, 1.8, .03, MATR.rex, xc + s * 1.13, .55, -.55, COACHG); sleeperLump(x, 1.29, -.52, 'z', 700 + k * 10 + s, COACHG); sleeperLump(x, .52, -.52, 'z', 740 + k * 10 + s, COACHG); }
    sleeperLump(x, 2.04, -.52, 'z', 780 + k * 10 + s, COACHG);
    for (let i = 0; i < 2; i++) { const R = rng(800 + k * 7 + s * 3 + i); rb(.36, .22 + R() * .12, .55, .04, MATR.bags[Math.floor(R() * 5)], x - s * .02, 0, -1.1 + i * .62, COACHG); }   // luggage under the berth
  }
  const SB = new T3.Group(); COACHG.add(SB); SIDEB.push(SB);
  rb(1.84, .11, .58, .035, MATR.rex, xc, .41, 1.16, SB); rb(1.7, .37, .5, .02, MATR.under, xc, .03, 1.18, SB); rb(1.84, .09, .58, .03, MATR.rex, xc, 1.88, 1.16, SB); rb(1.8, .5, .07, .03, MATR.rex, xc, .55, 1.4, SB);
  rb(.05, 2.3, .62, .01, MATR.lam, xc - 1.2, 0, 1.15, SB); if (k === BAYS.length - 1) rb(.05, 2.3, .62, .01, MATR.lam, xc + 1.2, 0, 1.15, SB);
  sleeperLump(xc, 1.97, 1.16, 'x', 820 + k, SB); if (!ours) sleeperLump(xc, .52, 1.16, 'x', 840 + k, SB);
  // the ceiling: a caged fan over the bay, a tube light over the aisle, the blue night lamp
  const F = new T3.Group(); F.position.set(xc, CEIL - .05, -.6); COACHG.add(F); lathe([[0, 0], [.07, 0], [.07, -.12], [.04, -.16], [0, -.16]], MATR.fan, 0, 0, 0, F, { seg: 12 });
  const cage = new T3.Mesh(new T3.TorusGeometry(.24, .008, 6, 32), MATR.fan); cage.rotation.x = Math.PI / 2; cage.position.y = -.18; F.add(cage);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; rodBetween([0, -.08, 0], [Math.cos(a) * .24, -.18, Math.sin(a) * .24], .004, MATR.fan, F, { cast: false }); }
  const B = new T3.Group(); B.position.y = -.17; F.add(B); for (let i = 0; i < 3; i++) { const pv = new T3.Group(); pv.rotation.y = i / 3 * TAU; B.add(pv); rb(.22, .008, .06, .004, MATR.fan, .13, 0, 0, pv, { cast: false, rx: .3 }); }
  FANS.push(B);
  rb(1.24, .05, .1, .02, MATR.lamDark, xc, CEIL - .05, .62, COACHG); const tb = cyl(.022, .022, 1.15, MATR.tube, xc - .575, CEIL - .09, .62, COACHG, { rz: -Math.PI / 2, cast: false, seg: 10 }); TUBEM.push(tb);
  const nl = lathe([[0, 0], [.05, 0], [.045, -.03], [0, -.045]], MATR.night, xc, CEIL - .01, -.05, COACHG, { seg: 14, cast: false }); NIGHTM.push(nl);
});
// a few things that make it ours: a steel water bottle and a tiffin on the window table, Meera's backpack, his jhola on the hook
cyl(.035, .035, .24, MATR.bottle, .12, .755, -1.3, COACHG, { seg: 14 }); lathe([[0, 0], [.07, 0], [.07, .14], [.05, .16], [0, .16]], MAT.steelPot, -.12, .755, -1.32, COACHG);
const BAGM = rb(.32, .4, .2, .07, M({ color: 0x8a3a5a, roughness: .7 }), .95, .52, -1.25, COACHG);
const JHOLA = new T3.Group(); COACHG.add(JHOLA); rb(.34, .36, .08, .05, M({ color: 0x6a5a3a, roughness: .95 }), -1.1, 1.15, -1.1, JHOLA, { ry: Math.PI / 2 }); rodBetween([-1.15, 1.55, -1.1], [-1.14, 1.5, -1.0], .008, MAT.steel, JHOLA);

// ---- outside at night: the line, the OHE masts and bushes sliding past; village lights far off; the moon ----
plane(900, 400, MATR.field, 0, -1.3, 0, NIGHTG, { rx: -Math.PI / 2, recv: true });
for (const z of [-3.2, 3.2]) plane(900, 2.4, MATR.gravel, 0, -1.28, z, NIGHTG, { rx: -Math.PI / 2 });
const TILE = 45;
for (let k = -8; k <= 8; k++) { const x0 = k * TILE;
  for (const zs of [-1, 1]) { const z = zs * 4.6, x = x0 + (zs > 0 ? 22 : 0); lathe([[0, 0], [.16, 0], [.12, 8.2], [0, 8.2]], MAT.iron, x, -1.3, z, NEARG, { seg: 8 }); rodBetween([x, 6.4, z], [x, 6.6, z * .1], .05, MAT.iron, NEARG); }
  const R = rng(900 + ((k % 3) + 3)); for (let i = 0; i < 7; i++) { const zs = R() < .5 ? -1 : 1; blob(.6 + R() * 1.2, MAT.leafDark, x0 + R() * TILE, -1.0, zs * (7 + R() * 18), NEARG, { seed: 910 + i, amp: .35, sy: .7 }); }
  for (const zs of [-1, 1]) { const x = x0 + 11; lathe([[0, 0], [.09, 0], [.07, 6], [0, 6]], MAT.bark, x, -1.3, zs * 9, NEARG, { seg: 6 }); } }
{ const R = rng(950); for (let i = 0; i < 70; i++) { const zs = R() < .7 ? -1 : 1, s = glowSprite([0xffb060, 0xffd090, 0xff9040, 0xe8f0ff][Math.floor(R() * 4)], 1.2 + R() * 2.2, FARG, -500 + R() * 1000, -.6 + R() * 2.2, zs * (60 + R() * 170), .9); }
  for (let i = 0; i < 40; i++) blob(4 + R() * 6, M({ color: 0x0a0d10, roughness: 1 }), -500 + R() * 1000, -1.3, -(90 + R() * 40), FARG, { seed: 960 + i, amp: .4, sy: .5 }); }
const MOON = glowSprite(0xdde6ff, 14, NIGHTG, -60, 40, -170, .9);
// a lamp by the line that sweeps past the window every few seconds (its light throws the bars across the coach)
const SWEEP = new T3.SpotLight(0xffb066, 0, 34, .62, .7, 1.2); SWEEP.castShadow = true; SWEEP.shadow.mapSize.set(1024, 1024); SWEEP.shadow.bias = -.0008; SC.add(SWEEP); SC.add(SWEEP.target); LIGHTS.push(SWEEP);
const sweepX = t => 40 - (((t * TRAIN_V + 30) % 150) + 150) % 150;

// ---- the station in the morning ----
wrb(120, 1.2, 8.5, .02, MATR.plat, 0, PLY - 1.2, -5.92, PLATG, 2, 2); rb(120, .06, .32, .01, MAT.slab, 0, PLY - .05, -1.82, PLATG);
plane(120, .1, MATR.yellow, 0, PLY + .003, -2.25, PLATG, { rx: -Math.PI / 2 });
const PILLX = [-36, -27, -18, -9, 0, 9, 18, 27, 36];
PILLX.forEach(x => { cyl(.15, .13, 4.25, MATR.pillar, x, PLY, -6.4, PLATG, { seg: 14 }); cyl(.19, .19, .55, MATR.pillarB, x, PLY, -6.4, PLATG, { seg: 14 }); rodBetween([x, PLY + 3.9, -6.4], [x, PLY + 4.2, -4.4], .05, MATR.pillar, PLATG); rodBetween([x, PLY + 3.9, -6.4], [x, PLY + 4.2, -8.6], .05, MATR.pillar, PLATG); });
{ const roofP = rb(120, .06, 6.0, .02, MAT.tin, 0, PLY + 4.22, -6.7, PLATG, { cast: false, rx: .04 }); rb(120, .32, .05, .02, MAT.coping, 0, PLY + 4.0, -3.72, PLATG, { cast: false }); }
for (const x of [-31, -13.5, 4.5, 22.5]) { rb(1.7, .05, .46, .02, MAT.steel, x, PLY + .42, -7.7, PLATG); rb(1.7, .4, .05, .02, MAT.steel, x, PLY + .47, -7.95, PLATG); for (const dx of [-.75, .75]) rb(.05, .42, .4, .01, MAT.iron, x + dx, PLY, -7.7, PLATG); }
{ const cx = -6, cz = -8.7; rb(2.2, 1.0, .9, .03, MAT.woodDark, cx, PLY, cz, PLATG); rb(2.3, .05, 1.0, .02, MAT.steel, cx, PLY + 1.0, cz, PLATG); lathe([[0, 0], [.16, 0], [.18, .2], [.16, .32], [.08, .38], [.03, .45], [0, .45]], MAT.steelPot, cx - .5, PLY + 1.05, cz, PLATG);
  for (let i = 0; i < 6; i++) cyl(.025, .03, .07, MATR.bottle, cx + .1 + i * .08, PLY + 1.05, cz + .2, PLATG, { seg: 8 }); panel(1.2, .45, .04, MATR.chai, cx, PLY + 2.2, cz + .46, PLATG); rodBetween([cx - .9, PLY + 1, cz + .4], [cx - .9, PLY + 2.4, cz + .4], .025, MAT.wood, PLATG); rodBetween([cx + .9, PLY + 1, cz + .4], [cx + .9, PLY + 2.4, cz + .4], .025, MAT.wood, PLATG); }
{ const bx = 3.2, bz = -9.0; panel(2.6, .72, .05, MATR.board, bx, PLY + 2.55, bz, PLATG); for (const dx of [-1.15, 1.15]) rodBetween([bx + dx, PLY, bz - .03], [bx + dx, PLY + 2.9, bz - .03], .04, MAT.iron, PLATG); }
wrb(120, 5, .3, .02, MAT.walls[4], 0, PLY, -10.3, PLATG, 2, 2.9);
for (const x of [-24, -15, -1, 12, 29]) { rb(1.5, 2.6, .1, .03, M({ color: 0x5a3a24, roughness: .6 }), x, PLY, -10.12, PLATG); panel(1.3, .3, .02, MAT.coping, x, PLY + 2.85, -10.1, PLATG); }
// across the tracks (seen through the side windows): rails, ballast, a wall, trees, houses
plane(200, 14, MATR.gravel, 0, -1.28, 6.5, PLATG, { rx: -Math.PI / 2 }); for (const z of [-.75, .75, 5.2, 6.7]) rb(200, .14, .08, .01, MATR.rail, 0, -1.32, z, PLATG);
for (let i = 0; i < 40; i++) rb(.24, .1, 2.4, .01, MATR.sleeper, -60 + i * 3, -1.38, 5.95, PLATG);
wrb(200, 2.2, .3, .02, MAT.walls[1], 0, -1.3, 13.5, PLATG, 2, 2.9); { const R = rng(990); for (let i = 0; i < 14; i++) blob(1.4 + R() * 1.6, MAT.leaf, -60 + i * 9 + R() * 4, 1.8 + R(), 15, PLATG, { seed: 991 + i, amp: .3 }); }
[[-30, 22, 9, 7, 3], [-12, 24, 8, 8, 4], [6, 21, 10, 7, 3], [24, 23, 8, 8, 2]].forEach((b, i) => building(b[0], b[1], b[2], b[3], b[4], '-z', { parent: PLATG, seed: 330 + i, litP: 0 }));
for (const x of [-20, 0, 20]) for (const z of [-5.5]) { const tb = cyl(.025, .025, 1.2, MATR.tube, x - .6, PLY + 3.85, z, PLATG, { rz: -Math.PI / 2, cast: false, seg: 8 }); }

// ---- lights ----
const TUBEL = BAYS.map(x => pointL(0xf2f6ff, 0, 6.5, 1.5, x, CEIL - .25, .55, COACHG));
const NIGHTL = BAYS.map(x => pointL(0x4a68ff, 0, 4.6, 1.6, x, CEIL - .2, -.1, COACHG));
const VESTL = pointL(0xffd0a0, 0, 5, 1.6, 4.9, 2.2, .1, COACHG);
const PLATL = pointL(0xfff0d8, 0, 30, 1.2, 0, PLY + 3.6, -5.5, PLATG);

// ---- the layer helpers (foreground re-renders over the 2D people) ----
LIGHTS.forEach(l => l.layers.enableAll());
function drawLayer3D(ctx, layer, o = {}) {
  if (Array.isArray(layer)) { CAM3.layers.disableAll(); layer.forEach(l => CAM3.layers.enable(l)); } else CAM3.layers.set(layer); R3.setClearColor(0x000000, 0); const sv = SKY.visible; SKY.visible = false;
  R3.render(SC, CAM3); SKY.visible = sv; CAM3.layers.set(0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (o.blur) ctx.filter = `blur(${o.blur}px)`; ctx.drawImage(R3.domElement, 0, 0, W, H); ctx.restore();
}
const drawFG3D = (ctx, o) => drawLayer3D(ctx, FG, o);
function fgEnable(obj, layer = FG) { obj.traverse(c => c.layers.enable(layer)); }
function placeRain() {}
const FGALL = () => [MAINWALLG, DOORG].concat(SIDEB);
function fgSet(list) { FGALL().forEach(o => o && o.traverse(c => c.layers.disable(FG))); (list || []).forEach(o => o && fgEnable(o)); }

// ---------------- moods & per-shot state ----------------
const MOODS = {
  dusk:   { top: 0x1a2450, mid: 0x6a5a8a, low: 0xf09a5a, fog: 0x7a6070, hemi: [0xa8a0c8, 0x4a3a30, .5], sun: [0xff9a50, 1.5], dir: V3(-.55, .2, -.8), exp: 1.05, fogNear: 50, fogFar: 260 },
  night:  { top: 0x03050d, mid: 0x0a1028, low: 0x141a30, fog: 0x0a0e1c, hemi: [0x2a3a6a, 0x0c0c10, .14], sun: [0x8aa0e8, .55], dir: V3(-.25, .55, -.8), exp: 1.2, fogNear: 40, fogFar: 230 },
  morning: { top: 0x5a8ad0, mid: 0xb4cce4, low: 0xf2e2c8, fog: 0xd8dce0, hemi: [0xeef0ff, 0x8a7a60, 1.15], sun: [0xffe0b0, 3.0], dir: V3(-.55, .4, -.75), exp: 1.15, fogNear: 50, fogFar: 260 },
  flash:  { top: 0x020308, mid: 0x060a18, low: 0x0c1020, fog: 0x060810, hemi: [0x1a2a5a, 0x080808, .1], sun: [0x6a80d0, .35], dir: V3(-.25, .55, -.8), exp: 1.6, fogNear: 40, fogFar: 200 },
};
let MOOD = null, _texDone = false, CAMUP = null;
function setMood(name, t, o = {}) {
  const m = MOODS[name]; CAMUP = null; MOOD = name;
  if (!_texDone) { TX_TEXT.forEach(reTex); _texDone = true; }
  const u = SKY.material.uniforms; u.top.value.set(m.top); u.mid.value.set(m.mid); u.low.value.set(m.low); SKY.children.forEach(c => c.visible = name === 'night' || name === 'flash');
  SC.fog.color.set(m.fog); SC.fog.near = o.fogNear ?? m.fogNear; SC.fog.far = o.fogFar ?? m.fogFar;
  HEMI.color.set(m.hemi[0]); HEMI.groundColor.set(m.hemi[1]); HEMI.intensity = o.hemi ?? m.hemi[2];
  SUN.color.set(m.sun[0]); SUN.intensity = o.sun ?? m.sun[1]; SUN.position.copy(o.dir || m.dir).normalize().multiplyScalar(60); SUN.target.position.set(0, 0, 0);
  R3.toneMappingExposure = o.exp ?? m.exp;
  const atStation = name === 'morning'; PLATG.visible = atStation; NIGHTG.visible = !atStation; MOON.visible = name !== 'dusk';
  const run = o.run ?? (atStation ? 0 : 1), dx = (t * TRAIN_V * run);
  NEARG.position.x = -((dx % TILE) + TILE) % TILE; FARG.position.x = -dx * .1; TX.field.offset.x = (dx / 900 * 40) % 1;
  const tube = o.tube ?? 0; TUBEL.forEach(l => l.intensity = 3.2 * tube); TUBEM.forEach(m2 => m2.material.color.setHex(tube > .2 ? 0xf4f8ff : 0x8a8e96));
  const nl = o.nightL ?? 0; NIGHTL.forEach(l => l.intensity = 2.4 * nl); MATR.night.color.setHex(nl > .2 ? 0x4a6cff : 0x2a3040);
  VESTL.intensity = o.vest ?? (name === 'night' || name === 'flash' ? 1.2 : 0); PLATL.intensity = atStation ? 2 : 0;
  FANS.forEach((f, i) => f.rotation.y = t * (o.fan ?? 1) * 14 + i);
  const sw = o.sweep ?? 0, sx = sweepX(t + (o.sweepPh || 0)); SWEEP.intensity = 260 * sw; SWEEP.position.set(sx, 3.4, -6.5); SWEEP.target.position.set(sx + 1.2, .7, .6);
  SIDEWALLG.visible = !o.cutSide; SIDEB.forEach((g, i) => g.visible = !(o.cutSide && (o.cutBays || [2]).includes(i)));
  DOORG.rotation.y = -(o.door ?? 0) * 1.45; JHOLA.visible = o.jhola !== false; BAGM.visible = o.bag !== false;
  const tx = o.trainX ?? 0; COACHG.position.x = tx;
  CAM3.near = o.near ?? .05; CAM3.updateProjectionMatrix();
}


// ---- props held in a hand (drawn in the figure's own units; p = the hand, b = the forearm's angle) ----
function umbrellaProp(ctx, k, p, b, side, o) {   // a big black umbrella held up over the head, rain running off its rim
  if (k !== 'R') return; const tx = .02, ty = -1.13, t = o.t || 0;
  ctx.beginPath(); ctx.moveTo(p[0], p[1] + .02); ctx.lineTo(tx, ty); ctx.lineWidth = .012; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p[0], p[1] + .02); ctx.quadraticCurveTo(p[0], p[1] + .08, p[0] - .04, p[1] + .07); ctx.stroke();
  const R0 = .44, H0 = .2; ctx.beginPath(); ctx.moveTo(tx - R0, ty + .02);
  for (let i = 0; i < 8; i++) { const x0 = tx - R0 + i * R0 / 4, x1 = x0 + R0 / 4; ctx.quadraticCurveTo((x0 + x1) / 2, ty - .015, x1, ty + .02); }
  ctx.quadraticCurveTo(tx + R0 * .9, ty - H0 * .9, tx, ty - H0); ctx.quadraticCurveTo(tx - R0 * .9, ty - H0 * .9, tx - R0, ty + .02); ctx.closePath(); fillStroke(ctx, '#1e1e24', .013);
  ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(200,210,240,.16)'; ctx.beginPath(); ctx.ellipse(tx - .15, ty - .14, .18, .05, -.3, 0, TAU); ctx.fill(); ctx.restore();
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(tx, ty - H0); ctx.quadraticCurveTo(tx - R0 * .3 + i * R0 * .2, ty - H0 * .7, tx - R0 + i * R0 * 2 / 3, ty + .015); ctx.lineWidth = .006; ctx.strokeStyle = 'rgba(120,130,160,.5)'; ctx.stroke(); }
  ctx.beginPath(); ctx.arc(tx, ty - H0 - .02, .015, 0, TAU); ctx.fillStyle = INK; ctx.fill();
  if (o.drips) for (let i = 0; i < 9; i++) { const x = tx - R0 + i * R0 / 4, ph = (t * 2.6 + i * .37) % 1; ctx.beginPath(); ctx.ellipse(x, ty + .03 + ph * .5, .006, .016, 0, 0, TAU); ctx.fillStyle = `rgba(190,210,250,${.8 * (1 - ph)})`; ctx.fill(); }
}
function chaiProp(ctx, k, p, b, side, o) {   // a cutting-chai glass, steam curling off it
  if (k !== (o.chaiHand || 'R')) return; const x = p[0] + side * .005, y = p[1] - .015, t = o.t || 0;
  ctx.beginPath(); ctx.moveTo(x - .028, y - .05); ctx.lineTo(x + .028, y - .05); ctx.lineTo(x + .021, y + .03); ctx.lineTo(x - .021, y + .03); ctx.closePath(); ctx.fillStyle = 'rgba(230,240,245,.55)'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - .026, y - .03); ctx.lineTo(x + .026, y - .03); ctx.lineTo(x + .021, y + .03); ctx.lineTo(x - .021, y + .03); ctx.closePath(); ctx.fillStyle = '#b8743a'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - .028, y - .05); ctx.lineTo(x + .028, y - .05); ctx.lineTo(x + .021, y + .03); ctx.lineTo(x - .021, y + .03); ctx.closePath(); ctx.lineWidth = .007; ctx.strokeStyle = INK; ctx.stroke();
  for (let i = 0; i < 2; i++) { const ph = (t * .6 + i * .5) % 1; ctx.beginPath(); ctx.moveTo(x - .01 + i * .02, y - .06 - ph * .05); ctx.bezierCurveTo(x + .03, y - .1 - ph * .1, x - .03, y - .14 - ph * .12, x + .01, y - .2 - ph * .14); ctx.lineWidth = .008; ctx.strokeStyle = `rgba(255,255,255,${.4 * Math.sin(ph * Math.PI)})`; ctx.stroke(); }
}
function mangoProp(ctx, k, p, b, side, o) { if (k !== (o.mangoHand || 'R')) return; ctx.save(); ctx.translate(p[0], p[1] - .035); ctx.rotate(.4 * side); ctx.beginPath(); ctx.ellipse(0, 0, .042, .058, 0, 0, TAU); const g = ctx.createRadialGradient(-.015, -.02, .005, 0, 0, .06); g.addColorStop(0, o.mangoCol2 || '#c8d84a'); g.addColorStop(1, o.mangoCol || '#5a8a2a'); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = .009; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -.058); ctx.lineTo(.008, -.075); ctx.lineWidth = .008; ctx.stroke(); ctx.restore(); }
function basketProp(ctx, k, p, b, side, o) {   // a cane tokri full of ripe mangoes, held at the waist
  if (k !== 'R') return; const cx = o.basketX ?? 0, cy = -.35;
  const body = () => { ctx.beginPath(); ctx.moveTo(cx - .2, cy); ctx.lineTo(cx + .2, cy); ctx.quadraticCurveTo(cx + .17, cy + .14, cx + .12, cy + .16); ctx.lineTo(cx - .12, cy + .16); ctx.quadraticCurveTo(cx - .17, cy + .14, cx - .2, cy); ctx.closePath(); };
  for (let i = 0; i < 9; i++) { const x = cx - .17 + (i % 5) * .085 + (i > 4 ? .04 : 0), y = cy - .015 - (i > 4 ? .05 : 0); ctx.beginPath(); ctx.ellipse(x, y, .045, .036, (i - 4) * .15, 0, TAU); const g = ctx.createRadialGradient(x - .012, y - .012, .004, x, y, .05); g.addColorStop(0, '#ffe070'); g.addColorStop(.7, '#f2a020'); g.addColorStop(1, '#d8601a'); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = .008; ctx.strokeStyle = INK; ctx.stroke(); }
  body(); ctx.fillStyle = '#b8864a'; ctx.fill(); ctx.save(); body(); ctx.clip(); ctx.strokeStyle = 'rgba(90,60,30,.6)'; ctx.lineWidth = .006; for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(cx + i * .035, cy); ctx.lineTo(cx + i * .025, cy + .17); ctx.stroke(); } for (let j = 1; j < 4; j++) { ctx.beginPath(); ctx.moveTo(cx - .2, cy + j * .04); ctx.lineTo(cx + .2, cy + j * .04); ctx.stroke(); } ctx.restore();
  body(); ctx.lineWidth = .011; ctx.strokeStyle = INK; ctx.stroke(); rrect(ctx, cx - .21, cy - .012, .42, .024, .01); fillStroke(ctx, '#9a6a34', .009);
}
function broomProp(ctx, k, p, b, side, o) {   // a jhadu, swept side to side
  if (k !== 'R') return; const a = o.broomA || 0, tipx = p[0] + .1 + Math.sin(a) * .12, tipy = -.01;
  ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(tipx, tipy - .12); ctx.lineWidth = .03; ctx.strokeStyle = '#c8a050'; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineWidth = .008; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(tipx - .02, tipy - .13); for (let i = 0; i <= 8; i++) ctx.lineTo(tipx - .09 + i * .025 + Math.sin(a + i) * .01, tipy); ctx.lineTo(tipx + .02, tipy - .13); ctx.closePath(); ctx.fillStyle = '#d8b870'; ctx.fill(); ctx.lineWidth = .007; ctx.strokeStyle = INK; ctx.stroke();
}
function bucketProp(ctx, k, p, b, side, o) { if (k !== 'R') return; const cx = o.bucketX ?? 0, cy = o.bucketY ?? -.62;
  ctx.beginPath(); ctx.moveTo(cx - .13, cy); ctx.lineTo(cx + .13, cy); ctx.lineTo(cx + .1, cy + .17); ctx.lineTo(cx - .1, cy + .17); ctx.closePath(); fillStroke(ctx, '#2a6ab8', .011); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(cx - .1, cy + .02, .03, .13);
  ctx.beginPath(); ctx.ellipse(cx, cy, .13, .025, 0, 0, TAU); fillStroke(ctx, '#1a4a8a', .009);
  if (o.splash) for (let i = 0; i < 5; i++) { const ph = ((o.t || 0) * 3 + i * .2) % 1; ctx.beginPath(); ctx.ellipse(cx - .1 + i * .05, cy - .02 - Math.sin(ph * Math.PI) * .06, .008, .014, 0, 0, TAU); ctx.fillStyle = `rgba(200,220,255,${.8 * (1 - ph)})`; ctx.fill(); } }
const props = (...fs) => (ctx, k, p, b, side, o) => fs.forEach(f => f(ctx, k, p, b, side, o));
const PR = (fn, oo) => (ctx, k, p, b, side) => fn(ctx, k, p, b, side, oo);   // bind a prop to its options (drawStick passes five arguments)
// a safa (a tied turban) on the head: a dome of folded cloth, a gold band, a kalgi (brooch + feather) for the groom; the tail hangs behind (behindHead)
function safa(c1, c2, kalgi) { return (ctx, hx, hy, hr, lw) => {
  const sh = () => { ctx.beginPath(); ctx.moveTo(hx - hr * 1.06, hy - hr * .22); ctx.bezierCurveTo(hx - hr * 1.22, hy - hr * .8, hx - hr * 1.0, hy - hr * 1.5, hx, hy - hr * 1.56);
    ctx.bezierCurveTo(hx + hr * 1.0, hy - hr * 1.5, hx + hr * 1.22, hy - hr * .8, hx + hr * 1.06, hy - hr * .22); ctx.quadraticCurveTo(hx + hr * .6, hy - hr * .56, hx, hy - hr * .5); ctx.quadraticCurveTo(hx - hr * .6, hy - hr * .56, hx - hr * 1.06, hy - hr * .22); ctx.closePath(); };
  sh(); ctx.fillStyle = c1; ctx.fill(); ctx.save(); sh(); ctx.clip();
  for (let i = -4; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(hx - hr * 1.3, hy - hr * (.2 + i * .2)); ctx.quadraticCurveTo(hx, hy - hr * (.62 + i * .2), hx + hr * 1.3, hy - hr * (.5 + i * .27)); ctx.lineWidth = hr * .1; ctx.strokeStyle = i % 2 ? c2 : 'rgba(0,0,0,.16)'; ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(hx - hr * .9, hy - hr * 1.6, hr * .5, hr * 1.4); ctx.fillStyle = 'rgba(40,0,10,.16)'; ctx.fillRect(hx + hr * .45, hy - hr * 1.6, hr * .7, hr * 1.4); ctx.restore();
  ctx.beginPath(); ctx.moveTo(hx - hr * 1.06, hy - hr * .22); ctx.quadraticCurveTo(hx - hr * .6, hy - hr * .56, hx, hy - hr * .5); ctx.quadraticCurveTo(hx + hr * .6, hy - hr * .56, hx + hr * 1.06, hy - hr * .22); ctx.lineWidth = hr * .11; ctx.strokeStyle = '#e8b030'; ctx.stroke();
  sh(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke();
  if (kalgi) { const bx = hx + hr * .18, by = hy - hr * .95;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.bezierCurveTo(bx + hr * .05, by - hr * .6, bx + hr * .45, by - hr * .9, bx + hr * .62, by - hr * 1.05); ctx.bezierCurveTo(bx + hr * .4, by - hr * .7, bx + hr * .2, by - hr * .4, bx + hr * .08, by); ctx.closePath(); fillStroke(ctx, '#fbf8f0', lw * .7);
    circle(ctx, bx, by, hr * .2); fillStroke(ctx, '#e8b030', lw * .7); circle(ctx, bx, by, hr * .09); ctx.fillStyle = '#c8102a'; ctx.fill();
    for (let k = 0; k < 5; k++) { circle(ctx, bx - hr * .1 + k * hr * .05, by + hr * .2 + Math.sin(k) * hr * .04, hr * .045); ctx.fillStyle = '#f8f0e0'; ctx.fill(); } }
}; }
const safaTail = (c1) => (ctx, hx, hy, hr, lw) => { ctx.beginPath(); ctx.moveTo(hx + hr * .55, hy - hr * .7); ctx.quadraticCurveTo(hx + hr * 1.45, hy - hr * .1, hx + hr * 1.3, hy + hr * 1.9); ctx.lineTo(hx + hr * .95, hy + hr * 1.85); ctx.quadraticCurveTo(hx + hr * 1.05, hy + hr * .2, hx + hr * .3, hy - hr * .4); ctx.closePath(); fillStroke(ctx, c1, lw * .8); };
// the sehra: strands of jasmine and gold beads hanging from the safa's brim over the face; o.sehra 1 = down, 0 = gone (rolled up as it lifts)
function sehraOver(ctx, hx, hy, hr, s) { if (!(s > 0)) return; const n = 13, len = hr * 1.75 * s;
  for (let i = 0; i < n; i++) { const u = i / (n - 1), x = hx + (u - .5) * hr * 2.0, y0 = hy - hr * (.44 + .14 * Math.abs(u - .5) * 2), L = len * (1 - .12 * Math.abs(u - .5) * 2);
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + L); ctx.lineWidth = hr * .022; ctx.strokeStyle = 'rgba(200,150,40,.9)'; ctx.stroke();
    for (let y = y0 + hr * .06; y < y0 + L; y += hr * .085) { circle(ctx, x, y, hr * (Math.round((y - y0) / hr * 12) % 3 ? .036 : .05)); ctx.fillStyle = Math.round((y - y0) / hr * 12) % 3 ? '#fbf6e8' : '#e8b030'; ctx.fill(); }
    if (L > hr * .3) { circle(ctx, x, y0 + L + hr * .02, hr * .05); ctx.fillStyle = '#d8203a'; ctx.fill(); } }
  ctx.beginPath(); ctx.moveTo(hx - hr * 1.02, hy - hr * .3); ctx.quadraticCurveTo(hx, hy - hr * .62, hx + hr * 1.02, hy - hr * .3); ctx.lineWidth = hr * .1; ctx.strokeStyle = '#e8b030'; ctx.stroke(); }
// a long coat to the knee (sherwani / bandhgala / kurta): body, buttons, a hem, light and shade
function longCoat(body, trim, o2 = {}) { return (ctx, legP, lw, o) => {
  const top = -.62, hem = o2.hem ?? -.16, tw = (o.tw || .27) / 2, sw = Math.sin((o.t || 0) * 5) * .01 * (o.sway || 0), fl = o2.flare ?? .05;
  const c = () => { ctx.beginPath(); ctx.moveTo(-tw, top + .02); ctx.quadraticCurveTo(-tw - .01, -.4, -tw - fl - sw, hem); ctx.lineTo(tw + fl - sw, hem); ctx.quadraticCurveTo(tw + .01, -.4, tw, top + .02); ctx.quadraticCurveTo(0, top - .03, -tw, top + .02); ctx.closePath(); };
  c(); ctx.fillStyle = body; ctx.fill(); ctx.save(); c(); ctx.clip();
  if (o2.brocade) for (let r = 0; r < 10; r++) for (let k = -4; k <= 4; k++) { circle(ctx, k * .045 + (r % 2) * .022, top + .04 + r * .05, .008); ctx.fillStyle = o2.brocade; ctx.fill(); }
  ctx.fillStyle = trim; ctx.fillRect(-.3, hem - .03, .6, .03); ctx.fillRect(-.012, top, .024, hem - top);
  ctx.fillStyle = 'rgba(255,255,240,.13)'; ctx.fillRect(-tw - .1, top, tw * .7, .7); ctx.fillStyle = 'rgba(30,0,10,.16)'; ctx.fillRect(tw * .35, top, .3, .7); ctx.restore();
  c(); fillStroke(ctx, null, lw);
  for (let i = 0; i < (o2.buttons ?? 5); i++) { circle(ctx, 0, top + .06 + i * .07, .011); fillStroke(ctx, o2.btn || '#e8b030', lw * .4); }
  ctx.beginPath(); ctx.moveTo(-.05, top + .005); ctx.lineTo(-.05, top + .045); ctx.quadraticCurveTo(0, top + .06, .05, top + .045); ctx.lineTo(.05, top + .005); ctx.lineWidth = lw * .7; ctx.strokeStyle = INK; ctx.stroke();   // the band collar
}; }
const stole = (col, gold) => (ctx, legP, lw, o) => { const tw = (o.tw || .27) / 2, sw = Math.sin((o.t || 0) * 4) * .012 * (o.sway || 0);   // a dupatta over the left shoulder to the knee
  const d = () => { ctx.beginPath(); ctx.moveTo(-tw - .015, -.64); ctx.quadraticCurveTo(-tw + .07, -.6, -tw + .085, -.3 + sw); ctx.lineTo(-tw + .07, -.1 + sw); ctx.lineTo(-tw + .0, -.11 + sw); ctx.quadraticCurveTo(-tw - .01, -.5, -tw - .06, -.6); ctx.closePath(); };
  d(); ctx.fillStyle = col; ctx.fill(); ctx.save(); d(); ctx.clip(); ctx.fillStyle = gold; ctx.fillRect(-tw - .1, -.15 + sw, .25, .03); for (let i = 0; i < 9; i++) { circle(ctx, -tw + .04, -.58 + i * .05, .006); ctx.fill(); } ctx.restore(); d(); fillStroke(ctx, null, lw * .8); };
const both = (...fs) => (ctx, legP, lw, o) => fs.forEach(f => f(ctx, legP, lw, o));
const goldChain = (ctx, legP, lw) => { ctx.beginPath(); ctx.moveTo(-.07, -.61); ctx.quadraticCurveTo(0, -.42, .07, -.61); ctx.lineWidth = .012; ctx.strokeStyle = '#e8b030'; ctx.stroke(); circle(ctx, 0, -.47, .018); ctx.fillStyle = '#e8b030'; ctx.fill(); };
function stache(ctx, hx, hy, col, k = 1, curl = 0) { ctx.beginPath(); ctx.moveTo(hx, hy + .06); ctx.bezierCurveTo(hx - .05 * k, hy + .032, hx - .1 * k, hy + .045, hx - .12 * k, hy + .09 - curl); ctx.bezierCurveTo(hx - .08 * k, hy + .088, hx - .04 * k, hy + .09, hx, hy + .078);
  ctx.bezierCurveTo(hx + .04 * k, hy + .09, hx + .08 * k, hy + .088, hx + .12 * k, hy + .09 - curl); ctx.bezierCurveTo(hx + .1 * k, hy + .045, hx + .05 * k, hy + .032, hx, hy + .06); fillStroke(ctx, col, .01); }
const specs = (ctx, hx, hy, r = .05) => { for (const s of [-1, 1]) { ctx.beginPath(); ctx.roundRect(hx + s * .07 - r, hy - .045, r * 2, .075, .02); ctx.lineWidth = .011; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = 'rgba(200,220,255,.12)'; ctx.fill(); } line(ctx, hx - .02, hy - .015, hx + .02, hy - .015, .009); };
function phoneAtEar(ctx, hx, hy, hr, lw, o) { const x = hx + hr * .9, y = hy + hr * .05; ctx.save(); ctx.translate(x, y); ctx.rotate(.18);
  ctx.beginPath(); ctx.roundRect(-hr * .16, -hr * .62, hr * .3, hr * .78, hr * .07); ctx.fillStyle = '#16161a'; ctx.fill(); ctx.lineWidth = lw * .8; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = 'rgba(150,200,255,.9)'; ctx.fillRect(-hr * .1, -hr * .54, hr * .18, hr * .6);
  ctx.beginPath(); ctx.ellipse(hr * .04, hr * .12, hr * .24, hr * .2, 0, 0, TAU); ctx.fillStyle = '#f1c9a5'; ctx.fill(); ctx.stroke();   // the fist round it
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-hr * .18, hr * (.02 + i * .1)); ctx.lineTo(-hr * .06, hr * (.04 + i * .1)); ctx.lineWidth = lw * .5; ctx.stroke(); }
  ctx.restore(); }
function phoneProp(ctx, k, p, b, side, o) { if (k !== (o.hand || 'R')) return; ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(o.rot ?? -.3 * side);   // a phone in the hand (at the ear when the arm's IK puts it there)
  ctx.beginPath(); ctx.roundRect(-.022, -.06, .044, .1, .01); ctx.fillStyle = '#18181c'; ctx.fill(); ctx.lineWidth = .008; ctx.strokeStyle = INK; ctx.stroke(); if (o.lit) { ctx.fillStyle = 'rgba(160,200,255,.85)'; ctx.fillRect(-.015, -.05, .03, .075); } ctx.restore(); }

// ======================= "दादी का स्मार्टफ़ोन": THE CAST =======================
// Dadi: seventy-five, white hair combed flat into a small bun, big round specs, a lavender cotton saree, a maroon shawl (it's December)
function dadiHair(col) { return (ctx, hx, hy, hr, lw) => {
  ctx.beginPath(); ctx.arc(hx, hy, hr + .01, Math.PI * 1.04, Math.PI * 1.96);
  ctx.quadraticCurveTo(hx + hr * .95, hy - hr * .25, hx + hr * .9, hy + hr * .05); ctx.quadraticCurveTo(hx + hr * .6, hy - hr * .5, hx, hy - hr * .66);
  ctx.quadraticCurveTo(hx - hr * .6, hy - hr * .5, hx - hr * .9, hy + hr * .05); ctx.quadraticCurveTo(hx - hr * .95, hy - hr * .25, hx - hr * .99, hy - hr * .15); ctx.closePath(); fillStroke(ctx, col, lw);
  ctx.strokeStyle = 'rgba(110,110,125,.35)'; ctx.lineWidth = .006; for (let i = -2; i <= 2; i++) { if (!i) continue; ctx.beginPath(); ctx.moveTo(hx, hy - hr * .98); ctx.quadraticCurveTo(hx + i * hr * .35, hy - hr * .82, hx + i * hr * .44, hy - hr * .52 + Math.abs(i) * hr * .1); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(hx, hy - hr * 1.0); ctx.lineTo(hx, hy - hr * .66); ctx.strokeStyle = 'rgba(90,90,105,.5)'; ctx.stroke(); }; }
const dadiBun = col => (ctx, hx, hy, hr, lw) => { circle(ctx, hx + hr * .64, hy - hr * .46, hr * .34); fillStroke(ctx, col, lw); ctx.beginPath(); ctx.arc(hx + hr * .64, hy - hr * .46, hr * .2, .5, 3.6); ctx.lineWidth = .006; ctx.strokeStyle = 'rgba(110,110,125,.45)'; ctx.stroke(); };
function oldFace(ctx, hx, hy, hr, o) {   // a few soft lines: laugh lines, a crease on the brow, under the eyes
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(120,70,50,.32)'; ctx.lineWidth = .007;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + s * .105, hy + .045, .045, s > 0 ? 1.7 : .35, s > 0 ? 2.75 : 1.45); ctx.stroke(); ctx.beginPath(); ctx.arc(hx + s * .072, hy + .03, .03, .55, 2.55); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(hx - .05, hy - hr * .5); ctx.quadraticCurveTo(hx, hy - hr * .53, hx + .05, hy - hr * .5); ctx.stroke(); ctx.restore(); }
function roundSpecs(ctx, hx, hy, col = '#6a4a2a') { for (const s of [-1, 1]) { circle(ctx, hx + s * .074, hy - .008, .058); ctx.fillStyle = 'rgba(210,225,255,.14)'; ctx.fill(); ctx.lineWidth = .012; ctx.strokeStyle = col; ctx.stroke();
    ctx.beginPath(); ctx.arc(hx + s * .074 - .018, hy - .028, .02, 3.6, 4.6); ctx.lineWidth = .006; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.stroke(); }
  line(ctx, hx - .016, hy - .018, hx + .016, hy - .018, .01, col); }
const DADI = { cols: ['#cdbfe0', '#cdbfe0'], hat: 'none', belt: false, tw: .28, earrings: '#e2b23a', bangles: '#d4a020', seed: 31, sleeve: .45,
  hair: dadiHair('#eeedea'), behindHead: dadiBun('#e2e1de'),
  headExtra: (ctx, hx, hy, hr, lw, o) => { oldFace(ctx, hx, hy, hr, o); circle(ctx, hx, hy - hr * .42, .013); ctx.fillStyle = '#8a1a2a'; ctx.fill(); if (!(o && o.specs === false)) roundSpecs(ctx, hx, hy); },
  outfit: both(makeSaree('#e4dcef', '#7a3a6a', '#cdbfe0', '#a898c4'), stole('#7a2a3a', '#e8b030')) };
// Dadi in 2010: hair still mostly black, a green saree, the same specs
const DADI_Y = Object.assign({}, AUNTY, { seed: 32, outfit: makeSaree('#2f7a5a', '#e2b23a', '#c89a3a', '#1f5a40'), cols: ['#c89a3a', '#c89a3a'],
  headExtra: (ctx, hx, hy, hr, lw, o) => { circle(ctx, hx, hy - hr * .42, .018); ctx.fillStyle = '#c0182a'; ctx.fill(); roundSpecs(ctx, hx, hy); } });
// Aarav: seventeen, messy hair, a teal hoodie with earphones round his neck, jeans, white sneakers; at school, the uniform
function hoodie(body, trim, print) { return (ctx, legP, lw, o) => { const top = -.62, hem = -.3, tw = (o.tw || .27) / 2;
  const h = () => { ctx.beginPath(); ctx.moveTo(-tw, top + .02); ctx.quadraticCurveTo(-tw - .014, -.45, -tw - .012, hem); ctx.quadraticCurveTo(0, hem + .014, tw + .012, hem); ctx.quadraticCurveTo(tw + .014, -.45, tw, top + .02); ctx.quadraticCurveTo(0, top - .03, -tw, top + .02); ctx.closePath(); };
  const pk = () => { ctx.beginPath(); ctx.moveTo(-tw * .72, -.35); ctx.lineTo(tw * .72, -.35); ctx.lineTo(tw * .56, -.46); ctx.lineTo(-tw * .56, -.46); ctx.closePath(); };
  h(); ctx.fillStyle = body; ctx.fill(); ctx.save(); h(); ctx.clip(); ctx.fillStyle = trim; ctx.fillRect(-.3, hem - .035, .6, .035);
  pk(); ctx.fillStyle = 'rgba(0,0,0,.1)'; ctx.fill(); if (print) { ctx.fillStyle = print; for (let i = 0; i < 3; i++) ctx.fillRect(-.055 + i * .042, -.565, .026, .07); }
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(-tw - .05, top, tw * .6, .4); ctx.fillStyle = 'rgba(10,10,40,.15)'; ctx.fillRect(tw * .3, top, .2, .4); ctx.restore(); h(); fillStroke(ctx, null, lw);
  pk(); ctx.lineWidth = lw * .55; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-.08, top + .005); ctx.quadraticCurveTo(0, top + .075, .08, top + .005); ctx.lineWidth = lw * .8; ctx.stroke();
  line(ctx, -.025, top + .045, -.03, top + .14, lw * .5, '#f6f6f2'); line(ctx, .025, top + .045, .03, top + .14, lw * .5, '#f6f6f2');
  if (o.buds !== false) { ctx.beginPath(); ctx.moveTo(-.07, top); ctx.quadraticCurveTo(-.03, top + .09, -.01, top + .17); ctx.moveTo(.07, top); ctx.quadraticCurveTo(.03, top + .09, .01, top + .17); ctx.lineWidth = .006; ctx.strokeStyle = '#fafafa'; ctx.stroke(); circle(ctx, -.01, top + .175, .01); circle(ctx, .012, top + .17, .01); ctx.fillStyle = '#fafafa'; ctx.fill(); }
}; }
function shirtTie(body, tie) { return (ctx, legP, lw, o) => { const top = -.62, hem = -.3, tw = (o.tw || .26) / 2;
  const s = () => { ctx.beginPath(); ctx.moveTo(-tw, top + .02); ctx.quadraticCurveTo(-tw - .01, -.45, -tw - .008, hem); ctx.lineTo(tw + .008, hem); ctx.quadraticCurveTo(tw + .01, -.45, tw, top + .02); ctx.quadraticCurveTo(0, top - .03, -tw, top + .02); ctx.closePath(); };
  s(); ctx.fillStyle = body; ctx.fill(); ctx.save(); s(); ctx.clip(); ctx.fillStyle = 'rgba(20,30,60,.12)'; ctx.fillRect(tw * .3, top, .2, .4); ctx.restore(); s(); fillStroke(ctx, null, lw);
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, top + .03); ctx.lineTo(sd * .072, top - .005); ctx.lineTo(sd * .05, top + .052); ctx.closePath(); fillStroke(ctx, body, lw * .7); }
  if (tie) { const tt = () => { ctx.beginPath(); ctx.moveTo(-.018, top + .035); ctx.lineTo(.018, top + .035); ctx.lineTo(.027, -.4); ctx.lineTo(0, -.37); ctx.lineTo(-.027, -.4); ctx.closePath(); };
    tt(); ctx.fillStyle = tie; ctx.fill(); ctx.save(); tt(); ctx.clip(); ctx.strokeStyle = 'rgba(240,200,80,.85)'; ctx.lineWidth = .008; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-.04, top + .06 + i * .04); ctx.lineTo(.04, top + .03 + i * .04); ctx.stroke(); } ctx.restore(); tt(); ctx.lineWidth = lw * .6; ctx.strokeStyle = INK; ctx.stroke(); }
  rrect(ctx, -tw + .03, -.55, .05, .05, .008); ctx.lineWidth = lw * .5; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = '#222428'; ctx.fillRect(-tw - .008, hem - .02, tw * 2 + .016, .025);
}; }
const teenHair = col => (ctx, hx, hy, hr, lw) => { sideFringe(col)(ctx, hx, hy, hr, lw);
  for (let i = 0; i < 5; i++) { const a = Math.PI * (1.2 + i * .14), x = hx + Math.cos(a) * hr * .98, y = hy + Math.sin(a) * hr * .98;
    ctx.beginPath(); ctx.moveTo(x - Math.sin(a) * hr * .13, y + Math.cos(a) * hr * .13); ctx.lineTo(x + Math.cos(a + .3) * hr * .2, y + Math.sin(a + .3) * hr * .2); ctx.lineTo(x + Math.sin(a) * hr * .13, y - Math.cos(a) * hr * .13); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); } };
const AARAV = { cols: ['#2f6a8a', '#2f6a8a'], hat: 'none', belt: false, tw: .27, sleeve: .62, legCol: '#34507a', shoeCol: '#f2f2ee', seed: 33, hair: hairCap('#1d1a1f', true), outfit: hoodie('#2f6a8a', '#24506a', '#f2c040') };
const AARAV_S = Object.assign({}, AARAV, { cols: ['#f6f6f2', '#f6f6f2'], sleeve: .3, legCol: '#585c66', shoeCol: '#18181a', outfit: shirtTie('#f6f6f2', '#1a2a5a') });
// his classmates
// baby Aarav in 2010: a yellow jhabla, bare feet, a kajal dot against the evil eye, one curl on top
function onesie(ctx, legP, lw, o) { const tw = (o.tw || .3) / 2, top = -.62; const s = () => { ctx.beginPath(); ctx.roundRect(-tw, top, tw * 2, .4, [.1, .1, .14, .14]); };
  s(); ctx.fillStyle = '#f6e27a'; ctx.fill(); ctx.save(); s(); ctx.clip(); ctx.fillStyle = '#e8902a'; for (let i = 0; i < 6; i++) { circle(ctx, -tw + .04 + i * .045, -.48 + (i % 2) * .07, .012); ctx.fill(); } ctx.restore(); s(); fillStroke(ctx, null, lw); }
const BABY = { cols: ['#f6e27a', '#f6e27a'], hat: 'none', belt: false, tw: .3, sleeve: .2, legCol: '#f1c9a5', shoeCol: '#f1c9a5', seed: 34, outfit: onesie,
  hair: (ctx, hx, hy, hr) => { ctx.beginPath(); ctx.arc(hx, hy - hr * 1.02, hr * .16, Math.PI * .2, Math.PI * 1.9); ctx.lineWidth = .014; ctx.strokeStyle = '#1d1a1f'; ctx.lineCap = 'round'; ctx.stroke(); },
  headExtra: (ctx, hx, hy, hr) => { circle(ctx, hx + hr * .55, hy - hr * .5, .02); ctx.fillStyle = '#1a1a1a'; ctx.fill(); } };

// ---- props ----
function diaryProp(ctx, k, p, b, side, o) { if (k !== (o.diaryHand || 'R')) return; ctx.save(); ctx.translate(p[0] + (o.ddx || 0), p[1] - .03 + (o.ddy || 0)); ctx.rotate(o.drot ?? -.15 * side);
  if (o.open) { for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, .06); ctx.lineTo(sd * .145, .052); ctx.lineTo(sd * .14, -.1); ctx.lineTo(0, -.082); ctx.closePath(); fillStroke(ctx, '#5a3420', .009);
      ctx.beginPath(); ctx.moveTo(0, .054); ctx.lineTo(sd * .132, .046); ctx.lineTo(sd * .128, -.09); ctx.lineTo(0, -.076); ctx.closePath(); fillStroke(ctx, '#f6eed6', .006);
      for (let i = 0; i < 5; i++) line(ctx, sd * .022, -.056 + i * .022, sd * (.105 - (i % 2) * .025), -.06 + i * .022, .004, 'rgba(30,42,110,.6)'); } }
  else { ctx.beginPath(); ctx.roundRect(-.055, -.08, .11, .15, .01); fillStroke(ctx, '#5a3420', .009); ctx.fillStyle = '#efe4c8'; ctx.fillRect(.045, -.075, .008, .14); ctx.fillStyle = '#3a2010'; ctx.fillRect(-.055, -.012, .11, .014); }
  ctx.restore(); }
function phoneHeld(ctx, k, p, b, side, o) { if (k !== (o.phoneHand || 'R')) return; ctx.save(); ctx.translate(p[0] + (o.pdx || 0), p[1] - .035 + (o.pdy || 0)); ctx.rotate(o.prot ?? -.1 * side); const sw = .056, sh = .112;
  ctx.beginPath(); ctx.roundRect(-sw / 2, -sh / 2, sw, sh, .012); ctx.fillStyle = '#16161a'; ctx.fill(); ctx.lineWidth = .007; ctx.strokeStyle = INK; ctx.stroke();
  if (o.screen) { const g = ctx.createLinearGradient(0, -sh / 2, 0, sh / 2); g.addColorStop(0, o.screen[0]); g.addColorStop(1, o.screen[1]); ctx.fillStyle = g; ctx.fillRect(-sw / 2 + .005, -sh / 2 + .007, sw - .01, sh - .014);
    if (o.screenDot) { circle(ctx, 0, sh * .3, .01); ctx.fillStyle = o.screenDot; ctx.fill(); } }
  ctx.restore(); }
function penProp(ctx, k, p, b, side, o) { if (k !== 'R') return; ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(.6 * side + (o.penWob || 0)); ctx.beginPath(); ctx.moveTo(0, .03); ctx.lineTo(0, -.09); ctx.lineWidth = .012; ctx.strokeStyle = '#2a4aa8'; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineWidth = .004; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore(); }
function chargerProp(ctx, k, p, b, side, o) { if (k !== (o.chHand || 'R')) return; ctx.save(); ctx.translate(p[0], p[1] - .02); rrect(ctx, -.022, -.03, .044, .05, .008); fillStroke(ctx, '#f4f4f0', .007);
  ctx.beginPath(); ctx.moveTo(0, .02); ctx.bezierCurveTo(.03, .1, -.05, .16, .02, .24); ctx.lineWidth = .008; ctx.strokeStyle = '#f4f4f0'; ctx.stroke(); ctx.restore(); }

// ======================= "पहरा": THE CAST =======================
// Meera: twenty-three, a maroon kurti with gold buti, a mustard dupatta, a long plait, small jhumkis
const MEERA = Object.assign({}, NEHA, { cols: ['#7a2a4a', '#7a2a4a'], seed: 51, outfit: kurti('#7a2a4a', '#f2c84a', '#e8b030'), legCol: '#ece4d4', shoeCol: '#6a3a2a',
  headExtra: (ctx, hx, hy, hr) => { circle(ctx, hx, hy - hr * .42, .009); ctx.fillStyle = '#8a1a2a'; ctx.fill(); } });
// the stranger: forty-five, a full rough beard, messy hair going grey, red tired eyes, a dark checked shirt under a brown wool shawl
function beard(ctx, hx, hy, hr, col) {
  ctx.beginPath(); ctx.arc(hx, hy, hr + .008, Math.PI * .08, Math.PI * .92);
  ctx.quadraticCurveTo(hx - hr * .62, hy + hr * .5, hx - hr * .32, hy + .13); ctx.quadraticCurveTo(hx, hy + .155, hx + hr * .32, hy + .13); ctx.quadraticCurveTo(hx + hr * .62, hy + hr * .5, hx + Math.cos(Math.PI * .08) * (hr + .008), hy + Math.sin(Math.PI * .08) * (hr + .008));
  ctx.closePath(); fillStroke(ctx, col, .011);
  ctx.save(); ctx.clip(); const R = rng(77); ctx.fillStyle = 'rgba(160,150,140,.3)'; for (let i = 0; i < 26; i++) { circle(ctx, hx + (R() - .5) * hr * 1.8, hy + hr * .3 + R() * hr * .7, .005); ctx.fill(); } ctx.restore();
}
const STRANGER = { cols: ['#3a4252', '#3a4252'], hat: 'none', belt: false, tw: .3, sleeve: .62, legCol: '#2a2a30', shoeCol: '#2a201a', seed: 52,
  hair: hairCap('#262022', true),
  headExtra: (ctx, hx, hy, hr, lw, o) => {
    beard(ctx, hx, hy, hr, '#2a2220');
    stache(ctx, hx, hy, '#201a18', .78, -.002);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + s * hr * .93, hy - hr * .2, hr * .16, 0, TAU); ctx.fillStyle = 'rgba(190,186,180,.55)'; ctx.fill(); }   // grey at the temples
    const red = o.redEyes ?? .8; if (red > 0) for (const s of [-1, 1]) { const ex = hx + s * .072 + ((o.face && o.face.turn) || 0) * .06, ey = hy - .005;   // tired red eyes: a pink rim, fine veins
      ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, .043, .043, 0, 0, TAU); ctx.lineWidth = .005; ctx.strokeStyle = `rgba(210,70,70,${.3 * red})`; ctx.stroke(); ctx.clip();
      ctx.strokeStyle = `rgba(220,50,50,${.5 * red})`; ctx.lineWidth = .003; for (const a of [.2, .5, 2.7, 3.0]) { ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * .043, ey + Math.sin(a) * .043); ctx.lineTo(ex + Math.cos(a) * .022, ey + Math.sin(a) * .03); ctx.stroke(); } ctx.restore();
      ctx.beginPath(); ctx.arc(ex, ey + .052, .028, .4, Math.PI - .4); ctx.lineWidth = .006; ctx.strokeStyle = 'rgba(90,50,60,.5)'; ctx.stroke(); } },
  outfit: (ctx, legP, lw, o) => { const top = -.62, hem = -.3, tw = (o.tw || .3) / 2;
    const sh = () => { ctx.beginPath(); ctx.moveTo(-tw, top + .02); ctx.quadraticCurveTo(-tw - .01, -.45, -tw - .008, hem); ctx.lineTo(tw + .008, hem); ctx.quadraticCurveTo(tw + .01, -.45, tw, top + .02); ctx.quadraticCurveTo(0, top - .03, -tw, top + .02); ctx.closePath(); };
    sh(); ctx.fillStyle = '#3a4252'; ctx.fill(); ctx.save(); sh(); ctx.clip(); ctx.strokeStyle = 'rgba(170,140,110,.35)'; ctx.lineWidth = .007; for (let i = -6; i < 6; i++) { ctx.beginPath(); ctx.moveTo(i * .05, top); ctx.lineTo(i * .05, hem); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-.3, top + .04 + (i + 6) * .03); ctx.lineTo(.3, top + .04 + (i + 6) * .03); ctx.stroke(); }
    ctx.fillStyle = 'rgba(10,10,30,.18)'; ctx.fillRect(tw * .3, top, .2, .4); ctx.restore(); sh(); fillStroke(ctx, null, lw);
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, top + .03); ctx.lineTo(sd * .07, top - .005); ctx.lineTo(sd * .05, top + .05); ctx.closePath(); fillStroke(ctx, '#3a4252', lw * .7); }
    if (o.shawl !== false) stole('#6e5038', '#4a3424')(ctx, legP, lw, o); } };
// the aunty on the side berth: sixty, a purple cotton saree, a green shawl, specs, a grey bun
const AUNTY_R = Object.assign({}, AUNTY, { seed: 53, cols: ['#4a2a6a', '#4a2a6a'], hair: greyCap('#8a8480', '#d8d4d0'), behindHead: bunGajra('#8a8480'), outfit: both(makeSaree('#5a3a7a', '#e2b23a', '#4a2a6a', '#3a2050'), stole('#2a5a4a', '#e8b030')) });
// the drunk boys: loose shirts untucked, one in a cap; they sway
const DRUNK1 = Object.assign({}, RAVI, { seed: 54, cols: ['#c84a2a', '#c84a2a'], legCol: '#2a3a5a' });
const DRUNK2 = Object.assign({}, ANKIT, { seed: 55, cols: ['#e8d84a', '#e8d84a'], legCol: '#3a3a3a' });
const DRUNK3 = Object.assign({}, AMAN, { seed: 56, cols: ['#4a8a6a', '#4a8a6a'], legCol: '#2a2a30' });
// platform people
const CHAIWALA = { cols: ['#f2eee4', '#f2eee4'], hat: 'none', belt: false, tw: .28, sleeve: .3, legCol: '#e8e2d4', shoeCol: '#3a2a1e', seed: 57, hair: hairCap('#2a2324'), headExtra: (ctx, hx, hy) => stache(ctx, hx, hy, '#1e1a18', .9) };
// props
function bagLapProp(ctx, k, p, b, side, o) { if (k !== 'R') return; const cx = o.bagX ?? .02, cy = o.bagY ?? -.36;   // a backpack hugged on the lap
  rrect(ctx, cx - .13, cy - .17, .26, .3, .06); fillStroke(ctx, '#8a3a5a', .011); rrect(ctx, cx - .09, cy - .02, .18, .12, .03); fillStroke(ctx, '#6a2a44', .008);
  ctx.beginPath(); ctx.moveTo(cx - .08, cy - .17); ctx.quadraticCurveTo(cx, cy - .26, cx + .08, cy - .17); ctx.lineWidth = .014; ctx.strokeStyle = '#4a1a30'; ctx.stroke(); line(ctx, cx - .06, cy + .03, cx + .06, cy + .03, .006, '#e8c040'); }
function jholaProp(ctx, k, p, b, side, o) { if (k !== 'L') return; const tw = .15;   // a cloth jhola over the shoulder
  ctx.beginPath(); ctx.moveTo(-tw + .02, -.62); ctx.lineTo(tw * .6, -.32); ctx.lineWidth = .02; ctx.strokeStyle = '#4a3a22'; ctx.stroke();
  rrect(ctx, tw * .2, -.34, .2, .22, .03); fillStroke(ctx, '#6a5a3a', .01); ctx.fillStyle = 'rgba(255,240,200,.25)'; ctx.fillRect(tw * .2 + .03, -.3, .14, .02); }
function bottleProp(ctx, k, p, b, side, o) { if (k !== 'R') return; ctx.save(); ctx.translate(p[0], p[1] - .02); ctx.rotate(.3 * side + (o.botRot || 0));
  ctx.beginPath(); ctx.moveTo(-.022, .03); ctx.lineTo(-.022, -.06); ctx.quadraticCurveTo(-.02, -.09, -.01, -.1); ctx.lineTo(-.01, -.14); ctx.lineTo(.01, -.14); ctx.lineTo(.01, -.1); ctx.quadraticCurveTo(.02, -.09, .022, -.06); ctx.lineTo(.022, .03); ctx.closePath();
  ctx.fillStyle = 'rgba(70,110,50,.85)'; ctx.fill(); ctx.lineWidth = .007; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-.016, -.05, .006, .06); ctx.restore(); }
function glassProp(ctx, k, p, b, side, o) { if (k !== 'R') return; const x = p[0], y = p[1] - .015;   // a kulhad of chai
  ctx.beginPath(); ctx.moveTo(x - .026, y - .045); ctx.lineTo(x + .026, y - .045); ctx.lineTo(x + .018, y + .025); ctx.lineTo(x - .018, y + .025); ctx.closePath(); fillStroke(ctx, '#b8643a', .007); ctx.beginPath(); ctx.ellipse(x, y - .045, .026, .007, 0, 0, TAU); ctx.fillStyle = '#8a5a3a'; ctx.fill(); }

// ---------------- camera, render (with a soft bloom), projection ----------------
function cam3(pos, look, fov = 40, roll = 0) {
  CAM3.position.set(pos[0], pos[1], pos[2]); if (CAMUP) CAM3.up.set(CAMUP[0], CAMUP[1], CAMUP[2]); else CAM3.up.set(0, 1, 0); CAM3.lookAt(look[0], look[1], look[2]); if (roll) CAM3.rotateZ(roll);
  CAM3.fov = fov; CAM3.updateProjectionMatrix(); CAM3.updateMatrixWorld(); SKY.position.copy(CAM3.position);
}
function draw3D(ctx, o = {}) {
  placeRain(); CAM3.layers.set(0); R3.setClearColor(0x000000, 1); R3.render(SC, CAM3);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (o.blur) ctx.filter = `blur(${o.blur}px)`; ctx.drawImage(R3.domElement, 0, 0, W, H);
  const bl = o.bloom ?? .6; if (bl > 0) { ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = bl; ctx.filter = `brightness(.5) contrast(8) blur(${o.bloomR ?? 26}px)`; ctx.drawImage(R3.domElement, 0, 0, W, H);
    ctx.globalAlpha = bl * .7; ctx.filter = `brightness(.5) contrast(6) blur(${(o.bloomR ?? 26) * 3}px)`; ctx.drawImage(R3.domElement, 0, 0, W, H); }
  ctx.restore();
}
const _v = new T3.Vector3();
function scr(p) { _v.set(p[0], p[1], p[2]).project(CAM3); return [(_v.x + 1) / 2 * W, (1 - _v.y) / 2 * H, _v.z]; }
const PB = document.createElement('canvas'); PB.width = W; PB.height = H; const pbx = PB.getContext('2d');
const SCRATCH = document.createElement('canvas').getContext('2d');
function pose3D(preset, p, hM, o = {}) {
  const f = scr(p), h = scr([p[0], p[1] + hM, p[2]]), s = (f[1] - h[1]) / .96;
  const opts = C2(preset, Object.assign({}, o, { x: f[0], y: f[1], s }));
  if (o.ik) {
    const fl = opts.flip || 1; opts.arms = Object.assign({}, opts.arms || { L: [.32, -.18], R: [.32, -.18] });
    for (const key of Object.keys(o.ik)) { const g = o.ik[key]; if (!g) continue;
      const q = scr(g.p), lx = (q[0] - f[0]) / s * fl, ly = (q[1] - f[1]) / s;
      const k = key === 'near' ? (lx >= 0 ? 'R' : 'L') : key === 'far' ? (lx >= 0 ? 'L' : 'R') : key;
      opts.arms[k] = { ik: [lx, ly] }; if (g.hand) opts.hands = Object.assign({}, opts.hands, { [k]: g.hand }); }
  }
  SCRATCH.setTransform(1, 0, 0, 1, 0, 0); drawStick(SCRATCH, opts); opts._world = { p, hM };
  return opts;
}
function stick3D(ctx, preset, p, hM, o = {}, lit = null) { const opts = pose3D(preset, p, hM, o); stickLit(ctx, opts, lit); return opts; }
const _r = new T3.Vector3();
function handWorld(opts, k) {
  const p = opts._hands[k][2], L = opts.lean || 0, py = p[1] + (opts.bob || 0);
  const lx = (p[0] * Math.cos(L) - py * Math.sin(L)) * (opts.flip || 1), ly = (p[0] * Math.sin(L) + py * Math.cos(L)) * (opts.squash || 1);
  const m = opts._world.hM / .96; _r.setFromMatrixColumn(CAM3.matrixWorld, 0); _r.y = 0; _r.normalize();
  const w = opts._world.p; return [w[0] + _r.x * lx * m, w[1] - ly * m, w[2] + _r.z * lx * m];
}
// ---- lighting a flat 2D person with the scene (multiply / overlay only, so the darks stay dark) ----
const PB2 = document.createElement('canvas'); PB2.width = W; PB2.height = H; const pb2 = PB2.getContext('2d');
const _rgba = (str, def) => { const m = /rgba?\(([^)]+)\)/.exec(str || ''); if (!m) return def; const v = m[1].split(',').map(Number); return [v[0], v[1], v[2], v[3] ?? 1]; };
const FABRIC = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), R = rng(909), id = g.createImageData(128, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const i = (y * 128 + x) * 4, weave = ((x % 4 < 2) !== (y % 4 < 2)) ? 9 : -9, slub = Math.sin(y * .7 + Math.sin(x * .13) * 3) * 6, v = 128 + (R() - .5) * 34 + weave + slub; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0); return c; })();
let _fabPat = null;
let DOF = null;   // { f: focus distance (m), k: strength } set per shot: people off the focus plane go soft
const camDist = p => -_v.set(p[0], p[1], p[2]).applyMatrix4(CAM3.matrixWorldInverse).z;
function shadeLayer(cx, cy, S, lit) {
  pbx.globalCompositeOperation = 'multiply'; pbx.fillStyle = lit.amb || '#9aa2c4'; pbx.fillRect(0, 0, W, H);
  let dir = [-.6, -.8];
  if (lit.key) { const q = scr(lit.key); const dx = q[0] - cx, dy = q[1] - cy, d = Math.hypot(dx, dy) || 1; if (q[2] < 1) dir = [dx / d, dy / d]; else dir = lit.behind ? [-dx / d, -dy / d] : dir; }
  const sc = _rgba(lit.shade, [4, 6, 18, .42]), sa = Math.min(.8, sc[3] * 1.15), mix = c => Math.round(255 * (1 - sa) + c * sa);
  const g = pbx.createLinearGradient(cx + dir[0] * S * .3, cy + dir[1] * S * .3, cx - dir[0] * S * .3, cy - dir[1] * S * .3);
  g.addColorStop(0, '#ffffff'); g.addColorStop(.42, '#ffffff'); g.addColorStop(1, `rgb(${mix(sc[0])},${mix(sc[1])},${mix(sc[2])})`);
  pbx.fillStyle = g; pbx.fillRect(0, 0, W, H);
  const kc = _rgba(lit.keyCol, [255, 190, 130, .32]), ka = Math.min(.95, kc[3] * 1.6);
  pbx.globalCompositeOperation = 'overlay';
  const g2 = pbx.createLinearGradient(cx + dir[0] * S * .34, cy + dir[1] * S * .34, cx - dir[0] * S * .1, cy - dir[1] * S * .1);
  g2.addColorStop(0, `rgba(${kc[0]},${kc[1]},${kc[2]},${ka})`); g2.addColorStop(1, `rgba(${kc[0]},${kc[1]},${kc[2]},0)`); pbx.fillStyle = g2; pbx.fillRect(0, 0, W, H);
  if (lit.warm) { const q = scr(lit.warm), wc = _rgba(lit.warmCol, [255, 170, 90, .28]), gr = pbx.createRadialGradient(q[0], q[1], 0, q[0], q[1], lit.warmR || 900);
    gr.addColorStop(0, `rgba(${wc[0]},${wc[1]},${wc[2]},${Math.min(.9, wc[3] * 1.8)})`); gr.addColorStop(1, `rgba(${wc[0]},${wc[1]},${wc[2]},0)`); pbx.fillStyle = gr; pbx.fillRect(0, 0, W, H); }
  // cloth grain, anchored to the figure so it moves with them (never swims)
  if (lit.tex !== 0) { _fabPat = _fabPat || pbx.createPattern(FABRIC, 'repeat'); pbx.save(); pbx.globalCompositeOperation = 'overlay'; pbx.globalAlpha = lit.tex ?? .26; pbx.translate(cx, cy); const sc = Math.max(.35, S / 900); pbx.scale(sc, sc); pbx.fillStyle = _fabPat; pbx.fillRect(-S / sc, -S / sc, 2 * S / sc, 2 * S / sc); pbx.restore(); }
  if (lit.ao !== 0) { const g3 = pbx.createLinearGradient(0, cy + S * .05, 0, cy + S * .52); g3.addColorStop(0, 'rgba(255,255,255,1)'); g3.addColorStop(1, lit.ao || 'rgb(150,140,160)'); pbx.globalCompositeOperation = 'multiply'; pbx.fillStyle = g3; pbx.fillRect(0, 0, W, H); }
  pbx.globalCompositeOperation = 'destination-in'; pbx.drawImage(PB2, 0, 0); pbx.globalCompositeOperation = 'source-over';
  return dir;
}
// a long shadow cast by a light on the ground (headlights): the figure's silhouette laid down along the ground, away from the light
function longShadow(ctx, opts, light, k = .55, len = 2.2) {
  const w = opts._world; if (!w) return; const p = w.p, d = [p[0] - light[0], p[2] - light[2]], dl = Math.hypot(d[0], d[1]) || 1;
  const hgt = Math.max(.3, light[1]); let L = Math.min(14, w.hM * dl / hgt * .55 * len);
  { const cz = q3 => _v.set(q3[0], q3[1], q3[2]).applyMatrix4(CAM3.matrixWorldInverse).z, zf = cz(p), zt = cz([p[0] + d[0] / dl * L, p[1], p[2] + d[1] / dl * L]);
    if (zf > -1.3) return; if (zt > -1.3) L *= Math.max(0, (zf + 1.3) / (zf - zt)); if (L < .15) return; }
  const tip = [p[0] + d[0] / dl * L, p[1], p[2] + d[1] / dl * L];
  const f = scr(p), q = scr(tip), hs = scr([p[0], p[1] + w.hM, p[2]]), hpx = f[1] - hs[1]; if (hpx < 2) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = k; ctx.filter = `blur(${Math.max(3, hpx * .02)}px) brightness(0)`;
  const vx = (q[0] - f[0]) / hpx, vy = (q[1] - f[1]) / hpx;
  ctx.setTransform(1, 0, -vx, -vy, vx * f[1], f[1] + vy * f[1]);   // feet stay put; each pixel's height above the feet is laid along the ground toward the tip
  ctx.drawImage(PB2, 0, 0); ctx.restore();
}
function stickLit(ctx, opts, lit) {
  if (!lit) { drawStick(ctx, opts); return; }
  const o2 = Object.assign({}, opts, { shadow: false }), S = opts.s, cx = opts.x, cy = opts.y - S * .5;
  pb2.setTransform(1, 0, 0, 1, 0, 0); pb2.clearRect(0, 0, W, H); drawStick(pb2, o2); opts._hands = o2._hands;
  if (lit.cast) longShadow(ctx, opts, lit.cast, lit.castK ?? .5, lit.castLen ?? 1);
  pbx.setTransform(1, 0, 0, 1, 0, 0); pbx.globalCompositeOperation = 'source-over'; pbx.clearRect(0, 0, W, H); pbx.drawImage(PB2, 0, 0);
  const dir = shadeLayer(cx, cy, S, lit);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const al = lit.alpha ?? 1;
  if (opts.shadow !== false && lit.floor !== false) {
    ctx.save(); ctx.globalAlpha = al; ctx.filter = `blur(${Math.max(4, S * .025)}px)`; ctx.fillStyle = `rgba(0,0,6,${lit.shadowA ?? .55})`;
    ctx.beginPath(); ctx.ellipse(cx - dir[0] * S * .08, opts.y + S * .006, S * .17, S * .032, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
  let bl = 0; if (DOF && opts._world) { const d = Math.max(.5, camDist(opts._world.p)); bl = Math.min(DOF.max ?? 9, DOF.k * Math.abs(d - DOF.f) / d * 10); }
  ctx.globalAlpha = al; if (bl > .4) ctx.filter = `blur(${bl.toFixed(1)}px)`; ctx.drawImage(PB, 0, 0);
  const rim = lit.rim ?? .16; if (rim) { ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = rim; ctx.filter = `blur(${(3 + bl).toFixed(1)}px)`; const rq = scr(lit.key || [0, 0, 0]), sx = Math.sign(rq[0] - cx) || 1; ctx.drawImage(PB, sx * Math.max(2, S * .006), -Math.max(2, S * .004)); }
  ctx.restore();
}
function litDraw(ctx, fn, lit, cx, cy, S) {
  pb2.setTransform(1, 0, 0, 1, 0, 0); pb2.clearRect(0, 0, W, H); fn(pb2);
  pbx.setTransform(1, 0, 0, 1, 0, 0); pbx.globalCompositeOperation = 'source-over'; pbx.clearRect(0, 0, W, H); pbx.drawImage(PB2, 0, 0);
  shadeLayer(cx, cy, S, lit);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (lit.alpha != null) ctx.globalAlpha = lit.alpha; ctx.drawImage(PB, 0, 0); ctx.restore();
}

