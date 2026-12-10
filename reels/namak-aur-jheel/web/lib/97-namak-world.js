// ---------- 3D world (three.js) for "नमक और झील": a jungle ashram at dawn, a guru under a banyan, a great still lake in the forest ----------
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



// ---- textures: every surface drawn by hand in code ----
TX.mud = canTex(512, 742, (g, w, h) => {   // cow-dung and clay plaster: smoothed by hand in arcs, cracked, straw flecks; a geru band at the foot with white mandana
  const R = rng(1101); g.fillStyle = '#b48c62'; g.fillRect(0, 0, w, h);
  blotches(g, w, h, 60, ['rgba(120,84,50,A)', 'rgba(205,170,125,A)', 'rgba(90,64,40,A)'], 30, 140, .32, 1102);
  for (let i = 0; i < 160; i++) { const x = R() * w, y = R() * h * .86, r = 18 + R() * 60, a0 = R() * TAU; g.beginPath(); g.arc(x, y, r, a0, a0 + .8 + R()); g.lineWidth = 3 + R() * 5; g.strokeStyle = R() < .5 ? 'rgba(230,200,160,.12)' : 'rgba(70,48,28,.12)'; g.stroke(); }   // hand-smoothing arcs
  for (let i = 0; i < 700; i++) { g.save(); g.translate(R() * w, R() * h * .86); g.rotate(R() * TAU); g.fillStyle = R() < .5 ? 'rgba(220,190,110,.45)' : 'rgba(60,40,20,.3)'; g.fillRect(0, 0, 3 + R() * 9, 1.2); g.restore(); }   // straw
  g.strokeStyle = 'rgba(50,32,18,.45)'; g.lineWidth = 1.4; for (let i = 0; i < 7; i++) { let x = R() * w, y = R() * h * .8; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (R() - .5) * 30; y += 6 + R() * 16; g.lineTo(x, y); if (R() < .3) { g.moveTo(x, y); } } g.stroke(); }
  const by = h * .86; g.fillStyle = '#8a3a22'; g.fillRect(0, by, w, h - by); blotches(g, w, h - by, 10, ['rgba(60,20,10,A)', 'rgba(170,80,50,A)'], 10, 40, .3, 1103);   // the geru band
  g.fillStyle = 'rgba(245,238,220,.9)'; for (let x = 16; x < w; x += 32) { g.beginPath(); g.arc(x, by + 14, 3.2, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x - 10, h - 10); g.lineTo(x, by + 26); g.lineTo(x + 10, h - 10); g.lineWidth = 3; g.strokeStyle = 'rgba(245,238,220,.85)'; g.stroke(); }
  g.fillRect(0, by - 3, w, 3); grainy(g, w, h, 22, 1104);
});
TX.thatch = canTex(512, 512, (g, w, h) => {   // a thatch of rice straw: rows laid over rows, darker in the gaps, silver where the rain has weathered it
  const R = rng(1111); g.fillStyle = '#7a6040'; g.fillRect(0, 0, w, h);
  for (let row = 0; row < 12; row++) { const y0 = row * h / 12; for (let i = 0; i < 260; i++) { const x = R() * w, len = 30 + R() * 50, c = R(); g.strokeStyle = c < .4 ? 'rgba(210,180,120,.55)' : c < .75 ? 'rgba(160,130,80,.6)' : 'rgba(190,190,180,.4)'; g.lineWidth = 1 + R() * 1.6; g.beginPath(); g.moveTo(x, y0 + R() * 6); g.lineTo(x + (R() - .5) * 8, y0 + len); g.stroke(); }
    g.fillStyle = 'rgba(30,20,10,.35)'; g.fillRect(0, y0 + h / 12 - 4, w, 4); }
  blotches(g, w, h, 30, ['rgba(40,30,20,A)', 'rgba(200,200,190,A)'], 20, 90, .25, 1112); grainy(g, w, h, 20, 1113); }, [3, 2]);
TX.fringe = canTex(512, 128, (g, w, h) => {   // the straw ends hanging off the eave (on transparent)
  g.clearRect(0, 0, w, h); const R = rng(1121); for (let i = 0; i < 900; i++) { const x = R() * w, len = 40 + R() * 80; g.strokeStyle = R() < .5 ? 'rgba(200,170,110,1)' : 'rgba(140,110,70,1)'; g.lineWidth = 1.5 + R() * 1.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (R() - .5) * 10, len); g.stroke(); } }, [4, 1]);
TX.floorM = canTex(512, 512, (g, w, h) => {   // a lipa floor: dung-and-clay, wiped smooth in sweeping arcs, a little dust
  const R = rng(1131); g.fillStyle = '#7e6448'; g.fillRect(0, 0, w, h); blotches(g, w, h, 40, ['rgba(60,44,28,A)', 'rgba(150,120,90,A)'], 30, 120, .3, 1132);
  for (let i = 0; i < 70; i++) { const x = R() * w, y = R() * h, r = 40 + R() * 90, a0 = R() * TAU; g.beginPath(); g.arc(x, y, r, a0, a0 + 1.2 + R()); g.lineWidth = 8 + R() * 8; g.strokeStyle = R() < .5 ? 'rgba(170,140,100,.12)' : 'rgba(40,28,16,.14)'; g.stroke(); }
  grainy(g, w, h, 22, 1133); }, [2, 2]);
TX.chatai = canTex(256, 256, (g, w, h) => {   // a reed mat: a diagonal twill weave with a dyed border
  g.fillStyle = '#c8a86a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { const o = ((x + y) / 8) % 4 < 2; g.fillStyle = o ? 'rgba(255,240,200,.25)' : 'rgba(90,60,20,.25)'; g.fillRect(x, y, 8, 8); g.fillStyle = 'rgba(60,40,10,.25)'; g.fillRect(x, y + 7, 8, 1); }
  g.fillStyle = '#8a2a1e'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14); g.fillStyle = '#2a5a3a'; g.fillRect(0, 16, w, 6); g.fillRect(0, h - 22, w, 6); grainy(g, w, h, 18, 1141); });
TX.woodR = canTex(256, 512, (g, w, h) => {   // old sheesham: grain lines, knots, oil-dark edges
  const R = rng(1151); g.fillStyle = '#5a3a22'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { const x = R() * w; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y * .02 + i) * 6 + (R() - .5) * 2, y); g.lineWidth = 1 + R() * 2; g.strokeStyle = R() < .5 ? 'rgba(140,96,60,.4)' : 'rgba(30,18,10,.45)'; g.stroke(); }
  for (let i = 0; i < 4; i++) { const x = R() * w, y = R() * h; g.beginPath(); g.ellipse(x, y, 8, 18, 0, 0, TAU); g.strokeStyle = 'rgba(20,10,4,.6)'; g.lineWidth = 3; g.stroke(); }
  grainy(g, w, h, 16, 1152); });
TX.palm = canTex(512, 64, (g, w, h) => {   // a palm-leaf page: fibres along it, rows of inked letters, two string holes
  const R = rng(1161); g.fillStyle = '#e2cf98'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${R() < .5 ? '150,120,60' : '250,240,200'},.3)`; g.fillRect(0, R() * h, w, 1); }
  g.fillStyle = 'rgba(30,20,10,.75)'; for (let row = 0; row < 4; row++) for (let x = 18; x < w - 18; x += 7 + R() * 5) { if (Math.abs(x - w * .33) < 14 || Math.abs(x - w * .67) < 14) continue; const y = 12 + row * 12; g.fillRect(x, y, 2 + R() * 4, 1.6); if (R() < .5) g.fillRect(x + 1, y - 4, 1.3, 4); if (R() < .3) g.fillRect(x, y + 1, 4, 1.2); }
  for (const x of [w * .33, w * .67]) { g.beginPath(); g.arc(x, h / 2, 4, 0, TAU); g.fillStyle = '#3a2a14'; g.fill(); }
  const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(120,80,30,.4)'); gr.addColorStop(.1, 'rgba(0,0,0,0)'); gr.addColorStop(.9, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(120,80,30,.4)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
TX.brass = canTex(256, 256, (g, w, h) => { const R = rng(1171); g.fillStyle = '#b08a3a'; g.fillRect(0, 0, w, h); blotches(g, w, h, 30, ['rgba(255,220,140,A)', 'rgba(60,80,50,A)', 'rgba(80,50,20,A)'], 10, 60, .35, 1172);
  for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,240,200,.15)'; g.fillRect(0, R() * h, w, 1); } grainy(g, w, h, 14, 1173); });
TX.clay = canTex(256, 256, (g, w, h) => { const R = rng(1181); g.fillStyle = '#a8603a'; g.fillRect(0, 0, w, h); blotches(g, w, h, 30, ['rgba(60,30,14,A)', 'rgba(200,130,90,A)', 'rgba(20,14,10,A)'], 10, 60, .35, 1182);
  for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(R() * w, R() * h, 6 + R() * 6, 0, TAU); g.strokeStyle = 'rgba(70,30,14,.25)'; g.lineWidth = 1; g.stroke(); } grainy(g, w, h, 20, 1183); });
TX.plaque = canTex(256, 96, (g, w, h) => { g.fillStyle = '#8a6a2a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a3410'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
  g.font = `700 44px ${DEVF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3a2808'; g.fillText('राजकोष', w / 2 + 2, h / 2 + 6); g.fillStyle = '#f2d27a'; g.fillText('राजकोष', w / 2, h / 2 + 4); grainy(g, w, h, 12, 1191); }); TX_TEXT.push(TX.plaque);
TX.reed = canTex(256, 256, (g, w, h) => { g.fillStyle = '#b89858'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 10) for (let x = 0; x < w; x += 10) { g.fillStyle = ((x + y) / 10) % 2 ? 'rgba(90,60,20,.35)' : 'rgba(255,240,190,.2)'; g.fillRect(x, y, 10, 10); } grainy(g, w, h, 20, 1201); });
TX.ground = canTex(512, 512, (g, w, h) => {   // the riverbank: packed earth, a footpath worn pale, tufts of doob grass, pebbles
  const R = rng(1211); g.fillStyle = '#5e4a34'; g.fillRect(0, 0, w, h); blotches(g, w, h, 50, ['rgba(40,30,20,A)', 'rgba(120,100,70,A)', 'rgba(50,70,30,A)'], 20, 100, .35, 1212);
  for (let i = 0; i < 260; i++) { const x = R() * w, y = R() * h; for (let k = 0; k < 6; k++) { g.strokeStyle = `rgba(${70 + R() * 40},${100 + R() * 50},${40 + R() * 20},.6)`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 10, y - 6 - R() * 10); g.stroke(); } }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${150 + R() * 60},${140 + R() * 50},${120 + R() * 40},.6)`; g.beginPath(); g.ellipse(R() * w, R() * h, 2 + R() * 4, 1.5 + R() * 2.5, R() * 3, 0, TAU); g.fill(); }
  grainy(g, w, h, 22, 1213); }, [24, 24]);
TX.stone = canTex(512, 512, (g, w, h) => {   // the ghat's chunar sandstone steps: worn blocks, moss low down, wet dark at the water
  const R = rng(1221); g.fillStyle = '#a8906a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) for (let x = -(y / 64 % 2) * 64; x < w; x += 128) { g.fillStyle = `rgba(${R() < .5 ? '255,240,210' : '40,30,20'},${.05 + R() * .08})`; g.fillRect(x + 2, y + 2, 124, 60); g.strokeStyle = 'rgba(40,30,20,.45)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, 126, 62); }
  blotches(g, w, h, 40, ['rgba(50,70,30,A)', 'rgba(30,24,16,A)'], 15, 70, .3, 1222); grainy(g, w, h, 18, 1223); }, [6, 2]);
TX.sand = canTex(512, 512, (g, w, h) => {   // polished Mauryan sandstone: buff, faint grain, a glassy sheen
  const R = rng(1231); g.fillStyle = '#d8c09a'; g.fillRect(0, 0, w, h); blotches(g, w, h, 40, ['rgba(180,150,110,A)', 'rgba(250,236,210,A)', 'rgba(150,110,80,A)'], 30, 120, .3, 1232);
  for (let i = 0; i < 120; i++) { g.strokeStyle = 'rgba(160,120,90,.15)'; g.lineWidth = 1; g.beginPath(); const y = R() * h; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + (R() - .5) * 40, w * .6, y + (R() - .5) * 40, w, y); g.stroke(); }
  grainy(g, w, h, 8, 1233); }, [4, 4]);
TX.goldDoor = canTex(256, 512, (g, w, h) => {   // a gilded door leaf: borders, lotus rosettes in panels, studs
  const R = rng(1241); const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#f2d27a'); gr.addColorStop(.5, '#c8962a'); gr.addColorStop(1, '#8a5a14'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#6a4210'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); for (let r = 0; r < 4; r++) { const y = 30 + r * (h - 60) / 4, ph = (h - 60) / 4 - 16; g.strokeRect(30, y, w - 60, ph);
    const cx = w / 2, cy = y + ph / 2; for (let k = 0; k < 8; k++) { g.save(); g.translate(cx, cy); g.rotate(k / 8 * TAU); g.beginPath(); g.ellipse(0, -22, 9, 22, 0, 0, TAU); g.fillStyle = 'rgba(255,240,180,.5)'; g.fill(); g.strokeStyle = '#6a4210'; g.lineWidth = 2; g.stroke(); g.restore(); }
    g.beginPath(); g.arc(cx, cy, 9, 0, TAU); g.fillStyle = '#8a2a1a'; g.fill(); }
  for (let y = 22; y < h; y += 40) for (const x of [22, w - 22]) { g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fillStyle = '#fff0b0'; g.fill(); } grainy(g, w, h, 12, 1242); });
TX.silk = canTex(256, 512, (g, w, h) => { g.fillStyle = '#9a1a2a'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, 'rgba(0,0,0,.3)'); gr.addColorStop(.5, 'rgba(255,200,200,.15)'); gr.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = gr; g.fillRect(x, 0, 16, h); }
  g.fillStyle = '#e8b030'; g.fillRect(0, h - 40, w, 24); for (let x = 8; x < w; x += 16) { g.beginPath(); g.arc(x, h - 28, 4, 0, TAU); g.fillStyle = '#9a1a2a'; g.fill(); } });
TX.carve = canTex(512, 128, (g, w, h) => {   // a carved wooden beam: a running vine with lotus buds
  g.fillStyle = '#5a3418'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(240,190,120,.5)'; g.lineWidth = 5; g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, h / 2 + Math.sin(x / 32) * 24); g.stroke();
  for (let x = 16; x < w; x += 64) { g.beginPath(); g.ellipse(x, h / 2 - 24, 8, 14, 0, 0, TAU); g.fillStyle = 'rgba(240,190,120,.5)'; g.fill(); g.beginPath(); g.ellipse(x + 32, h / 2 + 24, 8, 14, 0, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10); grainy(g, w, h, 14, 1251); }, [4, 1]);
TX.cloth = canTex(256, 256, (g, w, h) => { g.fillStyle = '#a82a1e'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8b030'; g.fillRect(0, 20, w, 10); g.fillRect(0, h - 30, w, 10); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(i * 6.4, 0, 2, h); } grainy(g, w, h, 16, 1261); });
// the river's ripples as a normal map (moonlight catches them), and the moon's path laid on the water
TX.waterN = (() => { const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), id = g.createImageData(S, S), R = rng(1271), hgt = new Float32Array(S * S);
  const waves = Array.from({ length: 14 }, () => [R() * 6 + 2, R() * 6 + 2, R() * TAU, .4 + R()]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0; for (const [kx, ky, ph, a] of waves) v += Math.sin((x * Math.round(kx) + y * Math.round(ky)) / S * TAU + ph) * a; hgt[y * S + x] = v; }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = hgt[y * S + (x + 1) % S] - hgt[y * S + (x - 1 + S) % S], dy = hgt[((y + 1) % S) * S + x] - hgt[((y - 1 + S) % S) * S + x], i = (y * S + x) * 4;
    const nx = -dx * .35, ny = -dy * .35, l = Math.hypot(nx, ny, 1); id.data[i] = (nx / l * .5 + .5) * 255; id.data[i + 1] = (ny / l * .5 + .5) * 255; id.data[i + 2] = (1 / l * .5 + .5) * 255; id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0); const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(60, 30); return t; })();
TX.moonPath = canTex(128, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const R = rng(1281); for (let i = 0; i < 260; i++) { const y = R() * h, sp = (y / h), x = w / 2 + (R() - .5) * w * (.25 + .75 * sp); g.fillStyle = `rgba(255,248,225,${.15 + R() * .5})`; g.fillRect(x - 6 - R() * 14, y, 12 + R() * 28, 1.5 + R() * 2); } }, [1, 1], true);

const MATK = {
  mud: M({ map: TX.mud, roughness: .95 }), thatch: M({ map: TX.thatch, roughness: 1, side: T3.DoubleSide }), fringe: M({ map: TX.fringe, alphaTest: .4, side: T3.DoubleSide, roughness: 1 }),
  floor: M({ map: TX.floorM, roughness: .92 }), chatai: M({ map: TX.chatai, roughness: .9 }), wood: M({ map: TX.woodR, roughness: .55 }), palm: M({ map: TX.palm, roughness: .7, side: T3.DoubleSide }),
  brass: M({ map: TX.brass, roughness: .28, metalness: .85 }), clay: M({ map: TX.clay, roughness: .85 }), plaque: M({ map: TX.plaque, roughness: .35, metalness: .5, emissive: 0x3a2a0a, emissiveMap: TX.plaque }), reed: M({ map: TX.reed, roughness: .9 }),
  bamboo: M({ color: 0x9a8050, roughness: .6 }), rope: M({ color: 0x8a7048, roughness: 1 }), ground: M({ map: TX.ground, roughness: 1 }), stone: M({ map: TX.stone, roughness: .85 }),
  sand: M({ map: TX.sand, roughness: .22, metalness: .08 }), gold: M({ map: TX.goldDoor, roughness: .3, metalness: .85 }), silk: M({ map: TX.silk, roughness: .55, side: T3.DoubleSide }), carve: M({ map: TX.carve, roughness: .6 }),
  cloth: M({ map: TX.cloth, roughness: .9 }), boat: M({ map: TX.woodR, color: 0x8a7a6a, roughness: .7 }),
  water: new T3.MeshStandardMaterial({ color: 0x0a1626, roughness: .12, metalness: .55, normalMap: TX.waterN, normalScale: new T3.Vector2(.6, .6) }),
  moonPath: new T3.MeshBasicMaterial({ map: TX.moonPath, transparent: true, blending: T3.AdditiveBlending, depthWrite: false, fog: false, opacity: .8 }),
  flame: new T3.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: .95, blending: T3.AdditiveBlending, depthWrite: false }),
  flameCore: new T3.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: .95, depthWrite: false }),
  ember: new T3.MeshBasicMaterial({ color: 0xff5a1a }), wick: M({ color: 0x1a1410, roughness: 1 }), oil: M({ color: 0x6a4a10, roughness: .1, metalness: .3 }),
};


// ======================= "तीन थैले": A DURBAR, A FOREST, A JAIL OF THREE CELLS =======================
// The durbar at x 0 (the throne at the far end, z -10.6; the ministers on the carpet near z -2); the forest at x 60;
// the jail at x -60 (three cells side by side behind a barred front at z 1, a corridor in front of them to z 3.2).
const COURTG = new T3.Group(); SC.add(COURTG);
const FORG = new T3.Group(); SC.add(FORG);
const JAILG = new T3.Group(); SC.add(JAILG);
const BARSG = new T3.Group(); JAILG.add(BARSG);     // the cells' barred fronts (a foreground over the prisoners)
const FX = 60, JX = -60, DAIS = .9;

// ---- more textures ----
TX.carpet = canTex(256, 512, (g, w, h) => { const R = rng(2001); g.fillStyle = '#8a1a1e'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8b030'; g.fillRect(0, 0, 18, h); g.fillRect(w - 18, 0, 18, h); g.fillStyle = '#1a3a6a'; g.fillRect(22, 0, 8, h); g.fillRect(w - 30, 0, 8, h);
  for (let y = 40; y < h; y += 96) { g.save(); g.translate(w / 2, y); for (let k = 0; k < 8; k++) { g.rotate(TAU / 8); g.beginPath(); g.ellipse(0, -22, 8, 20, 0, 0, TAU); g.fillStyle = 'rgba(232,176,48,.75)'; g.fill(); } g.beginPath(); g.arc(0, 0, 8, 0, TAU); g.fillStyle = '#1a3a6a'; g.fill(); g.restore(); }
  for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(${R() < .5 ? '255,200,160' : '20,0,0'},.07)`; g.fillRect(R() * w, R() * h, 2, 2); } }, [1, 6]);
TX.litter = canTex(512, 512, (g, w, h) => {   // the forest floor: dark loam, fallen leaves of every shade, twigs, a little moss
  const R = rng(2011); g.fillStyle = '#3a2e1e'; g.fillRect(0, 0, w, h); blotches(g, w, h, 40, ['rgba(20,16,10,A)', 'rgba(70,80,30,A)', 'rgba(90,70,40,A)'], 20, 90, .4, 2012);
  for (let i = 0; i < 1400; i++) { g.save(); g.translate(R() * w, R() * h); g.rotate(R() * TAU); const c = [[150, 110, 50], [120, 70, 30], [90, 100, 40], [170, 140, 70], [80, 50, 25]][Math.floor(R() * 5)]; g.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${.5 + R() * .5})`; g.beginPath(); g.ellipse(0, 0, 4 + R() * 7, 2 + R() * 3, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(40,25,10,.4)'; g.lineWidth = .6; g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.stroke(); g.restore(); }
  for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(60,40,20,.6)'; g.lineWidth = 1.5; g.beginPath(); const x = R() * w, y = R() * h, a = R() * TAU, l = 10 + R() * 30; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  grainy(g, w, h, 20, 2013); }, [20, 20]);
TX.rockT = canTex(256, 256, (g, w, h) => { g.fillStyle = '#7a746a'; g.fillRect(0, 0, w, h); blotches(g, w, h, 40, ['rgba(40,38,34,A)', 'rgba(170,165,150,A)', 'rgba(70,90,50,A)'], 10, 60, .4, 2021); grainy(g, w, h, 26, 2022); });
TX.jailStone = canTex(512, 512, (g, w, h) => {   // rough-cut granite blocks, dark mortar, damp streaks, soot near the top
  const R = rng(2031); g.fillStyle = '#5a5650'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 64) for (let x = -((y / 64) % 2) * 48; x < w; x += 96) { const v = 70 + R() * 40; g.fillStyle = `rgb(${v + 10},${v + 6},${v})`; g.fillRect(x + 3, y + 3, 90, 58); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x + 3, y + 3, 90, 6); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + 3, y + 55, 90, 6); }
  blotches(g, w, h, 40, ['rgba(20,24,20,A)', 'rgba(60,70,50,A)'], 15, 90, .3, 2032);
  for (let i = 0; i < 12; i++) { const x = R() * w, gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(10,10,10,.35)'); gr.addColorStop(1, 'rgba(10,10,10,0)'); g.fillStyle = gr; g.fillRect(x, 0, 4 + R() * 10, h * (.3 + R() * .6)); }
  grainy(g, w, h, 24, 2033); }, [1, 1]);
TX.straw = canTex(256, 256, (g, w, h) => { const R = rng(2041); g.fillStyle = '#8a7040'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(${200 + R() * 40},${170 + R() * 40},${90 + R() * 30},.7)`; g.lineWidth = 1.2; g.beginPath(); const x = R() * w, y = R() * h, a = R() * TAU, l = 8 + R() * 22; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });
TX.fruitM = canTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w * .4, h * .35, 4, w * .5, h * .5, w * .7); gr.addColorStop(0, '#ffe060'); gr.addColorStop(.6, '#f2a020'); gr.addColorStop(1, '#c85a1a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(90,40,10,.25)'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1.2, 0, TAU); g.fill(); } });
TX.rotten = canTex(128, 128, (g, w, h) => { const R = rng(2051); g.fillStyle = '#6a5a2a'; g.fillRect(0, 0, w, h); blotches(g, w, h, 14, ['rgba(40,30,10,A)', 'rgba(90,110,40,A)', 'rgba(20,20,10,A)'], 8, 30, .7, 2052); });

const MATT = {
  carpet: M({ map: TX.carpet, roughness: .95 }), litter: M({ map: TX.litter, roughness: 1 }), rock: M({ map: TX.rockT, roughness: .9 }), jail: M({ map: TX.jailStone, roughness: .92 }),
  straw: M({ map: TX.straw, roughness: 1 }), iron: M({ color: 0x2a2826, roughness: .5, metalness: .7 }), mango: M({ map: TX.fruitM, roughness: .45 }), guava: M({ color: 0x9ac84a, roughness: .55 }),
  rotten: M({ map: TX.rotten, roughness: .8 }), dryleaf: M({ color: 0x8a6a3a, roughness: 1 }), fern: M({ map: TX.leafCard, color: 0x6a9a4a, alphaTest: .42, side: T3.DoubleSide, roughness: .7 }),
  cushion: M({ color: 0x8a1a2a, roughness: .7 }), velvet: M({ color: 0x2a1a4a, roughness: .8 }), sack: M({ color: 0x9a7a4a, roughness: 1 }),
};

// ---- cartoon materials for the forest and the jail: three-band toon shading, saturated colours ----
const TOON3 = (() => { const t = new T3.DataTexture(new Uint8Array([110, 185, 255]), 3, 1, T3.RedFormat); t.minFilter = t.magFilter = T3.NearestFilter; t.needsUpdate = true; return t; })();
const TM = (o) => new T3.MeshToonMaterial(Object.assign({ gradientMap: TOON3 }, o));
TX.grass = canTex(512, 512, (g, w, h) => { const R = rng(3001); g.fillStyle = '#5cc84a'; g.fillRect(0, 0, w, h); blotches(g, w, h, 40, ['rgba(70,170,50,A)', 'rgba(140,220,90,A)'], 30, 110, .5, 3002);
  for (let i = 0; i < 2200; i++) { const x = R() * w, y = R() * h; g.strokeStyle = R() < .5 ? 'rgba(40,140,40,.55)' : 'rgba(170,235,110,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (R() - .5) * 6, y - 6, x + (R() - .5) * 8, y - 10 - R() * 8); g.stroke(); }
  for (let i = 0; i < 90; i++) { const x = R() * w, y = R() * h, c = ['#ffffff', '#ffd84a', '#ff7ab0', '#c8a0ff'][Math.floor(R() * 4)]; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 3, y + Math.sin(k * 1.26) * 3, 2.4, 0, TAU); g.fillStyle = c; g.fill(); } g.beginPath(); g.arc(x, y, 1.8, 0, TAU); g.fillStyle = '#f2a020'; g.fill(); } }, [16, 16]);
TX.toonStone = canTex(512, 512, (g, w, h) => { const R = rng(3011); g.fillStyle = '#4a4a62'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 64) for (let x = -((y / 64) % 2) * 48; x < w; x += 96) { const v = R() * 18; g.fillStyle = `rgb(${128 + v},${130 + v},${158 + v})`; g.beginPath(); g.roundRect(x + 4, y + 4, 88, 56, 12); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.roundRect(x + 8, y + 7, 80, 12, 6); g.fill();
    if (R() < .15) { g.strokeStyle = 'rgba(60,60,80,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 20 + R() * 40, y + 8); g.lineTo(x + 30 + R() * 40, y + 30); g.lineTo(x + 25 + R() * 40, y + 52); g.stroke(); }
    if (R() < .12) { g.fillStyle = '#5ab84a'; g.beginPath(); g.ellipse(x + 10 + R() * 70, y + 58, 14, 5, 0, 0, TAU); g.fill(); } } });
const MATF = {
  grass: TM({ map: TX.grass }), leaf1: TM({ color: 0x3cb84a }), leaf2: TM({ color: 0x2a9a3e }), leaf3: TM({ color: 0x7ad85a }), card: TM({ map: TX.leafCard, color: 0x9af07a, alphaTest: .42, side: T3.DoubleSide }),
  bark: TM({ color: 0x9a6232 }), fern: TM({ map: TX.leafCard, color: 0x6ae05a, alphaTest: .42, side: T3.DoubleSide }), rock: TM({ color: 0x5e6474 }), dry: new T3.MeshLambertMaterial({ color: 0x7a6a50 }),
  mango: TM({ color: 0xffa21a, emissive: 0x5a2a00 }), guava: TM({ color: 0xb8ec4a, emissive: 0x1a3a00 }), rotten: new T3.MeshLambertMaterial({ color: 0x5e5646 }),
  flower: [0xff6aa8, 0xffd84a, 0xffffff, 0xb890ff, 0xff8a3a].map(c => TM({ color: c })),
};
const MATJ = { stone: TM({ map: TX.toonStone }), iron: TM({ color: 0x2a2a3c }), straw: TM({ color: 0xe8c050 }), pot: TM({ color: 0xd8703a }) };
plane(120, 120, MATF.grass, FX, 0, 0, FORG, { rx: -Math.PI / 2 });
function fruitTree(x, z, s, seed, fruitMat, nFruit) {   // a broad tree: a curving trunk, limbs, leaf masses, fruit hanging low enough to reach
  taper([[x, 0, z], [x + .15 * s, 1.4 * s, z + .05], [x - .1 * s, 2.6 * s, z], [x + .1 * s, 3.4 * s, z]], .3 * s, .14 * s, MATF.bark, FORG, { knot: .2, seed });
  for (const [dx, dz, h] of [[-1.6, .5, 3.9], [1.5, -.7, 4.1], [-.3, -1.5, 4.4], [.8, 1.3, 3.7]]) taper([[x, 2.4 * s, z], [x + dx * .5 * s, (h - .5) * s, z + dz * .5 * s], [x + dx * s, h * s, z + dz * s]], .12 * s, .04 * s, MATF.bark, FORG, { seed: seed + dx });
  const R = rng(seed); for (let i = 0; i < 11; i++) { const a = R() * TAU, r = R() * 1.8 * s; blob((.9 + R() * .7) * s, [MATF.leaf1, MATF.leaf2, MATF.leaf3][Math.floor(R() * 3)], x + Math.cos(a) * r, (3.9 + R() * 1.2) * s, z + Math.sin(a) * r, FORG, { seed: seed * 7 + i, sy: .7, amp: .3 }); }
  for (let i = 0; i < 26; i++) { const a = R() * TAU, r = (1.8 + R()) * s; const c = plane(.8 * s, .8 * s, MATF.card, x + Math.cos(a) * r, (3.4 + R() * 1.8) * s, z + Math.sin(a) * r, FORG, { ry: R() * TAU }); c.rotation.x = (R() - .5) * .8; }
  const F = []; for (let i = 0; i < nFruit; i++) { const a = R() * TAU, r = (.5 + R() * 1.3) * s, fy = (3.35 + R() * .7) * s, fx = x + Math.cos(a) * r, fz = z + Math.sin(a) * r;
    rodBetween([fx, fy + .25, fz], [fx, fy + .06, fz], .006, MAT.stem, FORG); F.push(blob(.07, fruitMat, fx, fy, fz, FORG, { seed: seed + i, amp: .08, sy: 1.25 })); } return F; }
// ======================= THE JUNGLE AND THE HERMIT'S ASHRAM (x 60) =======================
// The clearing's centre is (FX, 0, 0): the kutiya behind (z -4.2), the vegetable beds to the right, the well behind them,
// the campfire in front (z 2.6), the thick bushes the stranger stumbles out of at the right edge (x FX+6.5, z 3).
// The path comes in from the west (x FX-24 → FX-6). Everything is toon-shaded and saturated.
const FENCEG = new T3.Group(); FORG.add(FENCEG); const FIREG = new T3.Group(); FORG.add(FIREG); const BUSHG = new T3.Group(); FORG.add(BUSHG);
const MATA = { mud: TM({ map: TX.mud }), thatch: TM({ map: TX.thatch, side: T3.DoubleSide }), wood: TM({ color: 0x8a5a30 }), bamboo: TM({ color: 0xc8a860 }), soil: TM({ color: 0x7a4a2a }),
  pumpkin: TM({ color: 0xff8a1a, emissive: 0x3a1600 }), veg: TM({ color: 0x4ac04a }), stone: TM({ color: 0x8a8e9e }), saffron: TM({ color: 0xf08a1a, side: T3.DoubleSide }), clay: TM({ color: 0xc8643a }),
  dark: new T3.MeshBasicMaterial({ color: 0x1a120c }), log: TM({ color: 0x6a4024 }), water: TM({ color: 0x3a7ad0 }), ember: new T3.MeshBasicMaterial({ color: 0xff6a1a }) };
const C0 = [FX, 0, 0];
// the kutiya: mud walls on a plinth, a thatched gable roof, a dark doorway, a little thatched veranda on bamboo posts
{ const hx = FX - 3.2, hz = -4.4, w = 3.2, d = 2.6, h = 2.0;
  rb(w + .6, .25, d + .6, .06, MATA.mud, hx, 0, hz, FORG);
  for (const [x0, x1] of [[-w / 2, -.45], [.45, w / 2]]) rb(x1 - x0, h, .2, .04, MATA.mud, hx + (x0 + x1) / 2, .25, hz + d / 2, FORG);
  rb(.9, h - 1.65, .2, .04, MATA.mud, hx, .25 + 1.65, hz + d / 2, FORG); plane(.9, 1.65, MATA.dark, hx, .25 + .825, hz + d / 2 - .05, FORG);
  rb(w, h, .2, .04, MATA.mud, hx, .25, hz - d / 2, FORG); for (const sx of [-1, 1]) rb(.2, h, d, .04, MATA.mud, hx + sx * w / 2, .25, hz, FORG);
  for (const sz of [-1, 1]) { const g = rboxGeo(w + 1.0, .18, 1.95, .05, 2); g.translate(0, 0, sz * .975); put(g, MATA.thatch, hx, h + 1.25, hz, FORG, { rx: sz * .62 }); }
  for (const sx of [-1, 1]) { const s = new T3.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, 1.0); s.closePath(); const g = new T3.ExtrudeGeometry(s, { depth: .2, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(hx + sx * w / 2 - .1, h + .25, hz); put(g, MATA.mud, 0, 0, 0, FORG); }
  for (const x of [-1.2, 1.2]) rodBetween([hx + x, 0, hz + d / 2 + 1.0], [hx + x, 1.75, hz + d / 2 + 1.0], .05, MATA.bamboo, FORG);
  const g = rboxGeo(3.2, .12, 1.4, .04, 2); put(g, MATA.thatch, hx, 1.75, hz + d / 2 + .45, FORG, { rx: -.28 });
  for (let i = 0; i < 3; i++) lathe([[0, 0], [.12, 0], [.17, .12], [.15, .26], [.07, .32], [0, .32]], MATA.clay, hx - 1.3 + i * .32, .25, hz + d / 2 + .3, FORG);
  rodBetween([hx + 1.3, .25, hz + d / 2 + .25], [hx + 1.45, 1.3, hz + d / 2 + .2], .02, MATA.bamboo, FORG); blob(.18, TM({ color: 0xc8b070 }), hx + 1.45, 1.3, hz + d / 2 + .2, FORG, { seed: 4001, amp: .2, sy: 1.4 }); }
// the tulsi chaura, the clothesline with a saffron cloth drying, a big banyan with hanging roots
rb(.7, .75, .7, .08, MATA.mud, FX - .7, 0, -3.0, FORG); blob(.34, MATF.leaf3, FX - .7, 1.05, -3.0, FORG, { seed: 4011, amp: .45, sy: 1.3 }); lathe([[0, 0], [.06, 0], [.07, .04], [0, .05]], MATA.clay, FX - .45, .75, -2.62, FORG);
for (const x of [-6.0, -3.6]) rodBetween([FX + x, 0, -6.4], [FX + x, 1.9, -6.4], .035, MATA.bamboo, FORG); wire([FX - 6, 1.85, -6.4], [FX - 3.6, 1.85, -6.4], .12, FORG, .006);
{ const g = new T3.PlaneGeometry(1.1, 1.0, 6, 6); const p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 4) * .04); g.computeVertexNormals(); put(g, MATA.saffron, FX - 4.8, 1.3, -6.4, FORG); }
taper([[FX - 8.5, 0, -1], [FX - 8.4, 2.5, -1.1], [FX - 8.6, 4.6, -1]], .75, .4, MATF.bark, FORG, { knot: .25, seed: 4021 });
for (const [dx, dz, hh] of [[-2.5, 1, 5.5], [2.4, -.5, 5.8], [0, -2.4, 6.2], [1.2, 2.2, 5.4]]) taper([[FX - 8.5, 4.0, -1], [FX - 8.5 + dx * .5, hh - .8, -1 + dz * .5], [FX - 8.5 + dx, hh, -1 + dz]], .3, .1, MATF.bark, FORG, { seed: 4022 + dx });
{ const R = rng(4031); for (let i = 0; i < 16; i++) { const a = R() * TAU, r = R() * 3.2; blob(1.2 + R() * .9, [MATF.leaf1, MATF.leaf2, MATF.leaf3][i % 3], FX - 8.5 + Math.cos(a) * r, 5.8 + R() * 1.6, -1 + Math.sin(a) * r, FORG, { seed: 4032 + i, sy: .7, amp: .3 }); }
  for (let i = 0; i < 9; i++) { const x = FX - 10.5 + R() * 4, z = -3.6 + R() * 1.9; rodBetween([x, 4.6 + R(), z], [x, 0, z], .025, MATF.bark, FORG); } }
// the vegetable beds: raised earth rows, leafy plants, pumpkins, a bamboo trellis with a bottle-gourd vine
for (let r = 0; r < 4; r++) { const z = -1.5 + r * .85; rb(3.2, .18, .5, .1, MATA.soil, FX + 2.2, 0, z, FORG); const R = rng(4100 + r);
  for (let i = 0; i < 7; i++) blob(.13 + R() * .07, R() < .5 ? MATA.veg : MATF.leaf3, FX + .8 + i * .45, .3, z, FORG, { seed: 4110 + r * 10 + i, amp: .45, sy: .9 });
  if (r % 2) for (let i = 0; i < 3; i++) blob(.16, MATA.pumpkin, FX + 1.1 + i * 1.0, .28, z + .12, FORG, { seed: 4150 + r * 5 + i, amp: .12, sy: .75 }); }
for (const x of [FX + .7, FX + 3.7]) rodBetween([x, 0, -2.2], [x, 1.7, -2.2], .03, MATA.bamboo, FORG); rodBetween([FX + .7, 1.6, -2.2], [FX + 3.7, 1.6, -2.2], .025, MATA.bamboo, FORG);
{ const R = rng(4170); for (let i = 0; i < 16; i++) blob(.12 + R() * .08, MATF.leaf1, FX + .8 + R() * 2.9, .4 + R() * 1.2, -2.2, FORG, { seed: 4171 + i, amp: .4 }); for (let i = 0; i < 4; i++) blob(.07, TM({ color: 0xc8e070 }), FX + 1 + i * .7, 1.1, -2.15, FORG, { seed: 4190 + i, sy: 2.2, amp: .1 }); }
for (let i = 0; i < 12; i++) { const x = FX + .4 + i * .32; rodBetween([x, 0, 1.75], [x, .75, 1.75], .02, MATA.bamboo, FENCEG); } rodBetween([FX + .4, .55, 1.75], [FX + 4.0, .55, 1.75], .018, MATA.bamboo, FENCEG); rodBetween([FX + .4, .3, 1.75], [FX + 4.0, .3, 1.75], .018, MATA.bamboo, FENCEG);
// the well: a ring of stone, a wooden frame and pulley, a rope, a bucket
lathe([[.7, 0], [.85, 0], [.85, .75], [.7, .75]], MATA.stone, FX + 5.3, 0, -3.2, FORG, { seg: 28 }); put(new T3.CircleGeometry(.7, 24).rotateX(-Math.PI / 2), MATA.water, FX + 5.3, .5, -3.2, FORG);
for (const sx of [-1, 1]) rb(.12, 1.9, .12, .03, MATA.wood, FX + 5.3 + sx * .78, 0, -3.2, FORG); rb(1.8, .12, .14, .03, MATA.wood, FX + 5.3, 1.9, -3.2, FORG); cyl(.12, .12, .2, MATA.wood, FX + 5.2, 1.75, -3.2, FORG, { rz: Math.PI / 2 });
rodBetween([FX + 5.3, 1.75, -3.2], [FX + 5.3, .95, -3.2], .01, MATK.rope, FORG); lathe([[0, 0], [.1, 0], [.13, .18], [0, .18]], MATK.brass, FX + 5.3, .78, -3.2, FORG);
// the campfire: a ring of stones, crossed logs, a flame that lights the night; two log seats
for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; blob(.12, MATA.stone, FX - .8 + Math.cos(a) * .45, .06, 2.6 + Math.sin(a) * .45, FIREG, { seed: 4200 + i, amp: .3, sy: .7 }); }
for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI; rodBetween([FX - .8 + Math.cos(a) * .36, .05, 2.6 + Math.sin(a) * .36], [FX - .8 - Math.cos(a) * .36, .18, 2.6 - Math.sin(a) * .36], .05, MATA.log, FIREG); }
const FIRE = new T3.Group(); FIRE.position.set(FX - .8, .15, 2.6); FIREG.add(FIRE);
const FLAMES = [0, 1, 2, 3, 4].map(i => { const m = lathe([[0, 0], [.12, .05], [.13, .18], [.07, .4], [0, .6]], new T3.MeshBasicMaterial({ color: [0xff5a10, 0xff8a20, 0xffb030, 0xff7018, 0xffd060][i], transparent: true, opacity: .9, blending: T3.AdditiveBlending, depthWrite: false }), Math.cos(i * 1.3) * .1, 0, Math.sin(i * 1.3) * .1, FIRE, { seg: 10, cast: false }); return m; });
const FIREGLOW = glowSprite(0xff8a30, 2.6, FIRE, 0, .4, 0, .8);
const FIREL = new T3.PointLight(0xff9a40, 0, 14, 1.5); FIREL.position.set(0, .7, 0); FIRE.add(FIREL); LIGHTS.push(FIREL); FIREL.castShadow = true; FIREL.shadow.mapSize.set(1024, 1024); FIREL.shadow.bias = -.003;
for (const [x, z, ry] of [[FX - 2.4, 2.3, .3], [FX + .8, 3.3, -.4], [FX - .9, 4.0, 1.4]]) cyl(.18, .18, 1.2, MATA.log, x - .6 * Math.cos(ry), .18, z + .6 * Math.sin(ry), FORG, { rz: Math.PI / 2, ry });
lathe([[0, 0], [.07, 0], [.1, .08], [.08, .16], [.04, .2], [.05, .23], [0, .23]], MATK.brass, FX - 1.6, 0, 3.3, FORG);   // the lota
// the thick bushes at the right edge (the stranger stumbles out of them) — drawn over him as he comes through
const CLEAR = [[FX + 8.2, -.6, 2.3], [FX + 6.7, -.6, 1.4], [FX - 8.5, -1, 2.9], [FX + 2.6, -8.6, 2.6], [FX - 12.2, -7.4, 2.6], [FX - 6.0, -2.2, 1.6], [FX + 5.0, -1.8, 1.5], [FX - 6.6, 1.2, 1.4], [FX - 11.0, 5.5, 1.8], [FX + .8, -5.6, 1.6], [FX + 4.3, -5.1, 1.0]];
const clearAt = (x, z) => CLEAR.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);
// a ring of trees round the clearing, and the jungle path in from the west, lined with trees and flowers
for (let i = 0; i < 30; i++) { const R = rng(4400 + i), ang = i / 30 * TAU, r = 13 + R() * 6, x = FX + Math.cos(ang) * r, z = Math.sin(ang) * r * .85; if (x < FX - 8 && Math.abs(z - 4.5) < 3) continue; fruitTree(x, z, .9 + R() * .5, 4450 + i, R() < .5 ? MATF.mango : MATF.guava, 5); }
for (let i = 0; i < 16; i++) { const R = rng(4500 + i), x = FX - 34 + i * 2.0, sz = i % 2 ? 1 : -1, z = 5.5 + sz * (2.6 + R() * 1.5); fruitTree(x, z, .8 + R() * .4, 4550 + i, MATF.guava, 3); }
for (let i = 0; i < 26; i++) { const R = rng(4600 + i), x = FX - 40 + R() * 70, z = -20 - R() * 14; taper([[x, 0, z], [x, 7 + R() * 4, z]], .4, .15, MATF.bark, FORG); blob(3 + R() * 2, [MATF.leaf1, MATF.leaf2, MATF.leaf3][i % 3], x, 7 + R() * 3, z, FORG, { seed: 4650 + i, amp: .3, sy: .75 }); }
{ const R = rng(4700); for (let i = 0; i < 90; i++) { const x = FX - 30 + R() * 46, z = -12 + R() * 24; if (clearAt(x, z) || Math.hypot(x - FX + .5, z - .5) < 5.5 || (x < FX - 5 && Math.abs(z - 5.5) < 1.2)) continue; blob(.35 + R() * .6, [MATF.leaf1, MATF.leaf2, MATF.leaf3][i % 3], x, .1, z, FORG, { seed: 4701 + i, amp: .45, sy: .7 }); }
  for (let i = 0; i < 160; i++) { const x = FX - 30 + R() * 46, z = -12 + R() * 24; if (clearAt(x, z) || Math.hypot(x - FX + .5, z - .5) < 4.5) continue; blob(.05 + R() * .04, MATF.flower[i % 5], x, .1, z, FORG, { seed: 4800 + i, amp: .2, sy: .6 }); }
  for (let i = 0; i < 80; i++) { const x = FX - 28 + R() * 42, z = -11 + R() * 22; if (clearAt(x, z) || Math.hypot(x - FX + .5, z - .5) < 5) continue; const c = plane(.9, .9, MATF.fern, x, .4, z, FORG, { ry: R() * TAU }); c.rotation.x = -.3; }
  for (let i = 0; i < 24; i++) { const x = FX - 26 + R() * 40, z = -9 + R() * 18; if (!clearAt(x, z)) blob(.12 + R() * .25, MATF.rock, x, .02, z, FORG, { seed: 4900 + i, amp: .3, sy: .6 }); } }
plane(30, 2.2, TM({ color: 0xc8a870 }), FX - 20, .01, 5.5, FORG, { rx: -Math.PI / 2 });   // the path's worn earth

// ---- the horizon: rings of jungle all the way out, green hills behind them, blue mountains in the haze; cartoon clouds overhead ----
const FARG = new T3.Group(); FORG.add(FARG);
{ const R = rng(5001), LV = [TM({ color: 0x2e9a3e }), TM({ color: 0x3aa84a }), TM({ color: 0x2a8a48 }), TM({ color: 0x48b050 })], TR = TM({ color: 0x6a4428 });
  for (const [r0, n, s0] of [[24, 46, 1.0], [34, 56, 1.25], [46, 64, 1.5], [60, 70, 1.8]]) for (let i = 0; i < n; i++) {
    const a = i / n * TAU + R() * .08, r = r0 + R() * 6, x = FX + Math.cos(a) * r, z = Math.sin(a) * r; if (r0 < 30 && x < FX - 18 && Math.abs(z - 5.5) < 4) continue;
    const h = (5 + R() * 4) * s0; cyl(.35 * s0, .25 * s0, h * .7, TR, x, 0, z, FARG, { seg: 7, cast: false });
    for (let k = 0; k < 3; k++) blob((1.8 + R() * 1.4) * s0, LV[(i + k) % 4], x + (R() - .5) * 2.2 * s0, h * (.75 + k * .12), z + (R() - .5) * 2.2 * s0, FARG, { seed: 5010 + i * 3 + k, amp: .3, sy: .8, det: 2, cast: false }); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = 95 + R() * 20; blob(26 + R() * 14, TM({ color: [0x4a9a58, 0x5aa868, 0x3e8a50][i % 3] }), FX + Math.cos(a) * r, -8, Math.sin(a) * r, FARG, { seed: 5300 + i, amp: .25, sy: .45, det: 2, cast: false }); }
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + .1, r = 170 + R() * 30, h = 40 + R() * 35; const m = new T3.Mesh(new T3.ConeGeometry(30 + R() * 20, h, 5), new T3.MeshBasicMaterial({ color: 0x7a9ac8, fog: true })); m.position.set(FX + Math.cos(a) * r, h / 2 - 6, Math.sin(a) * r); m.rotation.y = R() * TAU; FARG.add(m); } }
TX.cloud = canTex(512, 256, (g, w, h) => { g.clearRect(0, 0, w, h); const R = rng(5501); const puffs = Array.from({ length: 9 }, (_, i) => [w * (.15 + i * .088) + (R() - .5) * 20, h * (.55 - Math.sin(i / 8 * Math.PI) * .22), 38 + Math.sin(i / 8 * Math.PI) * 50 + R() * 16]);
  for (const [x, y, r] of puffs) { const gr = g.createRadialGradient(x, y - r * .3, r * .1, x, y, r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.75, '#f4f6ff'); gr.addColorStop(1, '#dde4f4'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  g.globalCompositeOperation = 'source-atop'; const sh = g.createLinearGradient(0, h * .45, 0, h); sh.addColorStop(0, 'rgba(160,175,210,0)'); sh.addColorStop(1, 'rgba(150,165,205,.55)'); g.fillStyle = sh; g.fillRect(0, 0, w, h); }, [1, 1]);
const CLOUDS = []; { const R = rng(5601); for (let i = 0; i < 22; i++) { const a = R() * TAU, r = 90 + R() * 80, sp = new T3.Sprite(new T3.SpriteMaterial({ map: TX.cloud, transparent: true, fog: false, depthWrite: false })); const sc = 30 + R() * 34; sp.scale.set(sc, sc * .5, 1); sp.position.set(FX + Math.cos(a) * r, 30 + R() * 34, Math.sin(a) * r); sp.userData.v = .5 + R(); FORG.add(sp); CLOUDS.push(sp); } }
const SUNRISE = glowSprite(0xffe0a0, 30, FORG, FX + 40, 6, -90, 0); const SUNRISE2 = glowSprite(0xffa860, 90, FORG, FX + 40, 4, -92, 0);

// ======================= "नमक और झील": THE ASHRAM, FILLED (in the clearing at FX) =======================
// The banyan (FX-8.5, -1) gets a round stone chabutra where the guru sits, facing +z. A small stone shrine at (FX+8.2, -.6) faces west;
// Mohan sits before it for the puja. A bamboo gate with a marigold toran stands on the path (FX-7, 5.5). Two more kutiyas, pots, a charpai.
const TM_MARI = TM({ color: 0xffa020, emissive: 0x4a1e00 }), TM_MARI2 = TM({ color: 0xffd23a, emissive: 0x3a2a00 });
const MATN = { stone: TM({ map: TX.toonStone, color: 0xe8e0d0 }), sand: TM({ color: 0xe8d2a0 }), saffron: TM({ color: 0xff7a1a, side: T3.DoubleSide }), red: TM({ color: 0xc8302a, side: T3.DoubleSide }),
  brass: TM({ color: 0xf2b83a, emissive: 0x3a2400 }), white: TM({ color: 0xf6f2e6 }), leafG: TM({ color: 0x3aa84a, side: T3.DoubleSide }), rope: TM({ color: 0xc8a870 }) };
// the chabutra round the banyan: two stone rings, a smooth top; a mat on it where the guru sits
{ const bx = FX - 8.5, bz = -1;
  lathe([[0, 0], [2.35, 0], [2.35, .28], [2.2, .3], [0, .3]], MATN.stone, bx, 0, bz, FORG, { seg: 40 });
  lathe([[0, 0], [1.95, 0], [1.95, .17], [1.85, .19], [0, .19]], MATN.sand, bx, .29, bz, FORG, { seg: 40 });
  const mat = rb(1.1, .03, .8, .02, TM({ color: 0x9a3a2a }), bx + .9, .48, bz + 1.15, FORG); mat.rotation.y = -.35;
  for (let i = 0; i < 7; i++) { const a = Math.PI * (.15 + i * .11); lathe([[0, 0], [.035, 0], [.05, .03], [.03, .05], [0, .05]], MATK.clay, bx + Math.cos(a) * 2.05, .3, bz + Math.sin(a) * 2.05, FORG, { seg: 10 }); }   // little clay diyas on the rim
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; wire([bx + Math.cos(a) * .8, 2.2, bz + Math.sin(a) * .8], [bx + Math.cos(a + .8) * .8, 2.2, bz + Math.sin(a + .8) * .8], .1, FORG, .02); }   // sacred threads round the trunk
  put(new T3.TorusGeometry(.82, .05, 8, 28).rotateX(Math.PI / 2), MATN.red, bx, 1.6, bz, FORG); put(new T3.TorusGeometry(.8, .04, 8, 28).rotateX(Math.PI / 2), TM_MARI, bx, 1.45, bz, FORG); }
// the shrine: a plinth, three walls, a curved shikhara, a kalash and a saffron flag; a bell; a Shiva-linga inside with a diya
const SHRINE = [FX + 8.2, 0, -.6];
{ const G = new T3.Group(); G.position.set(SHRINE[0], 0, SHRINE[2]); G.rotation.y = -Math.PI / 2; FORG.add(G);   // its front (local +z) faces west (-x)
  rb(2.0, .35, 2.0, .05, MATN.stone, 0, 0, 0, G); rb(1.6, .12, .6, .03, MATN.stone, 0, 0, 1.2, G);
  rb(1.5, 1.35, .16, .04, MATN.sand, 0, .35, -.65, G); for (const sx of [-1, 1]) rb(.16, 1.35, 1.3, .04, MATN.sand, sx * .67, .35, 0, G);
  rb(1.7, .14, 1.6, .04, MATN.stone, 0, 1.7, 0, G);
  lathe([[0, 0], [.82, 0], [.78, .2], [.66, .6], [.48, 1.0], [.28, 1.3], [.1, 1.45], [0, 1.5]], TM({ color: 0xf0e2c0 }), 0, 1.84, 0, G, { seg: 8 });
  lathe([[0, 0], [.12, 0], [.14, .08], [.08, .16], [.1, .2], [0, .26]], MATN.brass, 0, 3.32, 0, G, { seg: 14 });
  rodBetween([0, 3.3, 0], [0, 4.3, 0], .015, MATA.wood, G); { const g = new T3.PlaneGeometry(.6, .34, 6, 2); const p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 6) * .04); g.translate(.3, 0, 0); g.computeVertexNormals(); put(g, MATN.saffron, 0, 4.1, 0, G, { cast: false }); }
  lathe([[0, 0], [.2, 0], [.2, .06], [.08, .1], [.08, .22], [0, .3]], TM({ color: 0x3a3a4a }), 0, .35, -.25, G);   // the linga on its yoni
  put(new T3.TorusGeometry(.09, .025, 8, 16).rotateX(Math.PI / 2), TM_MARI, 0, .48, -.25, G);
  for (const sx of [-1, 1]) put(new T3.TorusGeometry(.12, .035, 8, 18), TM_MARI, sx * .67, 1.3, .66, G);
  wire([-.75, 1.62, .7], [.75, 1.62, .7], .18, G, .04);   // a toran of leaves over the door
  { for (let i = 0; i < 9; i++) { const x = -.6 + i * .15; blob(.05, i % 2 ? TM_MARI : MATN.leafG, x, 1.5 - Math.sin(i / 8 * Math.PI) * .16, .72, G, { seed: 7100 + i, sy: 1.6, amp: .2 }); } }
  rodBetween([.5, 1.68, .75], [.5, 1.42, .75], .006, MATK.rope, G); lathe([[0, 0], [.07, 0], [.06, .05], [.03, .12], [0, .13]], MATN.brass, .5, 1.3, .75, G, { seg: 12 });   // the bell
  lathe([[0, 0], [.06, 0], [.07, .025], [0, .03]], MATK.clay, -.2, .35, .3, G, { seg: 10 }); }
const SHRINEDIYA = glowSprite(0xffb040, .55, FORG, SHRINE[0] - .3, .46, SHRINE[2] - .2, .9);
lathe([[0, 0], [.12, 0], [.15, .2], [.13, .22], [0, .22]], MATK.brass, FX + 5.75, 0, -1.5, FORG, { seg: 18 });   // Mohan's bucket
const SHRINEL = pointL(0xffb060, 0, 5, 1.6, SHRINE[0] - .4, .7, SHRINE[2] + .2, FORG);
// the gate on the path in: two bamboo posts, a crossbar, a marigold toran, a painted board (no text)
{ const gx = FX - 11.0, z0 = 4.1, z1 = 6.9;
  for (const z of [z0, z1]) { rodBetween([gx, 0, z], [gx, 2.7, z], .07, MATA.bamboo, FORG); blob(.1, MATA.bamboo, gx, 2.72, z, FORG, { seed: 7200 + z, amp: .2 }); }
  rodBetween([gx, 2.45, z0 - .3], [gx, 2.45, z1 + .3], .06, MATA.bamboo, FORG); rodBetween([gx, 2.2, z0], [gx, 2.2, z1], .04, MATA.bamboo, FORG);
  for (let i = 0; i < 15; i++) { const z = z0 + .1 + i * (z1 - z0 - .2) / 14, y = 2.2 - Math.sin(i / 14 * Math.PI) * .32; rodBetween([gx, 2.2, z], [gx, y - .12, z], .006, MATK.rope, FORG); for (let k = 0; k < 3; k++) blob(.045, (i + k) % 2 ? TM_MARI : TM_MARI2, gx, y - k * .07, z, FORG, { seed: 7300 + i * 3 + k, amp: .25, cast: false }); } }
// two more kutiyas behind, a charpai, clay pots in a row, a stack of firewood, a broom leaning
function kutiya(hx, hz, ry, sd) { const G = new T3.Group(); G.position.set(hx, 0, hz); G.rotation.y = ry; FORG.add(G); const w = 2.8, d = 2.4, h = 1.9;
  rb(w + .5, .22, d + .5, .06, MATA.mud, 0, 0, 0, G);
  for (const [x0, x1] of [[-w / 2, -.4], [.4, w / 2]]) rb(x1 - x0, h, .2, .04, MATA.mud, (x0 + x1) / 2, .22, d / 2, G);
  rb(.8, h - 1.6, .2, .04, MATA.mud, 0, .22 + 1.6, d / 2, G); plane(.8, 1.6, MATA.dark, 0, .22 + .8, d / 2 - .05, G);
  rb(w, h, .2, .04, MATA.mud, 0, .22, -d / 2, G); for (const sx of [-1, 1]) rb(.2, h, d, .04, MATA.mud, sx * w / 2, .22, 0, G);
  for (const sz of [-1, 1]) { const g = rboxGeo(w + .9, .18, 1.85, .05, 2); g.translate(0, 0, sz * .92); put(g, MATA.thatch, 0, h + 1.15, 0, G, { rx: sz * .62 }); }
  for (const sx of [-1, 1]) { const s = new T3.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, .95); s.closePath(); const g = new T3.ExtrudeGeometry(s, { depth: .2, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(sx * w / 2 - .1, h + .22, 0); put(g, MATA.mud, 0, 0, 0, G); }
  for (let i = 0; i < 6; i++) { const a = i / 5; blob(.06, MATN.white, -w / 2 + .2 + a * (w - .4), .35, d / 2 + .11, G, { seed: sd + i, amp: .1, sy: .3, cast: false }); }   // white mandana dots on the geru band
  rb(w, .3, .02, .01, TM({ color: 0xa8482a }), 0, .22, d / 2 + .1, G);
  return G; }
kutiya(FX + 2.6, -8.6, .15, 7400); kutiya(FX - 12.2, -7.4, .5, 7410);
{ const cx = FX - 6.0, cz = -2.2;   // a charpai by the first kutiya
  for (const [dx, dz] of [[-.9, -.4], [.9, -.4], [-.9, .4], [.9, .4]]) cyl(.04, .05, .42, MATA.wood, cx + dx, 0, cz + dz, FORG, { seg: 8 });
  for (const sz of [-1, 1]) rodBetween([cx - .95, .4, cz + sz * .42], [cx + .95, .4, cz + sz * .42], .04, MATA.wood, FORG); for (const sx of [-1, 1]) rodBetween([cx + sx * .92, .4, cz - .45], [cx + sx * .92, .4, cz + .45], .04, MATA.wood, FORG);
  plane(1.8, .8, TM({ color: 0xd8c08a, side: T3.DoubleSide }), cx, .41, cz, FORG, { rx: -Math.PI / 2 }); }
for (let i = 0; i < 5; i++) lathe([[0, 0], [.1, 0], [.2, .1], [.22, .22], [.16, .36], [.09, .42], [.1, .46], [0, .46]], MATA.clay, FX - .2 + i * .5, 0, -5.6, FORG, { seg: 16 });   // matkas in a row
for (let i = 0; i < 9; i++) { const r = i < 4 ? 0 : i < 7 ? 1 : 2, k = i - [0, 4, 7][r]; rodBetween([FX + 4.0 + k * .2 + r * .1, .08 + r * .15, -5.6], [FX + 4.0 + k * .2 + r * .1, .08 + r * .15, -4.6], .075, MATA.log, FORG); }
rodBetween([FX - 1.3, 0, -3.25], [FX - 1.05, 1.2, -3.55], .02, MATA.bamboo, FORG); blob(.12, TM({ color: 0xc8b070 }), FX - 1.32, .12, -3.22, FORG, { seed: 7500, sy: 2, amp: .3 });
// saffron flags on tall bamboo poles round the clearing
for (const [x, z] of [[FX - 3.0, -6.6], [FX + 3.4, -6.4], [FX - 1.0, -6.4], [FX + 9.6, -2.6]]) { rodBetween([x, 0, z], [x, 4.2, z], .03, MATA.bamboo, FORG); const g = new T3.PlaneGeometry(.8, .5, 6, 2); const p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 5 + z) * .06); g.translate(.4, 0, 0); g.computeVertexNormals(); put(g, MATN.saffron, x, 3.9, z, FORG, { ry: .6, cast: false }); }

// ======================= THE LAKE IN THE FOREST (x LX) =======================
// The lake: an ellipse centred (LX, -14), 16 m across x by 11 m across z; its south shore is at z ≈ -3. The water lies at WY = -.35.
// A stone ghat (four steps) goes down into it at x LX+.2..LX+4.4. A flat boulder to sit on at (LX-3, -1.6). The path comes in from the south.
const wrapA = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
const LX = 200, LZ = -14, LA = 16, LB = 11, WY = -.35;
const LAKEG = new T3.Group(); SC.add(LAKEG);
const LTREES = new T3.Group(); LAKEG.add(LTREES);            // everything that the water mirrors
const LFG = new T3.Group(); LAKEG.add(LFG);                  // the near reeds and bushes (a foreground)
const MATL = {
  water: new T3.MeshStandardMaterial({ color: 0x2f8ad0, roughness: .12, metalness: .15, transparent: true, opacity: .6, normalMap: TX.waterN.clone(), normalScale: new T3.Vector2(.35, .35), depthWrite: false }),
  deep: new T3.MeshBasicMaterial({ color: 0x1a5a8a, transparent: true, opacity: .25, depthWrite: false }),
  bank: TM({ color: 0x7a5a3a, side: T3.DoubleSide }), pebble: TM({ color: 0xd8c49a }), pad: TM({ color: 0x3ab84a, side: T3.DoubleSide }), padD: TM({ color: 0x2a9040, side: T3.DoubleSide }),
  lotus: TM({ color: 0xff8ab8, emissive: 0x3a0a1a }), lotusW: TM({ color: 0xfff2f6 }), reed: TM({ color: 0x6aa83a }), cat: TM({ color: 0x6a3a1e }), rock: TM({ map: TX.toonStone, color: 0xe2dccf }), ghat: TM({ map: TX.toonStone, color: 0xf0e6d4 }),
};
MATL.water.normalMap.repeat.set(5, 4); MATL.water.normalMap.needsUpdate = true;
// the ground with the lake cut out of it (UVs rescaled so the grass is the same size as the ashram's)
{ const s = new T3.Shape(); s.moveTo(-70, -60); s.lineTo(70, -60); s.lineTo(70, 70); s.lineTo(-70, 70); s.closePath();
  const hole = new T3.Path(); for (let i = 0; i <= 96; i++) { const a = i / 96 * TAU; const x = Math.sin(a) * LA, y = -LZ - Math.cos(a) * LB; i ? hole.lineTo(x, y) : hole.moveTo(x, y); } s.holes.push(hole);
  const g = new T3.ShapeGeometry(s, 64); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 120, uv.getY(i) / 120);
  put(g, MATF.grass, LX, 0, 0, LAKEG, { cast: false }); }
// the bank (only between the water and the grass, with a gap where the ghat goes down), a ring of pale pebbles at the edge
{ const g = new T3.CylinderGeometry(1, 1, -WY + .04, 96, 1, true, .3, TAU - .32); g.translate(0, (WY + .04) / 2 + .0, 0); g.scale(LA, 1, LB); put(g, MATL.bank, LX, 0, LZ, LAKEG, { cast: false });
  const r = new T3.RingGeometry(1, 1.09, 96, 1); r.rotateX(-Math.PI / 2); r.scale(LA, 1, LB); put(r, MATL.pebble, LX, .006, LZ, LAKEG, { cast: false }); }
// the water itself, and a darker centre
const WATER = put(new T3.CircleGeometry(1, 96).rotateX(-Math.PI / 2).scale(LA + .05, 1, LB + .05), MATL.water, LX, WY, LZ, LAKEG, { cast: false, recv: false }); WATER.renderOrder = 2;
put(new T3.CircleGeometry(1, 64).rotateX(-Math.PI / 2).scale(LA * .7, 1, LB * .6), MATL.deep, LX, WY + .005, LZ - 1, LAKEG, { cast: false, recv: false }).renderOrder = 3;
// the ghat: four stone steps down into the water, low parapets either side, a few diyas and a brass lota left on the top step
{ const x0 = LX + .2, x1 = LX + 4.4, xc = (x0 + x1) / 2, w = x1 - x0;
  for (let i = 0; i < 5; i++) rb(w, .3, i === 0 ? 1.0 : .42, .03, MATL.ghat, xc, -.28 - i * .1, i === 0 ? -2.75 : -3.0 - i * .42, LAKEG);
  for (const sx of [x0 - .18, x1 + .18]) { rb(.36, .5, 2.6, .05, MATL.ghat, sx, -.45, -3.4, LAKEG); lathe([[0, 0], [.14, 0], [.12, .1], [.05, .22], [0, .26]], MATL.ghat, sx, .05, -2.2, LAKEG, { seg: 10 }); }
  for (let i = 0; i < 4; i++) lathe([[0, 0], [.04, 0], [.055, .025], [0, .03]], MATK.clay, x0 + .5 + i * .9, .02, -2.35, LAKEG, { seg: 10 }); }
// the sitting boulder, and rocks round the shore
const ROCKP = [LX - 3.0, 0, -1.7];
{ const g = new T3.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new T3.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + .08 * Math.sin(v.x * 5 + 1) * Math.sin(v.z * 4); p.setXYZ(i, v.x * 1.5 * k, Math.min(v.y, .55) * .9, v.z * 1.0 * k); } g.computeVertexNormals(); put(g, MATL.rock, ROCKP[0], 0, ROCKP[2], LAKEG); }
{ const R = rng(8001); for (let i = 0; i < 46; i++) { const a = R() * TAU, k = 1.02 + R() * .12, x = LX + Math.sin(a) * LA * k, z = LZ + Math.cos(a) * LB * k; if (wrapA(a - .15) < .2) continue; blob(.2 + R() * .45, MATL.rock, x, WY + .15, z, LTREES, { seed: 8010 + i, amp: .3, sy: .6 }); } }
// lotus pads and flowers, near the shores; reeds and cattails in clumps along the edge
{ const R = rng(8101); for (let i = 0; i < 70; i++) { const a = R() * TAU, k = .72 + R() * .24, x = LX + Math.sin(a) * LA * k, z = LZ + Math.cos(a) * LB * k; if (wrapA(a - .15) < .25 && k > .8) continue;
    const g = new T3.CircleGeometry(.28 + R() * .22, 18, .3, TAU - .3).rotateX(-Math.PI / 2); put(g, R() < .5 ? MATL.pad : MATL.padD, x, WY + .012, z, LAKEG, { ry: R() * TAU, cast: false });
    if (R() < .3) { const L = new T3.Group(); L.position.set(x + .1, WY + .03, z); LAKEG.add(L); for (let p = 0; p < 7; p++) { const pt = blob(.07, p < 5 ? MATL.lotus : MATL.lotusW, Math.cos(p / 5 * TAU) * .06, .06, Math.sin(p / 5 * TAU) * .06, L, { sy: 1.8, amp: .1, seed: 8200 + i * 7 + p, cast: false }); pt.rotation.z = Math.cos(p) * .4; } blob(.04, MATN.brass, 0, .1, 0, L, { seed: 8300 + i }); } }
  for (let c = 0; c < 26; c++) { const a = R() * TAU, k = .97 + R() * .06, x = LX + Math.sin(a) * LA * k, z = LZ + Math.cos(a) * LB * k; if (wrapA(a - .15) < .3 || (wrapA(a) < .7 && k < 1)) continue;
    for (let j = 0; j < 9; j++) { const dx = (R() - .5) * .8, dz = (R() - .5) * .5, h = .8 + R() * .9; rodBetween([x + dx, WY, z + dz], [x + dx * 1.3, WY + h, z + dz * 1.3], .015, MATL.reed, LTREES); if (j % 3 === 0) cyl(.035, .035, .22, MATL.cat, x + dx * 1.3, WY + h - .3, z + dz * 1.3, LTREES, { seg: 8 }); } } }
// the near reeds (a foreground for the low shots over the water's edge)
{ const R = rng(8401); for (let j = 0; j < 22; j++) { const x = LX - 6.4 + R() * 2.4, z = -3.2 + R() * 1.0, h = .7 + R() * .8; rodBetween([x, 0, z], [x + (R() - .5) * .3, h, z + (R() - .5) * .2], .016, MATL.reed, LFG); if (j % 4 === 0) cyl(.035, .035, .2, MATL.cat, x, h - .25, z, LFG, { seg: 8 }); }
}
// the forest round the lake: big trees close to the water (their reflections are the point), flowering bushes, then rings out to the hills
function lakeTree(x, z, s, sd, parent) { const R = rng(sd), h = (4.2 + R() * 2.4) * s, lean = (R() - .5) * .5;
  taper([[x, 0, z], [x + lean * .4, h * .5, z], [x + lean, h * .85, z]], .32 * s, .14 * s, MATF.bark, parent, { knot: .2, seed: sd, cast: false });
  for (let i = 0; i < 9; i++) { const a = R() * TAU, r = R() * 1.6 * s; blob((1.0 + R() * .8) * s, [MATF.leaf1, MATF.leaf2, MATF.leaf3][Math.floor(R() * 3)], x + lean + Math.cos(a) * r, h * (.82 + R() * .35), z + Math.sin(a) * r, parent, { seed: sd * 3 + i, sy: .75, amp: .3, det: 2, cast: false }); }
  if (R() < .35) for (let i = 0; i < 8; i++) { const a = R() * TAU, r = (.8 + R()) * s; blob(.12 * s, MATF.flower[(sd + i) % 5], x + lean + Math.cos(a) * r, h * (.8 + R() * .3), z + Math.sin(a) * r, parent, { seed: sd + 50 + i, amp: .2, det: 1, cast: false }); } }
function palmTree(x, z, s, sd, parent) { const R = rng(sd), h = (5.5 + R() * 2) * s, bend = (R() - .5) * 1.2;
  taper([[x, 0, z], [x + bend * .3, h * .5, z], [x + bend, h, z]], .2 * s, .13 * s, MATF.bark, parent, { knot: .35, seed: sd, cast: false });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + R() * .3, tip = [x + bend + Math.cos(a) * 2.2 * s, h - .9 * s, z + Math.sin(a) * 2.2 * s]; tubeP(sagPts([x + bend, h, z], tip, -.5 * s, 6), .09 * s, MATF.leaf2, parent, { rs: 5, cast: false }); } }
{ const R = rng(8501);
  for (let i = 0; i < 44; i++) { const a = i / 44 * TAU + R() * .05, k = 1.22 + R() * .35, x = LX + Math.sin(a) * LA * k, z = LZ + Math.cos(a) * LB * k; if (wrapA(a) < .75) continue; (i % 6 === 2 ? palmTree : lakeTree)(x, z, .95 + R() * .45, 8510 + i, LTREES); }
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU + R() * .05, k = 1.6 + R() * .5, x = LX + Math.sin(a) * LA * k, z = LZ + Math.cos(a) * LB * k; if (wrapA(a) < .55) continue; lakeTree(x, z, 1.2 + R() * .5, 8600 + i, LTREES); }
  for (let i = 0; i < 50; i++) { const a = R() * TAU, k = 1.08 + R() * .25, x = LX + Math.sin(a) * LA * k, z = LZ + Math.cos(a) * LB * k; if (wrapA(a) < .75) continue; blob(.45 + R() * .5, [MATF.leaf1, MATF.leaf2, MATF.leaf3][i % 3], x, .2, z, LTREES, { seed: 8700 + i, amp: .4, sy: .75, cast: false });
    for (let f = 0; f < 3; f++) blob(.06, MATF.flower[(i + f) % 5], x + (R() - .5) * .6, .55 + R() * .2, z + (R() - .5) * .6, LTREES, { seed: 8800 + i * 3 + f, amp: .2, det: 1, cast: false }); }
  // the south side: the path in, trees either side of it, and the ground round the boulder dressed with ferns, flowers, rocks
  for (let i = 0; i < 18; i++) { const sx = i % 2 ? 1 : -1, x = LX + .8 + sx * (5.5 + R() * 4), z = 1.5 + Math.floor(i / 2) * 2.6 + R(); lakeTree(x, z, .9 + R() * .4, 8900 + i, LAKEG); }
  for (let i = 0; i < 70; i++) { const x = LX - 14 + R() * 30, z = -1 + R() * 18; if (Math.abs(x - LX - 1) < 2.2 || Math.hypot(x - ROCKP[0], z - ROCKP[2]) < 3.8 || (z < 1 && x > LX - 1 && x < LX + 6)) continue; blob(.3 + R() * .5, [MATF.leaf1, MATF.leaf2, MATF.leaf3][i % 3], x, .1, z, LAKEG, { seed: 9000 + i, amp: .45, sy: .7, cast: false }); }
  for (let i = 0; i < 140; i++) { const x = LX - 14 + R() * 30, z = -2.4 + R() * 18; if (Math.abs(x - LX - 1) < 1.4 || Math.hypot(x - ROCKP[0], z - ROCKP[2]) < 1.9) continue; blob(.05 + R() * .04, MATF.flower[i % 5], x, .08, z, LAKEG, { seed: 9100 + i, amp: .2, sy: .6, det: 1, cast: false }); }
  for (let i = 0; i < 40; i++) { const x = LX - 14 + R() * 30, z = -1 + R() * 16; if (Math.abs(x - LX - 1) < 2 || Math.hypot(x - ROCKP[0], z - ROCKP[2]) < 2.2) continue; const c = plane(.9, .9, MATF.fern, x, .4, z, LAKEG, { ry: R() * TAU }); c.rotation.x = -.3; }
  plane(2.0, 26, TM({ color: 0xc8a870 }), LX + 1.0, .01, 11, LAKEG, { rx: -Math.PI / 2 }); }
// the horizon: rings of forest, green hills, blue mountains, all round the lake
{ const R = rng(8951), LV = [TM({ color: 0x2e9a3e }), TM({ color: 0x3aa84a }), TM({ color: 0x2a8a48 }), TM({ color: 0x48b050 })], TRK = TM({ color: 0x6a4428 });
  for (const [r0, n, s0] of [[34, 56, 1.3], [46, 64, 1.6], [60, 70, 1.9]]) for (let i = 0; i < n; i++) {
    const a = i / n * TAU + R() * .08, r = r0 + R() * 6, x = LX + Math.cos(a) * r, z = LZ + Math.sin(a) * r * .9; const h = (5 + R() * 4) * s0; cyl(.35 * s0, .25 * s0, h * .7, TRK, x, 0, z, LTREES, { seg: 7, cast: false });
    for (let k = 0; k < 3; k++) blob((1.8 + R() * 1.4) * s0, LV[(i + k) % 4], x + (R() - .5) * 2.2 * s0, h * (.75 + k * .12), z + (R() - .5) * 2.2 * s0, LTREES, { seed: 8960 + i * 3 + k, amp: .3, sy: .8, det: 2, cast: false }); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = 95 + R() * 20; blob(26 + R() * 14, TM({ color: [0x4a9a58, 0x5aa868, 0x3e8a50][i % 3] }), LX + Math.cos(a) * r, -8, LZ + Math.sin(a) * r, LTREES, { seed: 9300 + i, amp: .25, sy: .45, det: 2, cast: false }); }
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + .1, r = 170 + R() * 30, h = 40 + R() * 35; const m = new T3.Mesh(new T3.ConeGeometry(30 + R() * 20, h, 5), new T3.MeshBasicMaterial({ color: 0x7a9ac8, fog: true })); m.position.set(LX + Math.cos(a) * r, h / 2 - 6, LZ + Math.sin(a) * r); m.rotation.y = R() * TAU; LTREES.add(m);
    const cap = new T3.Mesh(new T3.ConeGeometry((30 + R() * 20) * .3, h * .3, 5), new T3.MeshBasicMaterial({ color: 0xeef2fa, fog: true })); cap.position.set(m.position.x, h - 6 - h * .15 + .5, m.position.z); cap.rotation.y = m.rotation.y; if (h > 62) LTREES.add(cap); } }
// the reflections: a mirrored copy of everything round the lake, under the water's surface (it shows through the clear water and sways)
const MIRROR = LTREES.clone(); MIRROR.scale.y = -1; MIRROR.position.y = 2 * WY; LAKEG.add(MIRROR);
MIRROR.traverse(c => { if (c.isMesh) { c.castShadow = false; c.receiveShadow = false; } });
// clouds over the lake, the sun disc (and its reflection), birds are drawn in 2D
const LCLOUDS = []; { const R = rng(9601); for (let i = 0; i < 20; i++) { const a = R() * TAU, r = 90 + R() * 80, sp = new T3.Sprite(new T3.SpriteMaterial({ map: TX.cloud, transparent: true, fog: false, depthWrite: false })); const sc = 30 + R() * 34; sp.scale.set(sc, sc * .5, 1); sp.position.set(LX + Math.cos(a) * r, 30 + R() * 34, LZ + Math.sin(a) * r); LAKEG.add(sp); LCLOUDS.push(sp);
  const m = sp.clone(); m.material = sp.material; m.position.y = 2 * WY - sp.position.y; LAKEG.add(m); LCLOUDS.push(m); } }
const LSUN = glowSprite(0xfff0c0, 26, LAKEG, LX - 60, 30, LZ - 170, 0), LSUN2 = glowSprite(0xffc070, 80, LAKEG, LX - 60, 30, LZ - 170, 0);
const LSUNR = glowSprite(0xfff0c0, 22, LAKEG, LX - 60, 2 * WY - 30, LZ - 170, 0);
// ripples on the water: rings that spread and fade (the salt going in, the cupped hands)
const RIPPLES = Array.from({ length: 6 }, () => { const m = new T3.Mesh(new T3.RingGeometry(.9, 1, 48).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); m.position.y = WY + .02; m.renderOrder = 4; LAKEG.add(m); return m; });
function ripplesAt(c, t0, t, n = 4, sp = .9) { RIPPLES.forEach((m, i) => { const u = t - t0 - i * .35; if (i >= n || u < 0) { m.visible = false; return; } const r = .05 + u * sp; m.visible = true; m.position.x = c[0]; m.position.z = c[2]; m.scale.set(r, 1, r); m.material.opacity = .7 * Math.max(0, 1 - u / 2.6); }); }
// the glass (the hero object of the last shot): a tumbler of thick clear glass, a little water still in it, on the boulder
const GLASSG = new T3.Group(); GLASSG.position.set(ROCKP[0], .49, ROCKP[2] - .55); LAKEG.add(GLASSG);
lathe([[0, 0], [.036, 0], [.046, .12], [.044, .12], [.034, .008], [0, .008]], new T3.MeshStandardMaterial({ color: 0xcfe6f6, roughness: .05, metalness: .2, transparent: true, opacity: .7, emissive: 0x24384a }), 0, 0, 0, GLASSG, { seg: 24 });
lathe([[0, 0], [.034, .0], [.04, .07], [0, .07]], new T3.MeshStandardMaterial({ color: 0xa8d4f0, roughness: .3, transparent: true, opacity: .8 }), 0, .008, 0, GLASSG, { seg: 20 });
put(new T3.TorusGeometry(.045, .004, 6, 24).rotateX(Math.PI / 2), new T3.MeshBasicMaterial({ color: 0x5a6a7a }), 0, .12, 0, GLASSG);
GLASSG.scale.set(1.6, 1.6, 1.6);

// ---- the layer helpers (foreground re-renders over the 2D people) ----
LIGHTS.forEach(l => l.layers.enableAll());
function drawLayer3D(ctx, layer, o = {}) {
  if (Array.isArray(layer)) { CAM3.layers.disableAll(); layer.forEach(l => CAM3.layers.enable(l)); } else CAM3.layers.set(layer); R3.setClearColor(0x000000, 0); const sv = SKY.visible; SKY.visible = false;
  R3.render(SC, CAM3); SKY.visible = sv; CAM3.layers.set(0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (o.blur) ctx.filter = `blur(${o.blur}px)`; ctx.drawImage(R3.domElement, 0, 0, W, H); ctx.restore();
}
function fgEnable(obj, layer = FG) { obj.traverse(c => c.layers.enable(layer)); }
function placeRain() {}
const FGALL = () => [FENCEG, FIREG, BUSHG, LFG, GLASSG];
function fgSet(list) { FGALL().forEach(o => o && o.traverse(c => c.layers.disable(FG))); (list || []).forEach(o => o && fgEnable(o)); }

// ---------------- moods & per-shot state ----------------
const MOODS = {
  forest: { top: 0x2a7ae8, mid: 0x7ac0f0, low: 0xd8f0ff, fog: 0xbfe8d0, hemi: [0xeaffea, 0x6ab84a, 1.3], sun: [0xfff6d8, 2.8], dir: V3(-.35, .85, .3), exp: 1.1, fogNear: 26, fogFar: 100, at: [FX, 0, 0] },
  dawn:   { top: 0x5a8ad0, mid: 0xf0b8c8, low: 0xffd8a0, fog: 0xf0d8c8, hemi: [0xffe8e0, 0x6a9a4a, 1.1], sun: [0xffc890, 2.6], dir: V3(.75, .22, -.62), exp: 1.1, fogNear: 26, fogFar: 100, at: [FX, 0, 0] },
  lake:   { top: 0x2a78e0, mid: 0x82c4f2, low: 0xe2f4ff, fog: 0xc4e4f0, hemi: [0xeef8ff, 0x8a8060, 1.3], sun: [0xfff4d8, 2.7], dir: V3(.4, .8, .45), exp: 1.1, fogNear: 40, fogFar: 170, at: [LX, 0, -6] },
  golden: { top: 0x3a5ab0, mid: 0xf2b48a, low: 0xffdca0, fog: 0xf2d0b0, hemi: [0xffe8d0, 0x8a7050, 1.15], sun: [0xffc080, 2.6], dir: V3(-.45, .35, -.8), exp: 1.1, fogNear: 40, fogFar: 170, at: [LX, 0, -6] },
};
let MOOD = null, _texDone = false, CAMUP = null;
function setMood(name, t, o = {}) {
  const m = MOODS[name]; CAMUP = null; MOOD = name;
  if (!_texDone) { TX_TEXT.forEach(reTex); _texDone = true; }
  const u = SKY.material.uniforms; u.top.value.set(m.top); u.mid.value.set(m.mid); u.low.value.set(m.low); SKY.children.forEach(c => c.visible = false);
  SC.fog.color.set(m.fog); SC.fog.near = o.fogNear ?? m.fogNear; SC.fog.far = o.fogFar ?? m.fogFar;
  HEMI.color.set(m.hemi[0]); HEMI.groundColor.set(m.hemi[1]); HEMI.intensity = o.hemi ?? m.hemi[2];
  const at = o.at || m.at; SUN.color.set(m.sun[0]); SUN.intensity = o.sun ?? m.sun[1]; SUN.position.copy(o.dir || m.dir).normalize().multiplyScalar(40).add(V3(at[0], 0, at[2])); SUN.target.position.set(at[0], 0, at[2]);
  R3.toneMappingExposure = o.exp ?? m.exp;
  const lake = name === 'lake' || name === 'golden'; LAKEG.visible = lake; FORG.visible = !lake; COURTG.visible = false; JAILG.visible = false;
  FIRE.visible = false; FIREL.intensity = 0; FIREGLOW.material.opacity = 0;
  const dy = o.diya ?? (name === 'dawn' ? 1 : .4), fl = .85 + .1 * Math.sin(t * 17) + .05 * Math.sin(t * 31); SHRINEL.intensity = 3 * dy * fl; SHRINEDIYA.material.opacity = .9 * dy * fl;
  const cc = { forest: 0xffffff, dawn: 0xffd8d0, lake: 0xffffff, golden: 0xffd0b0 }[name]; CLOUDS.forEach(c => c.material.color.setHex(cc)); LCLOUDS.forEach(c => c.material.color.setHex(cc));
  const rise = name === 'dawn' ? (o.rise ?? 1) : 0; SUNRISE.material.opacity = .95 * rise; SUNRISE2.material.opacity = .45 * rise; SUNRISE.position.y = SUNRISE2.position.y = 2 + rise * 6;
  const gs = name === 'golden' ? 1 : 0; LSUN.material.opacity = .95 * gs; LSUN2.material.opacity = .4 * gs; LSUNR.material.opacity = .5 * gs;
  // the water: ripples drift, the reflections sway (the trees' shadows "hil rahi thi")
  const sway = o.sway ?? 1; MATL.water.normalMap.offset.set(t * .012, t * .02); MIRROR.position.x = Math.sin(t * 1.1) * .12 * sway; MIRROR.scale.x = 1 + Math.sin(t * .9 + 1) * .006 * sway; MIRROR.position.y = 2 * WY + Math.sin(t * 1.4) * .03 * sway;
  MATL.water.opacity = o.clear ?? .6; MATL.water.color.setHex(name === 'golden' ? 0x4a88c0 : 0x2f8ad0);
  GLASSG.visible = !!o.glass; RIPPLES.forEach(r => r.visible = false);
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

// ======================= "चाणक्य का दीया": THE CAST =======================
const BODY = '#efe2cc';   // bare skin, a shade warmer than the face so the torso reads
// Chanakya: lean, head shaved but for the shikha knotted at the crown; ash tripundra on the brow; a janeu, a rudraksha mala; a saffron angavastram over a white dhoti
const CHANAKYA = { cols: [BODY, BODY], hat: 'none', belt: false, tw: .25, sleeve: 0, legCol: '#f2ece0', shoeCol: BODY, seed: 61,
  hair: (ctx, hx, hy, hr, lw) => {
    ctx.save(); ctx.beginPath(); ctx.arc(hx, hy, hr, Math.PI * 1.05, Math.PI * 1.95); ctx.quadraticCurveTo(hx, hy - hr * .55, hx - hr * .97, hy - hr * .25); ctx.closePath(); ctx.fillStyle = 'rgba(90,80,80,.18)'; ctx.fill(); ctx.restore();   // the shaved scalp's shadow
    ctx.beginPath(); ctx.moveTo(hx + hr * .1, hy - hr * .98); ctx.quadraticCurveTo(hx + hr * .55, hy - hr * 1.35, hx + hr * .78, hy - hr * 1.05); ctx.quadraticCurveTo(hx + hr * .55, hy - hr * 1.18, hx + hr * .28, hy - hr * .95); ctx.closePath(); fillStroke(ctx, '#1a1614', lw * .8);   // the shikha
    circle(ctx, hx + hr * .16, hy - hr * 1.02, hr * .13); fillStroke(ctx, '#1a1614', lw * .8); },
  headExtra: (ctx, hx, hy, hr, lw) => {
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(hx - hr * .5, hy - hr * (.62 - i * .1)); ctx.quadraticCurveTo(hx, hy - hr * (.66 - i * .1), hx + hr * .5, hy - hr * (.62 - i * .1)); ctx.lineWidth = .014; ctx.strokeStyle = 'rgba(250,250,245,.95)'; ctx.lineCap = 'round'; ctx.stroke(); }   // tripundra
    circle(ctx, hx, hy - hr * .52, .011); ctx.fillStyle = '#c0182a'; ctx.fill();
    ctx.strokeStyle = 'rgba(120,80,60,.3)'; ctx.lineWidth = .006; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx + s * hr * .62, hy + hr * .1); ctx.quadraticCurveTo(hx + s * hr * .55, hy + hr * .38, hx + s * hr * .4, hy + hr * .55); ctx.stroke(); } },
  outfit: (ctx, legP, lw, o) => { const top = -.62, hem = -.3, tw = (o.tw || .25) / 2;
    const tor = () => { ctx.beginPath(); ctx.moveTo(-tw, top + .02); ctx.quadraticCurveTo(-tw - .01, -.45, -tw + .005, hem); ctx.lineTo(tw - .005, hem); ctx.quadraticCurveTo(tw + .01, -.45, tw, top + .02); ctx.quadraticCurveTo(0, top - .03, -tw, top + .02); ctx.closePath(); };
    tor(); ctx.fillStyle = BODY; ctx.fill(); ctx.save(); tor(); ctx.clip(); ctx.fillStyle = 'rgba(140,90,60,.16)'; ctx.fillRect(tw * .3, top, .2, .4);
    ctx.strokeStyle = 'rgba(140,90,60,.28)'; ctx.lineWidth = .006; ctx.beginPath(); ctx.moveTo(-.06, -.5); ctx.quadraticCurveTo(-.03, -.47, 0, -.5); ctx.moveTo(.06, -.5); ctx.quadraticCurveTo(.03, -.47, 0, -.5); ctx.stroke(); ctx.restore(); tor(); fillStroke(ctx, null, lw);
    ctx.fillStyle = '#f2ece0'; ctx.beginPath(); ctx.roundRect(-tw - .01, hem - .06, tw * 2 + .02, .09, .02); ctx.fill(); ctx.lineWidth = lw * .8; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = '#c89a3a'; ctx.fillRect(-tw, hem - .055, tw * 2, .012);   // the dhoti's waist
    ctx.beginPath(); ctx.moveTo(-tw + .03, top + .02); ctx.lineTo(tw - .02, hem - .05); ctx.lineWidth = .008; ctx.strokeStyle = '#f6eec8'; ctx.stroke();   // the janeu
    for (let i = 0; i < 13; i++) { const a = Math.PI * (.12 + i * .064); circle(ctx, Math.cos(a) * .075, top + .01 + Math.sin(a) * .07, .009); ctx.fillStyle = '#6a3a1e'; ctx.fill(); }   // rudraksha
    if (o.shawl !== false) stole('#d8782a', '#f2c84a')(ctx, legP, lw, o); } };
// the envoy from Yavana: curly hair under a gold fillet, a short curled beard, a white chiton, a blue himation with a gold meander, a brooch, sandals
const ENVOY = { cols: ['#f4f0e6', '#f4f0e6'], hat: 'none', belt: false, tw: .29, sleeve: .32, legCol: BODY, shoeCol: '#7a4a24', seed: 62,
  hair: (ctx, hx, hy, hr, lw) => { ctx.beginPath(); ctx.arc(hx, hy, hr + .02, Math.PI * .98, Math.PI * 2.02); for (let i = 0; i <= 8; i++) { const a = Math.PI * (2.02 - i * .13); ctx.arc(hx + Math.cos(a) * hr * .98, hy + Math.sin(a) * hr * .98 + .01, hr * .14, a + Math.PI * .1, a + Math.PI * 1.1, true); } ctx.closePath(); fillStroke(ctx, '#3a2418', lw);
    for (let i = 0; i < 7; i++) { const a = Math.PI * (1.1 + i * .12); circle(ctx, hx + Math.cos(a) * hr * .78, hy + Math.sin(a) * hr * .78, hr * .1); ctx.lineWidth = .006; ctx.strokeStyle = 'rgba(255,230,200,.25)'; ctx.stroke(); }
    ctx.beginPath(); ctx.arc(hx, hy + hr * .15, hr * 1.0, Math.PI * 1.15, Math.PI * 1.85); ctx.lineWidth = .02; ctx.strokeStyle = '#e8b030'; ctx.stroke(); },
  headExtra: (ctx, hx, hy, hr, lw) => {
    ctx.beginPath(); ctx.arc(hx, hy, hr + .008, Math.PI * .06, Math.PI * .94); ctx.quadraticCurveTo(hx - hr * .55, hy + hr * .55, hx - hr * .3, hy + .13); ctx.quadraticCurveTo(hx, hy + .16, hx + hr * .3, hy + .13); ctx.quadraticCurveTo(hx + hr * .55, hy + hr * .55, hx + Math.cos(Math.PI * .06) * (hr + .008), hy + Math.sin(Math.PI * .06) * (hr + .008)); ctx.closePath(); fillStroke(ctx, '#3a2418', .011);
    for (let i = 0; i < 9; i++) { circle(ctx, hx + (i - 4) * hr * .17, hy + hr * (.75 + Math.abs(i - 4) * -.05), hr * .08); ctx.lineWidth = .005; ctx.strokeStyle = 'rgba(255,230,200,.3)'; ctx.stroke(); }
    stache(ctx, hx, hy, '#3a2418', .72, -.004); },
  outfit: (ctx, legP, lw, o) => { const top = -.62, hem = -.16, tw = (o.tw || .29) / 2, sw = Math.sin((o.t || 0) * 5) * .01 * (o.sway || 0);
    const ch = () => { ctx.beginPath(); ctx.moveTo(-tw, top + .02); ctx.quadraticCurveTo(-tw - .01, -.42, -tw - .05 - sw, hem); ctx.lineTo(tw + .05 - sw, hem); ctx.quadraticCurveTo(tw + .01, -.42, tw, top + .02); ctx.quadraticCurveTo(0, top - .03, -tw, top + .02); ctx.closePath(); };
    ch(); ctx.fillStyle = '#f4f0e6'; ctx.fill(); ctx.save(); ch(); ctx.clip(); ctx.strokeStyle = 'rgba(120,110,90,.3)'; ctx.lineWidth = .006; for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * .035, -.42); ctx.quadraticCurveTo(i * .04, -.28, i * .05, hem); ctx.stroke(); } ctx.restore(); ch(); fillStroke(ctx, null, lw);
    ctx.beginPath(); ctx.moveTo(-tw - .005, -.4); ctx.quadraticCurveTo(0, -.385, tw + .005, -.4); ctx.lineWidth = .014; ctx.strokeStyle = '#c89a3a'; ctx.stroke();   // the cord at the waist
    const hm = () => { ctx.beginPath(); ctx.moveTo(tw + .02, top + .0); ctx.quadraticCurveTo(tw - .05, -.45, -tw - .05, -.22); ctx.lineTo(-tw - .02, -.14); ctx.quadraticCurveTo(tw * .3, -.3, tw + .07, -.42); ctx.quadraticCurveTo(tw + .09, -.52, tw + .02, top + .0); ctx.closePath(); };
    hm(); ctx.fillStyle = '#2a4a8a'; ctx.fill(); ctx.save(); hm(); ctx.clip(); ctx.strokeStyle = '#e8b030'; ctx.lineWidth = .008; ctx.beginPath(); for (let k = 0; k < 9; k++) { const x0 = -tw - .05 + k * .045; ctx.moveTo(x0, -.17 - k * .03); ctx.lineTo(x0 + .02, -.17 - k * .03); ctx.lineTo(x0 + .02, -.2 - k * .03); } ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(-tw, top, tw * .8, .5); ctx.restore(); hm(); fillStroke(ctx, null, lw * .9);
    circle(ctx, tw - .005, top + .03, .022); fillStroke(ctx, '#e8b030', lw * .6); circle(ctx, tw - .005, top + .03, .008); ctx.fillStyle = '#8a1a2a'; ctx.fill(); } };
// the guards: Mauryan foot soldiers, a red turban, an ochre tunic, a cross-belt, a spear and a torch
const turban = (col) => (ctx, hx, hy, hr, lw) => { const sh = () => { ctx.beginPath(); ctx.moveTo(hx - hr * 1.04, hy - hr * .2); ctx.bezierCurveTo(hx - hr * 1.15, hy - hr * .9, hx - hr * .7, hy - hr * 1.38, hx, hy - hr * 1.4); ctx.bezierCurveTo(hx + hr * .7, hy - hr * 1.38, hx + hr * 1.15, hy - hr * .9, hx + hr * 1.04, hy - hr * .2); ctx.quadraticCurveTo(hx, hy - hr * .55, hx - hr * 1.04, hy - hr * .2); ctx.closePath(); };
  sh(); ctx.fillStyle = col; ctx.fill(); ctx.save(); sh(); ctx.clip(); for (let i = -3; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(hx - hr * 1.2, hy - hr * (.3 + i * .22)); ctx.quadraticCurveTo(hx, hy - hr * (.7 + i * .2), hx + hr * 1.2, hy - hr * (.5 + i * .25)); ctx.lineWidth = hr * .08; ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.stroke(); } ctx.restore(); sh(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); };
const GUARD = { cols: ['#b8863a', '#b8863a'], hat: 'none', belt: false, tw: .3, sleeve: .2, legCol: '#f2ece0', shoeCol: '#5a3a1e', seed: 63, hair: turban('#a82a1e'),
  headExtra: (ctx, hx, hy) => stache(ctx, hx, hy, '#1a1614', .95, -.01),
  outfit: (ctx, legP, lw, o) => { const top = -.62, hem = -.26, tw = (o.tw || .3) / 2; const s = () => { ctx.beginPath(); ctx.moveTo(-tw, top + .02); ctx.quadraticCurveTo(-tw - .01, -.45, -tw - .02, hem); ctx.lineTo(tw + .02, hem); ctx.quadraticCurveTo(tw + .01, -.45, tw, top + .02); ctx.quadraticCurveTo(0, top - .03, -tw, top + .02); ctx.closePath(); };
    s(); ctx.fillStyle = '#b8863a'; ctx.fill(); ctx.save(); s(); ctx.clip(); ctx.fillStyle = 'rgba(40,20,0,.18)'; ctx.fillRect(tw * .3, top, .2, .5); ctx.restore(); s(); fillStroke(ctx, null, lw);
    ctx.beginPath(); ctx.moveTo(-tw, top + .04); ctx.lineTo(tw, -.32); ctx.lineWidth = .03; ctx.strokeStyle = '#5a3018'; ctx.stroke(); ctx.fillStyle = '#a82a1e'; ctx.fillRect(-tw - .005, -.36, tw * 2 + .01, .04); } };
const GUARD2 = Object.assign({}, GUARD, { seed: 64, hair: turban('#c8682a'), headExtra: (ctx, hx, hy) => stache(ctx, hx, hy, '#1a1614', 1.1, -.015) });
// the palace's people (the envoy's imagining): attendants with fly-whisks and trays
const ATT_M = Object.assign({}, GUARD, { seed: 65, hair: turban('#e8d8a8'), cols: ['#f2ece0', '#f2ece0'], outfit: longCoat('#f2ece0', '#c89a3a', { hem: -.2, buttons: 0 }) });
const ATT_F = Object.assign({}, AUNTY, { seed: 66, outfit: makeSaree('#c8302a', '#f2c84a', '#e8a030', '#8a1a1a'), headExtra: (ctx, hx, hy, hr) => { circle(ctx, hx, hy - hr * .42, .016); ctx.fillStyle = '#c0182a'; ctx.fill(); } });
// props
function stylusProp(ctx, k, p, b, side, o) { if (k !== 'R') return; ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(.5 * side + (o.styWob || 0)); ctx.beginPath(); ctx.moveTo(0, .04); ctx.lineTo(0, -.1); ctx.lineWidth = .01; ctx.strokeStyle = '#8a7a6a'; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineWidth = .004; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore(); }
function torchProp(ctx, k, p, b, side, o) { if (k !== (o.torchHand || 'R')) return; const t = o.t || 0, x = p[0], y = p[1];
  ctx.beginPath(); ctx.moveTo(x - .01, y + .1); ctx.lineTo(x + .02, y - .32); ctx.lineWidth = .028; ctx.strokeStyle = '#4a2e18'; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineWidth = .008; ctx.strokeStyle = INK; ctx.stroke();
  rrect(ctx, x - .015, y - .36, .07, .06, .02); fillStroke(ctx, '#6a4a2a', .006);
  const fx = x + .02, fy = y - .37; for (let i = 0; i < 3; i++) { const s = 1 - i * .3, ph = Math.sin(t * 14 + i * 2) * .02; ctx.beginPath(); ctx.moveTo(fx - .05 * s, fy); ctx.quadraticCurveTo(fx - .06 * s + ph, fy - .1 * s, fx + ph * 2, fy - .2 * s - Math.abs(Math.sin(t * 9 + i)) * .03); ctx.quadraticCurveTo(fx + .06 * s + ph, fy - .1 * s, fx + .05 * s, fy); ctx.closePath(); ctx.fillStyle = ['#ff6a1a', '#ffa030', '#fff0a0'][i]; ctx.fill(); }
  const g = ctx.createRadialGradient(fx, fy - .08, 0, fx, fy - .08, .35); g.addColorStop(0, 'rgba(255,170,80,.35)'); g.addColorStop(1, 'rgba(255,170,80,0)'); ctx.fillStyle = g; ctx.fillRect(fx - .35, fy - .43, .7, .7); }
function spearProp(ctx, k, p, b, side, o) { if (k !== (o.spearHand || 'L')) return; ctx.beginPath(); ctx.moveTo(p[0], p[1] + .3); ctx.lineTo(p[0], p[1] - .78); ctx.lineWidth = .016; ctx.strokeStyle = '#5a3a1e'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p[0] - .025, p[1] - .76); ctx.lineTo(p[0], p[1] - .9); ctx.lineTo(p[0] + .025, p[1] - .76); ctx.closePath(); fillStroke(ctx, '#b8bcc0', .007); }
function chauriProp(ctx, k, p, b, side, o) { if (k !== 'R') return; const t = o.t || 0, a = Math.sin(t * 2.4 + (o.seed || 0)) * .4; ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(a);
  ctx.beginPath(); ctx.moveTo(0, .04); ctx.lineTo(0, -.12); ctx.lineWidth = .018; ctx.strokeStyle = '#c89a3a'; ctx.stroke(); for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(0, -.12); ctx.quadraticCurveTo((i - 4) * .012, -.25, (i - 4) * .02, -.34); ctx.lineWidth = .01; ctx.strokeStyle = '#f6f2ea'; ctx.stroke(); } ctx.restore(); }
function trayProp(ctx, k, p, b, side, o) { if (k !== 'R') return; ctx.beginPath(); ctx.ellipse(p[0], p[1] - .02, .12, .03, 0, 0, TAU); fillStroke(ctx, '#e8b030', .008); for (let i = 0; i < 5; i++) { circle(ctx, p[0] - .06 + i * .03, p[1] - .05, .018); fillStroke(ctx, ['#f2c84a', '#e85a2a', '#8ac84a', '#f2c84a', '#c83a2a'][i], .005); } }


// ======================= "तीन थैले": THE CAST =======================
function mukut(ctx, hx, hy, hr, lw) {   // a gold crown: a band, five points with jewels, a plume
  ctx.beginPath(); ctx.moveTo(hx - hr * 1.0, hy - hr * .55); for (let i = 0; i <= 4; i++) { const x = hx - hr * .9 + i * hr * .45; ctx.lineTo(x - hr * .12, hy - hr * (i % 2 ? 1.25 : 1.45)); ctx.lineTo(x + hr * .1, hy - hr * .95); }
  ctx.lineTo(hx + hr * 1.0, hy - hr * .55); ctx.quadraticCurveTo(hx, hy - hr * .7, hx - hr * 1.0, hy - hr * .55); ctx.closePath(); fillStroke(ctx, '#e8b030', lw);
  ctx.fillStyle = 'rgba(255,240,180,.5)'; ctx.fillRect(hx - hr * .9, hy - hr * .85, hr * .3, hr * .12);
  for (let i = 0; i < 5; i++) { circle(ctx, hx - hr * .72 + i * hr * .36, hy - hr * .72, hr * .07); ctx.fillStyle = ['#c81a2a', '#2a8a4a', '#1a4ac8', '#2a8a4a', '#c81a2a'][i]; ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(hx + hr * .1, hy - hr * 1.3); ctx.quadraticCurveTo(hx + hr * .5, hy - hr * 1.9, hx + hr * .9, hy - hr * 1.7); ctx.quadraticCurveTo(hx + hr * .5, hy - hr * 1.6, hx + hr * .25, hy - hr * 1.25); ctx.closePath(); fillStroke(ctx, '#f6f2e8', lw * .7); }
const KING = { cols: ['#8a1a2a', '#8a1a2a'], hat: 'none', belt: false, tw: .32, sleeve: .6, legCol: '#f2ece0', shoeCol: '#c89a3a', seed: 71,
  hair: (ctx, hx, hy, hr, lw) => { hairCap('#1a1416')(ctx, hx, hy, hr, lw); for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx + sd * hr * .97, hy + hr * .05, hr * .1, hr * .32, 0, 0, TAU); fillStroke(ctx, '#1a1416', lw * .6); } mukut(ctx, hx, hy, hr, lw); },
  headExtra: (ctx, hx, hy, hr) => { stache(ctx, hx, hy, '#1a1416', 1.25, .02); circle(ctx, hx, hy - hr * .45, .014); ctx.fillStyle = '#c0182a'; ctx.fill(); for (const s of [-1, 1]) { circle(ctx, hx + s * hr * 1.02, hy + hr * .25, .022); fillStroke(ctx, '#e8b030', .006); } },
  outfit: both(longCoat('#8a1a2a', '#e8b030', { brocade: 'rgba(232,176,48,.55)', hem: -.18, btn: '#f6f2e8' }), (ctx, legP, lw) => { for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.moveTo(-.08, -.6); ctx.quadraticCurveTo(0, -.46 + k * .05, .08, -.6); ctx.lineWidth = .012; ctx.strokeStyle = '#f6f2e8'; ctx.setLineDash([.012, .006]); ctx.stroke(); ctx.setLineDash([]); } circle(ctx, 0, -.44, .02); fillStroke(ctx, '#2a8a4a', .006); },
    (ctx, legP, lw) => { ctx.beginPath(); ctx.moveTo(-.17, -.36); ctx.quadraticCurveTo(0, -.33, .17, -.36); ctx.lineWidth = .03; ctx.strokeStyle = '#e8b030'; ctx.stroke(); }) };
// the honest one: sixty, a white turban and angarakha, a blue shawl, a grey moustache
const MANTRI1 = { cols: ['#f4f0e6', '#f4f0e6'], hat: 'none', belt: false, tw: .28, sleeve: .6, legCol: '#f2ece0', shoeCol: '#7a4a24', seed: 72, hair: turban('#f6f2e8'),
  headExtra: (ctx, hx, hy) => stache(ctx, hx, hy, '#a8a49c', .95, -.005), outfit: both(longCoat('#f4f0e6', '#c89a3a', { hem: -.18, buttons: 4, btn: '#c89a3a' }), stole('#2a4a8a', '#e8b030')) };
// the lazy one: round, a green turban, a yellow angarakha, a thick moustache
const MANTRI2 = { cols: ['#e8c23a', '#e8c23a'], hat: 'none', belt: false, tw: .36, sleeve: .6, legCol: '#f2ece0', shoeCol: '#5a3a1e', seed: 73, hair: turban('#2a7a3a'),
  headExtra: (ctx, hx, hy) => stache(ctx, hx, hy, '#1a1416', 1.15, -.02), outfit: both(longCoat('#e8c23a', '#2a7a3a', { hem: -.18, buttons: 5, btn: '#2a7a3a', flare: .08 }), (ctx) => { ctx.beginPath(); ctx.ellipse(0, -.36, .14, .06, 0, Math.PI * .1, Math.PI * .9); ctx.lineWidth = .008; ctx.strokeStyle = 'rgba(90,60,10,.4)'; ctx.stroke(); }) };
// the clever one: thin, a dark turban with a plume, a black angarakha with silver, a curled moustache and a goatee
const MANTRI3 = { cols: ['#2a2430', '#2a2430'], hat: 'none', belt: false, tw: .25, sleeve: .6, legCol: '#e8e2d4', shoeCol: '#2a1a1a', seed: 74,
  hair: (ctx, hx, hy, hr, lw) => { turban('#4a1a4a')(ctx, hx, hy, hr, lw); ctx.beginPath(); ctx.moveTo(hx + hr * .2, hy - hr * 1.2); ctx.quadraticCurveTo(hx + hr * .7, hy - hr * 2.0, hx + hr * .5, hy - hr * 2.3); ctx.quadraticCurveTo(hx + hr * .45, hy - hr * 1.7, hx + hr * .05, hy - hr * 1.25); ctx.closePath(); fillStroke(ctx, '#f6f2e8', lw * .7); circle(ctx, hx + hr * .15, hy - hr * 1.2, hr * .1); fillStroke(ctx, '#c0c0c8', lw * .6); },
  headExtra: (ctx, hx, hy, hr) => { stache(ctx, hx, hy, '#141014', .9, .035); ctx.beginPath(); ctx.moveTo(hx - .025, hy + hr * .7); ctx.lineTo(hx, hy + hr * 1.05); ctx.lineTo(hx + .025, hy + hr * .7); ctx.closePath(); fillStroke(ctx, '#141014', .008); },
  outfit: longCoat('#2a2430', '#b8bcc8', { hem: -.18, buttons: 6, btn: '#d8dce8' }) };
const KIND2 = { eyes: 'normal', mouth: 'soft', browAng: .2, browUp: .25 };
// the thaila: a cloth bag hanging from the hand; what's inside shows at its mouth. o.fill: 'mango' | 'rotten' | 'stones' | 'empty'; o.full 0..1
function thailaProp(ctx, k, p, b, side, o) { if (k !== (o.bagHand || 'R')) return; const full = o.full ?? 0, x = p[0], y = p[1] + .02, w = .12 + full * .06, hgt = .2 + full * .04;
  ctx.beginPath(); ctx.moveTo(x - .03, y); ctx.quadraticCurveTo(x - w, y + .04, x - w * .95, y + hgt * .8); ctx.quadraticCurveTo(x, y + hgt + .03, x + w * .95, y + hgt * .8); ctx.quadraticCurveTo(x + w, y + .04, x + .03, y); ctx.closePath();
  ctx.fillStyle = '#b8945a'; ctx.fill(); ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(90,60,20,.35)'; ctx.lineWidth = .005; for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(x + i * .03, y); ctx.lineTo(x + i * .035, y + hgt + .03); ctx.stroke(); } ctx.fillStyle = 'rgba(255,240,200,.18)'; ctx.fillRect(x - w, y, w * .6, hgt); ctx.restore();
  ctx.lineWidth = .009; ctx.strokeStyle = INK; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - .035, y + .012); ctx.lineTo(x + .035, y + .012); ctx.lineWidth = .008; ctx.strokeStyle = '#5a3a1a'; ctx.stroke();
  if (full > .2 && o.fill !== 'empty') for (let i = 0; i < 3; i++) { const fx = x - .04 + i * .04, fy = y - .005 - (i % 2) * .01;
    if (o.fill === 'mango') { ctx.beginPath(); ctx.ellipse(fx, fy, .024, .03, .3, 0, TAU); fillStroke(ctx, '#ffa21a', .006); ctx.beginPath(); ctx.ellipse(fx - .006, fy - .01, .006, .009, .3, 0, TAU); ctx.fillStyle = 'rgba(255,250,210,.85)'; ctx.fill(); }
    else if (o.fill === 'rotten') { ctx.beginPath(); ctx.ellipse(fx, fy, .022, .026, .2, 0, TAU); fillStroke(ctx, i === 1 ? '#6a6250' : '#55503f', .006); circle(ctx, fx + .006, fy - .004, .006); ctx.fillStyle = '#2a2010'; ctx.fill(); }
    else if (o.fill === 'stones') { if (i === 1) { ctx.beginPath(); ctx.ellipse(fx, fy - .01, .03, .02, -.5, 0, TAU); fillStroke(ctx, '#8a6a3a', .006); } else { ctx.beginPath(); ctx.ellipse(fx, fy, .02, .016, .4, 0, TAU); fillStroke(ctx, '#8a8478', .006); } } } }
function fruitHand(ctx, k, p, b, side, o) { if (k !== (o.fruitHand || 'L')) return; const rot = o.fruit === 'rotten', st = o.fruit === 'stone';
  ctx.beginPath(); ctx.ellipse(p[0], p[1] - .03, st ? .032 : .028, st ? .024 : .036, .3, 0, TAU); fillStroke(ctx, st ? '#9aa0b4' : rot ? '#5e5646' : '#ffa21a', .007); if (!st && !rot) { ctx.beginPath(); ctx.ellipse(p[0] - .008, p[1] - .045, .007, .011, .3, 0, TAU); ctx.fillStyle = 'rgba(255,250,210,.85)'; ctx.fill(); }
  if (rot) { circle(ctx, p[0] + .008, p[1] - .04, .008); ctx.fillStyle = '#2a2010'; ctx.fill(); } else if (!st) { ctx.beginPath(); ctx.moveTo(p[0], p[1] - .066); ctx.lineTo(p[0] + .008, p[1] - .08); ctx.lineWidth = .006; ctx.strokeStyle = INK; ctx.stroke(); } }
function leafHand(ctx, k, p, b, side, o) { if (k !== (o.leafHand || 'L')) return; for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(p[0] + (i - 1) * .02, p[1] - .04); ctx.rotate((i - 1) * .5); ctx.beginPath(); ctx.ellipse(0, 0, .015, .04, 0, 0, TAU); fillStroke(ctx, ['#8a6a3a', '#a8803a', '#6a5030'][i], .005); ctx.restore(); } }


// ======================= "राजा के तीन सवाल": THE CAST =======================
// the king in disguise: no crown, a plain cream turban, a coarse brown shawl over a simple kurta — the same moustache and tilak
const KING_D = Object.assign({}, KING, { seed: 81, cols: ['#e8dcc4', '#e8dcc4'], hair: turban('#ece2c8'),
  outfit: both(longCoat('#e8dcc4', '#b8a888', { hem: -.2, buttons: 3, btn: '#8a7a5a' }), stole('#7a5a3a', '#5a4028')) });
// the hermit: a white top-knot, a long white beard, a sandal tilak, a saffron robe over one shoulder, rudraksha
const HERMIT = { cols: [BODY, BODY], hat: 'none', belt: false, tw: .25, sleeve: 0, legCol: '#e8862a', shoeCol: BODY, seed: 82,
  hair: (ctx, hx, hy, hr, lw) => { ctx.beginPath(); ctx.arc(hx, hy, hr + .012, Math.PI * 1.05, Math.PI * 1.95); ctx.quadraticCurveTo(hx + hr * .9, hy - hr * .2, hx + hr * .98, hy + hr * .35); ctx.lineTo(hx + hr * .85, hy + hr * .3); ctx.quadraticCurveTo(hx + hr * .75, hy - hr * .45, hx, hy - hr * .6); ctx.quadraticCurveTo(hx - hr * .75, hy - hr * .45, hx - hr * .85, hy + hr * .3); ctx.lineTo(hx - hr * .98, hy + hr * .35); ctx.quadraticCurveTo(hx - hr * .9, hy - hr * .2, hx - hr - .012, hy - hr * .1); ctx.closePath(); fillStroke(ctx, '#f2f0ea', lw);
    ctx.beginPath(); ctx.ellipse(hx, hy - hr * 1.18, hr * .32, hr * .26, 0, 0, TAU); fillStroke(ctx, '#f2f0ea', lw); ctx.strokeStyle = 'rgba(150,150,160,.5)'; ctx.lineWidth = .006; ctx.beginPath(); ctx.arc(hx, hy - hr * 1.18, hr * .18, .4, 3.6); ctx.stroke(); },
  headExtra: (ctx, hx, hy, hr, lw) => {
    ctx.beginPath(); ctx.moveTo(hx - hr * .92, hy + hr * .1); ctx.quadraticCurveTo(hx - hr * .9, hy + hr * 1.0, hx - hr * .3, hy + hr * 1.55); ctx.quadraticCurveTo(hx, hy + hr * 1.95, hx + hr * .3, hy + hr * 1.55); ctx.quadraticCurveTo(hx + hr * .9, hy + hr * 1.0, hx + hr * .92, hy + hr * .1);
    ctx.quadraticCurveTo(hx + hr * .55, hy + hr * .62, hx + hr * .2, hy + hr * .55); ctx.quadraticCurveTo(hx, hy + hr * .72, hx - hr * .2, hy + hr * .55); ctx.quadraticCurveTo(hx - hr * .55, hy + hr * .62, hx - hr * .92, hy + hr * .1); ctx.closePath(); fillStroke(ctx, '#f6f4ee', .011);
    ctx.strokeStyle = 'rgba(160,160,170,.45)'; ctx.lineWidth = .005; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(hx + i * hr * .25, hy + hr * .7); ctx.quadraticCurveTo(hx + i * hr * .2, hy + hr * 1.2, hx + i * hr * .1, hy + hr * 1.6); ctx.stroke(); }
    stache(ctx, hx, hy, '#f6f4ee', 1.05, -.012);
    ctx.beginPath(); ctx.moveTo(hx, hy - hr * .72); ctx.lineTo(hx, hy - hr * .38); ctx.lineWidth = .02; ctx.strokeStyle = '#f2d8a0'; ctx.lineCap = 'round'; ctx.stroke(); circle(ctx, hx, hy - hr * .36, .01); ctx.fillStyle = '#c0182a'; ctx.fill();
    ctx.strokeStyle = 'rgba(130,90,70,.35)'; ctx.lineWidth = .006; ctx.beginPath(); ctx.moveTo(hx - .05, hy - hr * .55); ctx.quadraticCurveTo(hx, hy - hr * .58, hx + .05, hy - hr * .55); ctx.stroke(); },
  outfit: (ctx, legP, lw, o) => { const top = -.62, hem = -.3, tw = (o.tw || .25) / 2;
    const tor = () => { ctx.beginPath(); ctx.moveTo(-tw, top + .02); ctx.quadraticCurveTo(-tw - .01, -.45, -tw + .005, hem); ctx.lineTo(tw - .005, hem); ctx.quadraticCurveTo(tw + .01, -.45, tw, top + .02); ctx.quadraticCurveTo(0, top - .03, -tw, top + .02); ctx.closePath(); };
    tor(); ctx.fillStyle = BODY; ctx.fill(); tor(); fillStroke(ctx, null, lw);
    const robe = () => { ctx.beginPath(); ctx.moveTo(tw + .01, top + .01); ctx.quadraticCurveTo(-tw * .2, -.5, -tw - .02, -.32); ctx.lineTo(-tw - .02, hem + .02); ctx.lineTo(tw + .02, hem + .02); ctx.lineTo(tw + .02, top + .05); ctx.closePath(); };
    robe(); ctx.fillStyle = '#e8862a'; ctx.fill(); ctx.save(); robe(); ctx.clip(); ctx.strokeStyle = 'rgba(120,50,0,.3)'; ctx.lineWidth = .008; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(tw - i * .04, top + .03 + i * .02); ctx.quadraticCurveTo(-i * .02, -.44 + i * .02, -tw, -.3 + i * .01); ctx.stroke(); } ctx.restore(); robe(); fillStroke(ctx, null, lw * .9);
    for (let i = 0; i < 13; i++) { const a = Math.PI * (.12 + i * .064); circle(ctx, Math.cos(a) * .07, top + .01 + Math.sin(a) * .065, .009); ctx.fillStyle = '#6a3a1e'; ctx.fill(); } } };
// the stranger: a red band round messy hair, stubble, a torn dark kurta; o.bandage wraps his arm and brow in white
const STRANGER2 = { cols: ['#3a4a3a', '#3a4a3a'], hat: 'none', belt: false, tw: .29, sleeve: .55, legCol: '#2a2a2a', shoeCol: '#2a1a10', seed: 83,
  hair: (ctx, hx, hy, hr, lw, o) => { hairCap('#1e1a1a', true)(ctx, hx, hy, hr, lw); ctx.beginPath(); ctx.moveTo(hx - hr * 1.0, hy - hr * .38); ctx.quadraticCurveTo(hx, hy - hr * .62, hx + hr * 1.0, hy - hr * .38); ctx.lineWidth = .03; ctx.strokeStyle = (o && o.bandage) ? '#f6f4ee' : '#b81a1a'; ctx.stroke(); if (o && o.bandage) { circle(ctx, hx + hr * .4, hy - hr * .5, .014); ctx.fillStyle = 'rgba(190,40,40,.75)'; ctx.fill(); } },
  headExtra: (ctx, hx, hy, hr, lw, o) => { ctx.save(); ctx.beginPath(); ctx.arc(hx, hy, hr, .15, Math.PI - .15); ctx.clip(); const R = rng(91); ctx.fillStyle = 'rgba(40,30,30,.45)'; for (let i = 0; i < 40; i++) { circle(ctx, hx + (R() - .5) * hr * 1.8, hy + hr * (.35 + R() * .6), .005); ctx.fill(); } ctx.restore();
    if (!(o && o.bandage)) { ctx.beginPath(); ctx.moveTo(hx + hr * .45, hy - hr * .3); ctx.lineTo(hx + hr * .6, hy + hr * .05); ctx.lineWidth = .012; ctx.strokeStyle = '#b81a1a'; ctx.stroke(); } },
  outfit: (ctx, legP, lw, o) => { const top = -.62, hem = -.22, tw = (o.tw || .29) / 2; const s = () => { ctx.beginPath(); ctx.moveTo(-tw, top + .02); ctx.quadraticCurveTo(-tw - .01, -.45, -tw - .03, hem); ctx.lineTo(-tw + .05, hem - .03); ctx.lineTo(-tw + .09, hem + .01); ctx.lineTo(tw + .03, hem); ctx.quadraticCurveTo(tw + .01, -.45, tw, top + .02); ctx.quadraticCurveTo(0, top - .03, -tw, top + .02); ctx.closePath(); };
    s(); ctx.fillStyle = '#3a4a3a'; ctx.fill(); ctx.save(); s(); ctx.clip(); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(tw * .3, top, .2, .5); ctx.fillStyle = 'rgba(160,30,30,.7)'; if (!o.bandage) { ctx.beginPath(); ctx.ellipse(tw * .4, -.45, .04, .06, .3, 0, TAU); ctx.fill(); } ctx.restore(); s(); fillStroke(ctx, null, lw);
    if (o.bandage) { for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(tw * .1, -.52 + k * .03); ctx.quadraticCurveTo(tw * .45, -.5 + k * .03, tw + .02, -.53 + k * .03); ctx.lineWidth = .02; ctx.strokeStyle = '#f6f4ee'; ctx.stroke(); } circle(ctx, tw * .5, -.48, .012); ctx.fillStyle = 'rgba(190,40,40,.7)'; ctx.fill(); } } };
// the scholars: pandits with shikhas and tilaks, or white pagdis; yellow and saffron shawls; one has a white beard
const SCHOLARS = [
  Object.assign({}, CHANAKYA, { seed: 84, outfit: (ctx, legP, lw, o) => { CHANAKYA.outfit(ctx, legP, lw, Object.assign({}, o, { shawl: false })); stole('#f2c83a', '#c8302a')(ctx, legP, lw, o); } }),
  Object.assign({}, MANTRI1, { seed: 85, hair: turban('#f2ecd8'), outfit: both(longCoat('#f6f0e0', '#c89a3a', { hem: -.18, buttons: 0 }), stole('#e8862a', '#f2c84a')) }),
  Object.assign({}, CHANAKYA, { seed: 86, headExtra: (ctx, hx, hy, hr, lw) => { CHANAKYA.headExtra(ctx, hx, hy, hr, lw); ctx.beginPath(); ctx.moveTo(hx - hr * .8, hy + hr * .3); ctx.quadraticCurveTo(hx, hy + hr * 1.6, hx + hr * .8, hy + hr * .3); ctx.quadraticCurveTo(hx, hy + hr * .8, hx - hr * .8, hy + hr * .3); fillStroke(ctx, '#e8e6e0', .01); } }),
  Object.assign({}, MANTRI2, { seed: 87, hair: turban('#c83a2a'), outfit: longCoat('#f2e8c8', '#c83a2a', { hem: -.2, buttons: 4 }) }),
  Object.assign({}, MANTRI3, { seed: 88, hair: turban('#2a5a8a') }),
];
// props
function kudalProp(ctx, k, p, b, side, o) { if (k !== 'R') return; const a = o.dig || 0, hx = p[0], hy = p[1], ex = hx + .12 + Math.sin(a) * .08, ey = -.02 - Math.max(0, Math.cos(a)) * .08;   // a hoe: a long handle from the hands to a blade at the soil
  ctx.beginPath(); ctx.moveTo(hx - .04, hy - .08); ctx.lineTo(ex, ey); ctx.lineWidth = .022; ctx.strokeStyle = '#8a5a30'; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineWidth = .006; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ex - .01, ey - .02); ctx.lineTo(ex + .09, ey + .01); ctx.lineTo(ex + .08, ey + .05); ctx.lineTo(ex - .02, ey + .02); ctx.closePath(); fillStroke(ctx, '#8a8e98', .007); }
function scrollProp(ctx, k, p, b, side, o) { if (k !== 'R') return; ctx.save(); ctx.translate(p[0], p[1] - .02); ctx.rotate(.5 * side); rrect(ctx, -.02, -.08, .04, .16, .015); fillStroke(ctx, '#f2e2b0', .007); ctx.fillStyle = '#c83a2a'; ctx.fillRect(-.022, -.01, .044, .02); ctx.restore(); }
function daggerProp(ctx, k, p, b, side, o) { if (o.daggerAt) { const [x, y] = o.daggerAt; ctx.save(); ctx.translate(x, y); ctx.rotate(o.daggerRot || 1.4); }
  else { if (k !== 'L') return; ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(-.4 * side); }
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(.025, -.07, .005, -.13); ctx.quadraticCurveTo(-.01, -.07, -.012, 0); ctx.closePath(); fillStroke(ctx, '#d8dce4', .006); rrect(ctx, -.02, 0, .04, .012, .004); fillStroke(ctx, '#c89a3a', .005); rrect(ctx, -.009, .012, .018, .05, .006); fillStroke(ctx, '#5a3018', .005); ctx.restore(); }
function lotaProp(ctx, k, p, b, side, o) { if (k !== (o.lotaHand || 'R')) return; const x = p[0], y = p[1] - .01; ctx.beginPath(); ctx.moveTo(x - .025, y - .06); ctx.lineTo(x + .025, y - .06); ctx.quadraticCurveTo(x + .05, y - .02, x + .035, y + .02); ctx.lineTo(x - .035, y + .02); ctx.quadraticCurveTo(x - .05, y - .02, x - .025, y - .06); ctx.closePath(); fillStroke(ctx, '#d8a83a', .007);
  if (o.pour) for (let i = 0; i < 4; i++) { const ph = ((o.t || 0) * 3 + i * .25) % 1; circle(ctx, x + .05 + ph * .02, y - .03 + ph * .15, .006); ctx.fillStyle = `rgba(150,200,255,${.8 * (1 - ph)})`; ctx.fill(); } }
function clothProp(ctx, k, p, b, side, o) { if (k !== 'L') return; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo(p[0] + .05, p[1] + .06, p[0] + .1 + Math.sin((o.t || 0) * 5) * .01, p[1] + .02); ctx.lineWidth = .018; ctx.strokeStyle = '#f6f4ee'; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineWidth = .004; ctx.strokeStyle = INK; ctx.stroke(); }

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


