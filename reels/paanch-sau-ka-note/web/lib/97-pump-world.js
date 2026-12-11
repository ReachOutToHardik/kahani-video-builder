// ---------- 3D world (three.js) for "पाँच सौ का नोट": a highway petrol pump at 1 a.m., a cab, a police jeep, the note ----------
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
const COURTG = new T3.Group(), FORG = new T3.Group(), JAILG = new T3.Group();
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

// ======================= "पाँच सौ का नोट": A HIGHWAY PETROL PUMP AT 1 A.M. =======================
// Layout (metres). The highway runs along x: the near carriageway z -13.5..-20 (traffic heading -x, the pump on its left),
// a planted median -20..-22, the far carriageway -22..-28.5. The forecourt: x -22..22, z -13.5..14.
// The canopy covers x -9..9, z -6.5..4.5. Islands (raised kerbs with dispensers) run along x at z -3.2 and z 1.8,
// each row split in two (x -6.6..-1.8 and 1.8..6.6); the canopy's columns stand on the islands at x ±4.2.
// The cab comes off the highway heading -x and stops in the lane between the rows at CABSTOP, its driver's side
// (right-hand drive) facing the z -3.2 row. The main dispenser D1 stands at (2.6, -3.2). Bablu's plastic chair and his
// own bare bulb are on the road side of the column at (-4.2, -3.2). The sales office's front wall is at z 9.5.
const PUMPG = new T3.Group(); SC.add(PUMPG);
const NOTE_L = 2;   // the layer for the note close-ups (drawn sharp over a soft background)

// ---- textures ----
TX.apron = canTex(512, 512, (g, w, h) => {   // a 4 m slab of broom-finished concrete: joints, oil drips, tyre scuffs
  const R = rng(9001); g.fillStyle = '#8c887f'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 220; i++) { g.fillStyle = R() < .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.04)'; g.fillRect(0, R() * h, w, 1 + R() * 2); }
  blotches(g, w, h, 26, ['rgba(40,38,34,A)', 'rgba(200,196,186,A)'], 20, 90, .22, 9002);
  for (let i = 0; i < 6; i++) { const x = R() * w, y = R() * h, r = 8 + R() * 26, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(20,18,16,.45)'); gr.addColorStop(1, 'rgba(20,18,16,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * .7, R() * 3, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(30,28,26,.18)'; g.lineWidth = 14; for (let i = 0; i < 3; i++) { const y = R() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 30, w * .6, y - 30, w, y + (R() - .5) * 40); g.stroke(); }
  g.fillStyle = 'rgba(30,28,26,.75)'; g.fillRect(0, 0, w, 4); g.fillRect(0, 0, 4, h); grainy(g, w, h, 14, 9003);
}, [11, 7]);
TX.asphalt = canTex(512, 512, (g, w, h) => {   // highway asphalt: aggregate, tar patches, a worn wheel track
  const R = rng(9011); g.fillStyle = '#3c3d42'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) { const v = R(); g.fillStyle = `rgba(${v < .5 ? '20,20,24' : '150,150,156'},${.25 + R() * .35})`; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
  blotches(g, w, h, 20, ['rgba(16,16,18,A)', 'rgba(110,110,116,A)'], 20, 80, .3, 9012); grainy(g, w, h, 12, 9013);
}, [320, 2]);
TX.fascia = canTex(2048, 128, (g, w, h) => {   // the canopy's sign band (no brand): white, a red stripe, the name in Devanagari
  g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8262a'; g.fillRect(0, h - 26, w, 26); g.fillStyle = '#2a8a3a'; g.fillRect(0, h - 34, w, 8);
  g.fillStyle = '#b81e22'; g.font = `700 64px ${DEVF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('हाईवे फ़्यूल स्टेशन', w * .3, h * .4); g.fillText('२४ घंटे सेवा', w * .78, h * .4);
  g.fillStyle = '#2a8a3a'; g.beginPath(); g.arc(w * .56, h * .4, 26, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w * .56, h * .4 - 16); g.quadraticCurveTo(w * .56 + 14, h * .4 + 4, w * .56, h * .4 + 16); g.quadraticCurveTo(w * .56 - 14, h * .4 + 4, w * .56, h * .4 - 16); g.fill();
}, [1, 1]); TX_TEXT.push(TX.fascia);
TX.dispBody = canTex(256, 512, (g, w, h) => {   // a dispenser's face: white upper, the display recess, a green band with the fuel's name, steel vents below
  g.fillStyle = '#eef0ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#22262a'; g.beginPath(); g.roundRect(22, 40, w - 44, 170, 12); g.fill();
  g.fillStyle = '#2a8a3a'; g.fillRect(0, 236, w, 64); g.fillStyle = '#fff'; g.font = `700 40px ${DEVF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('पेट्रोल', w / 2, 270);
  g.fillStyle = '#c8ccd0'; g.fillRect(16, 320, w - 32, 170); g.fillStyle = 'rgba(40,44,50,.6)'; for (let y = 334; y < 480; y += 14) g.fillRect(30, y, w - 60, 5);
  g.fillStyle = '#d8262a'; g.fillRect(0, h - 14, w, 14); grainy(g, w, h, 8, 9021);
}); TX_TEXT.push(TX.dispBody);
let DISP = { amt: 0, lit: 0, mode: 'idle', blink: 1 }, _dispKey = '';
function drawDisp(g, w, h) {   // the LCD: amount, litres, rate; 'stuck' shows dashes and an error code
  g.fillStyle = '#0c1410'; g.fillRect(0, 0, w, h); const amber = '#ffb43a', dim = 'rgba(255,180,58,.12)';
  g.font = `600 18px ${DEVF}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#9ad8b0';
  g.fillText('रुपये ₹', 12, 26); g.fillText('लीटर', 12, 92); g.fillText('दर', 12, 150);
  g.textAlign = 'right'; g.font = '700 50px Poppins';
  const row = (txt, y, on = true) => { g.fillStyle = dim; g.fillText('888.88', w - 12, y); if (on) { g.fillStyle = amber; g.fillText(txt, w - 12, y); } };
  if (DISP.mode === 'stuck') { row('- - - -', 50, DISP.blink); row('E - 07', 116, DISP.blink); }
  else { row(DISP.amt.toFixed(2), 50); row(DISP.lit.toFixed(2), 116); }
  g.font = '700 26px Poppins'; g.fillStyle = '#7ad89a'; g.fillText('104.21', w - 12, 156);
}
TX.disp = canTex(256, 176, drawDisp); TX_TEXT.push(TX.disp);
TX.dispStatic = canTex(256, 176, (g, w, h) => { const s = DISP; DISP = { amt: 0, lit: 0, mode: 'idle' }; drawDisp(g, w, h); DISP = s; }); TX_TEXT.push(TX.dispStatic);
function setDisp(o) { DISP = Object.assign({ amt: 0, lit: 0, mode: 'idle', blink: 1 }, o); const k = JSON.stringify(DISP); if (k !== _dispKey) { _dispKey = k; reTex(TX.disp); } }
TX.price = canTex(256, 512, (g, w, h) => {   // the price totem: the name, then LED prices on black
  g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8262a'; g.fillRect(0, 0, w, 110); g.fillStyle = '#fff'; g.font = `700 40px ${DEVF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('हाईवे', w / 2, 38); g.fillText('फ़्यूल', w / 2, 82);
  for (const [i, [nm, pr]] of [['पेट्रोल', '104.21'], ['डीज़ल', '92.15'], ['पावर', '112.40']].entries()) { const y = 140 + i * 120;
    g.fillStyle = '#2a8a3a'; g.fillRect(14, y, w - 28, 34); g.fillStyle = '#fff'; g.font = `700 26px ${DEVF}`; g.fillText(nm, w / 2, y + 18);
    g.fillStyle = '#0a0a0c'; g.fillRect(14, y + 38, w - 28, 66); g.fillStyle = '#ff3a2a'; g.font = '700 52px Poppins'; g.fillText(pr, w / 2, y + 73); }
}); TX_TEXT.push(TX.price);
TX.office = canTex(1024, 128, (g, w, h) => { g.fillStyle = '#1e6a34'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `700 62px ${DEVF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('बिक्री कार्यालय', w / 2, h / 2 + 4); g.strokeStyle = '#f2c830'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); }); TX_TEXT.push(TX.office);
function noticeTex(lines, bg, fg, seed) { const t = canTex(256, 192, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, i) => { g.font = `700 ${i ? 26 : 38}px ${DEVF}`; g.fillText(l, w / 2, 50 + i * 52); }); grainy(g, w, h, 10, seed); }); TX_TEXT.push(t); return t; }
TX.noSmoke = noticeTex(['धूम्रपान निषेध', 'आग से दूर रहें'], '#fff6e0', '#c8202a', 9031);
TX.noPhone = noticeTex(['मोबाइल बंद रखें', 'ईंधन भरते समय'], '#fff6e0', '#1a3a8a', 9032);
TX.cash = noticeTex(['नकद / UPI', 'रसीद ज़रूर लें'], '#f2f8ff', '#1e6a34', 9033);
TX.clock = canTex(256, 256, (g, w, h) => { g.fillStyle = '#fbfaf4'; g.beginPath(); g.arc(128, 128, 124, 0, TAU); g.fill(); g.lineWidth = 10; g.strokeStyle = '#1a1a1e'; g.stroke();
  g.fillStyle = '#1a1a1e'; g.font = '700 30px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) { const a = i / 12 * TAU; g.fillText(String(i), 128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); }
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, r0 = i % 5 ? 112 : 106; g.lineWidth = i % 5 ? 2 : 4; g.beginPath(); g.moveTo(128 + Math.sin(a) * r0, 128 - Math.cos(a) * r0); g.lineTo(128 + Math.sin(a) * 118, 128 - Math.cos(a) * 118); g.stroke(); } });
TX.plateY = canTex(256, 64, (g, w, h) => { g.fillStyle = '#f2c818'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#111'; g.font = '700 38px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('UP 32 T 4471', w / 2, h / 2 + 2); });
TX.plateW = canTex(256, 64, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#111'; g.font = '700 38px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('UP 32 G 0112', w / 2, h / 2 + 2); });
TX.police = canTex(1024, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#1a3a9a'; g.fillRect(0, 30, w, 68); g.fillStyle = '#d8202a'; g.fillRect(0, 98, w, 14);
  g.fillStyle = '#fff'; g.font = `700 56px ${DEVF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('पुलिस  112', w / 2, 66); }); TX_TEXT.push(TX.police);
TX.truckArt = canTex(512, 512, (g, w, h) => {   // a truck's painted tailboard: flowers, eyes, "हॉर्न ओके प्लीज़"
  const R = rng(9041); g.fillStyle = '#f2b818'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8202a'; g.fillRect(0, 0, w, 60); g.fillRect(0, h - 60, w, 60);
  for (let i = 0; i < 14; i++) { const x = 20 + i * 36; g.fillStyle = ['#1a7a3a', '#1a3a9a', '#e83a8a'][i % 3]; g.beginPath(); g.moveTo(x, 60); g.lineTo(x + 18, 96); g.lineTo(x + 36, 60); g.fill(); }
  g.fillStyle = '#1a3a9a'; g.font = `700 64px ${DEVF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('हॉर्न ओके', w / 2, 200); g.fillText('प्लीज़', w / 2, 280);
  for (const x of [120, 392]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, 370, 46, 24, 0, 0, TAU); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(x, 370, 16, 0, TAU); g.fill(); }
  g.fillStyle = '#d8202a'; g.font = `700 30px ${DEVF}`; g.fillText('बुरी नज़र वाले तेरा मुँह काला', w / 2, 430); grainy(g, w, h, 12, 9042);
}); TX_TEXT.push(TX.truckArt);

// ---- the ₹500 note (a stylised, unbranded design), the kajal word on its blank edge, the phone's call screen ----
TX.note = canTex(1024, 450, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#b8b4a6'); gr.addColorStop(.5, '#a8a698'); gr.addColorStop(1, '#9c9a90'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(80,90,70,.25)'; g.lineWidth = 1.4; for (let i = 0; i < 70; i++) { g.beginPath(); for (let x = 260; x <= w; x += 8) g.lineTo(x, 40 + i * 5.4 + Math.sin(x * .03 + i * .4) * 9); g.stroke(); }   // guilloché
  g.fillStyle = '#f2efe4'; g.fillRect(0, 0, 250, h);   // the blank edge with the watermark field
  g.fillStyle = 'rgba(160,150,130,.18)'; g.beginPath(); g.ellipse(125, 205, 70, 90, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(70,150,110,.9)'; g.lineWidth = 9; g.setLineDash([22, 10]); g.beginPath(); g.moveTo(600, 0); g.lineTo(600, h); g.stroke(); g.setLineDash([]);   // the thread
  g.fillStyle = '#5a4a5a'; g.font = '800 120px Poppins'; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillText('500', w - 30, h - 34);
  g.font = '800 58px Poppins'; g.textAlign = 'left'; g.fillText('500', 278, 84); g.font = `700 44px ${DEVF}`; g.fillText('₹ ५००', 640, 84);
  g.font = `700 38px ${DEVF}`; g.fillStyle = '#4a3a4a'; g.fillText('पाँच सौ रुपये', 300, 170);
  g.strokeStyle = '#6a4a4a'; g.lineWidth = 4; g.beginPath(); g.moveTo(640, 330); for (let k = 0; k < 7; k++) { g.lineTo(650 + k * 26, 290 - (k % 2) * 14); g.lineTo(662 + k * 26, 330); } g.stroke(); g.strokeRect(640, 330, 190, 28);   // a fort's battlements
  g.fillStyle = 'rgba(200,60,80,.45)'; g.beginPath(); g.arc(470, 300, 46, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(40,30,40,.55)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  grainy(g, w, h, 16, 9051);
});
TX.noteGlow = canTex(1024, 450, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const gr = g.createRadialGradient(125, 205, 10, 125, 205, 110); gr.addColorStop(0, 'rgba(255,246,220,.9)'); gr.addColorStop(1, 'rgba(255,246,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, 260, h);
  g.fillStyle = 'rgba(120,110,90,.55)'; g.font = '800 46px Poppins'; g.textAlign = 'center'; g.fillText('500', 125, 222); g.fillStyle = 'rgba(255,240,210,.18)'; g.fillRect(250, 0, w, h); });
let MSGP = 0;
TX.msg = canTex(1024, 450, (g, w, h) => {   // "मदद" in kajal on the blank edge: thick, smudged, a little crooked; revealed left to right by MSGP
  g.clearRect(0, 0, w, h); if (MSGP <= 0) return; g.save(); g.beginPath(); g.rect(0, 0, 18 + 230 * MSGP, h); g.clip();
  g.translate(128, 330); g.rotate(-.12); g.font = `800 86px ${DEVF}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.filter = 'blur(6px)'; g.fillStyle = 'rgba(30,26,30,.35)'; g.fillText('मदद', 6, 6); g.filter = 'none';
  g.fillStyle = 'rgba(18,16,20,.92)'; g.fillText('मदद', 0, 0); g.lineWidth = 3; g.strokeStyle = 'rgba(18,16,20,.6)'; g.strokeText('मदद', 2, 1); g.restore();
}); TX_TEXT.push(TX.msg);
let CALLS = -1;
TX.screen = canTex(240, 480, (g, w, h) => {   // the call screen: 112, "calling", the timer, the red button
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#16304a'); gr.addColorStop(1, '#0a1420'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 76px Poppins'; g.fillText('112', w / 2, 120);
  g.font = `600 24px ${DEVF}`; g.fillStyle = '#9ad8b0'; g.fillText('आपातकालीन सेवा', w / 2, 178);
  const s = Math.max(0, CALLS); g.font = '600 36px Poppins'; g.fillStyle = '#e8f0ff'; g.fillText(`${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`, w / 2, 232);
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.arc(52 + (i % 3) * 68, 300 + Math.floor(i / 3) * 62, 22, 0, TAU); g.fill(); }
  g.fillStyle = '#e8302a'; g.beginPath(); g.arc(w / 2, 432, 30, 0, TAU); g.fill();
}); TX_TEXT.push(TX.screen);
function setCall(s) { s = Math.floor(s); if (s !== CALLS) { CALLS = s; reTex(TX.screen); } }
TX.vest = canTex(256, 256, (g, w, h) => { g.fillStyle = '#ff7a1a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) { g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 4) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x, 0, 1, h); } grainy(g, w, h, 14, 9061); });

// ---- materials ----
const MP = {
  apron: TM({ map: TX.apron }), road: TM({ map: TX.asphalt }), grass: TM({ color: 0x4a9a3a }), kerb: TM({ color: 0xe8e4da }), kerbY: TM({ color: 0xf2c830 }), kerbK: TM({ color: 0x1e1e22 }),
  white: TM({ color: 0xf2f2ea }), canopy: TM({ color: 0xe6e6e0 }), soffit: TM({ color: 0x8a909c }), led: new T3.MeshBasicMaterial({ color: 0xf6f9ff }), fascia: new T3.MeshBasicMaterial({ map: TX.fascia, color: 0xe8e8e8 }),
  col: TM({ color: 0xd8dadc }), colRed: TM({ color: 0xd8262a }), green: TM({ color: 0x2a8a3a }), red: TM({ color: 0xd8262a }), dark: TM({ color: 0x24272c }), steel: new T3.MeshStandardMaterial({ color: 0xaab2ba, roughness: .3, metalness: .4, emissive: 0x101214 }),
  dispBody: TM({ map: TX.dispBody }), disp: new T3.MeshBasicMaterial({ map: TX.disp }), dispS: new T3.MeshBasicMaterial({ map: TX.dispStatic }), hose: TM({ color: 0x141416 }),
  price: new T3.MeshBasicMaterial({ map: TX.price, color: 0xeeeeee }), office: new T3.MeshBasicMaterial({ map: TX.office }), noSmoke: TM({ map: TX.noSmoke }), noPhone: TM({ map: TX.noPhone }), cash: TM({ map: TX.cash }),
  wallO: TM({ map: TX.walls[4] }), glassLit: new T3.MeshBasicMaterial({ color: 0xbfe0d8, transparent: true, opacity: .55 }), inside: new T3.MeshBasicMaterial({ color: 0xf0e2b8 }), clock: new T3.MeshBasicMaterial({ map: TX.clock }),
  bucket: TM({ color: 0xe0202a }), sand: TM({ color: 0xd8b878 }), tube: new T3.MeshBasicMaterial({ color: 0xf0fff8 }), bulb: new T3.MeshBasicMaterial({ color: 0xffe2a0 }),
  chair: TM({ color: 0xf0f0ea }), chairB: TM({ color: 0x2a6ac8 }), wood: TM({ color: 0x8a5a32 }), steelT: TM({ color: 0xc8ccd0 }), pot: TM({ color: 0xc86a3a }),
  trunk: TM({ color: 0x6a4428 }), lv1: TM({ color: 0x2e8a3e }), lv2: TM({ color: 0x3aa04a }), lv3: TM({ color: 0x247a40 }), oleander: TM({ color: 0xff6aa8 }), hill: TM({ color: 0x2c5a4a }), hill2: TM({ color: 0x3a6a5a }),
  car: TM({ color: 0xf4f4f0 }), carDark: TM({ color: 0x1c1e22 }), carTrim: TM({ color: 0x2a2c30 }), chrome: new T3.MeshStandardMaterial({ color: 0xd0d6dc, roughness: .2, metalness: .6, emissive: 0x202428 }),
  tint: new T3.MeshStandardMaterial({ color: 0x1c2638, roughness: .08, metalness: .55, transparent: true, opacity: .6, depthWrite: false, emissive: 0x0a1018 }), tyre: TM({ color: 0x141416 }), rim: TM({ color: 0xb8bec4 }), glass: new T3.MeshStandardMaterial({ color: 0x8aa0c0, roughness: .05, metalness: .3, transparent: true, opacity: .16, depthWrite: false, side: T3.DoubleSide }),
  seat: TM({ color: 0x3a3a40 }), seatB: TM({ color: 0xc8b89a }), dash: TM({ color: 0x26282c }), headL: new T3.MeshBasicMaterial({ color: 0xfff6d8 }), tail: new T3.MeshBasicMaterial({ color: 0xff2a2a }),
  plateY: new T3.MeshBasicMaterial({ map: TX.plateY, color: 0xdddddd }), plateW: new T3.MeshBasicMaterial({ map: TX.plateW, color: 0xdddddd }), police: TM({ map: TX.police, transparent: true }),
  lbRed: new T3.MeshBasicMaterial({ color: 0xff2a2a }), lbBlue: new T3.MeshBasicMaterial({ color: 0x2a6aff }),
  truck: TM({ color: 0x2a6ab8 }), truckCab: TM({ color: 0xe8a018 }), tarp: TM({ color: 0x3a6a4a }), truckArt: TM({ map: TX.truckArt }),
  note: new T3.MeshStandardMaterial({ map: TX.note, roughness: .8, side: T3.DoubleSide, emissive: 0xffffff, emissiveMap: TX.note, emissiveIntensity: .5 }),
  noteGlow: new T3.MeshBasicMaterial({ map: TX.noteGlow, transparent: true, blending: T3.AdditiveBlending, depthWrite: false, opacity: 0 }),
  msg: new T3.MeshBasicMaterial({ map: TX.msg, transparent: true, depthWrite: false }),
  screen: new T3.MeshBasicMaterial({ map: TX.screen }), phone: TM({ color: 0x18181c }), vest: TM({ map: TX.vest, color: 0xffffff }), strip: TM({ color: 0xe8eef2 }), shirt: TM({ color: 0x7aa6e0 }),
};

// ---- the ground: grass to the horizon, the highway with its median and markings, the forecourt apron ----
plane(1600, 1600, MP.grass, 0, -.02, 0, PUMPG, { rx: -Math.PI / 2, recv: true });
for (const [z0, z1] of [[-13.5, -20], [-22, -28.5]]) { plane(1400, z0 - z1, MP.road, 0, 0, (z0 + z1) / 2, PUMPG, { rx: -Math.PI / 2 });
  for (const z of [z0 - .25, z1 + .25]) plane(1400, .15, MP.white, 0, .006, z, PUMPG, { rx: -Math.PI / 2 });
  for (let k = 0; k < 120; k++) plane(3, .14, MP.white, -300 + k * 6, .006, (z0 + z1) / 2, PUMPG, { rx: -Math.PI / 2 }); }
rb(1400, .22, 2, .08, MP.kerb, 0, 0, -21, PUMPG, { cast: false }); plane(1400, 1.8, TM({ color: 0x5a4a34 }), 0, .225, -21, PUMPG, { rx: -Math.PI / 2 });
{ const R = rng(9101); for (let i = 0; i < 160; i++) { const x = -160 + i * 2 + R(); blob(.7 + R() * .3, i % 3 ? MP.lv2 : MP.lv1, x, .7, -21, PUMPG, { seed: 9100 + i, amp: .35, sy: .75, det: 2, cast: false }); if (i % 2) blob(.18, MP.oleander, x + .2, 1.2 + R() * .3, -21 + (R() - .5) * .8, PUMPG, { seed: 9400 + i, amp: .3, det: 1, cast: false }); } }
plane(44, 27.5, MP.apron, 0, .01, .25, PUMPG, { rx: -Math.PI / 2 });
for (const x of [-22, 22]) rb(.3, .25, 27.5, .06, MP.kerbY, x, 0, .25, PUMPG);
rb(44, .25, .3, .06, MP.kerbY, 0, 0, 14, PUMPG);

// ---- the canopy: a deep sign band, a ribbed soffit full of LED panels, four clad columns ----
const CAN = { x0: -9, x1: 9, z0: -6.5, z1: 4.5, y: 5.6 };
rb(18.2, 1.15, 11.2, .1, MP.canopy, 0, CAN.y, -1, PUMPG);
for (const sz of [-1, 1]) panel(18.0, .95, .02, MP.fascia, 0, CAN.y + .58, -1 + sz * 5.62, PUMPG, { ry: sz > 0 ? 0 : Math.PI });
for (const sx of [-1, 1]) panel(11.0, .95, .02, MP.fascia, sx * 9.12, CAN.y + .58, -1, PUMPG, { ry: sx * Math.PI / 2 });
plane(17.9, 10.9, MP.soffit, 0, CAN.y - .01, -1, PUMPG, { rx: Math.PI / 2, cast: false });
const LEDS = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const x = -7.5 + i * 3, z = -5 + j * 2.75; LEDS.push([x, z]); panel(1.2, .6, .05, MP.led, x, CAN.y - .03, z, PUMPG, { rx: Math.PI / 2 }); glowSprite(0xeef4ff, 1.6, PUMPG, x, CAN.y - .12, z, .55); }
const CANL = []; for (const [x, z] of [[-5, -4], [5, -4], [-5, 2], [5, 2], [0, -1]]) CANL.push(pointL(0xe8f0ff, 0, 16, 1.2, x, CAN.y - .4, z, PUMPG));
const CANSPOT = new T3.SpotLight(0xf0f4ff, 0, 30, 1.25, .9, 1.0); CANSPOT.position.set(1, CAN.y - .3, -1.5); CANSPOT.target.position.set(.5, 0, -1.2); CANSPOT.castShadow = true; CANSPOT.shadow.mapSize.set(2048, 2048); CANSPOT.shadow.bias = -.0004; CANSPOT.shadow.normalBias = .03; PUMPG.add(CANSPOT); PUMPG.add(CANSPOT.target); LIGHTS.push(CANSPOT);
for (const x of [-4.2, 4.2]) for (const z of [-3.2, 1.8]) { rb(.62, CAN.y, .62, .08, MP.col, x, 0, z, PUMPG); rb(.66, .5, .66, .08, MP.colRed, x, .2, z, PUMPG); for (let k = 0; k < 3; k++) rb(.64, .06, .64, .02, MP.colRed, x, 2.0 + k * 1.2, z, PUMPG); }

// ---- the islands and dispensers ----
function dispenser(x, z, live) {   // a two-sided dispenser: plinth, cabinet, display on each face, header, nozzle holsters at the ends
  const G = new T3.Group(); G.position.set(x, .2, z); PUMPG.add(G);
  rb(1.3, .12, .62, .03, MP.dark, 0, 0, 0, G); rb(1.15, 1.95, .52, .05, MP.white, 0, .12, 0, G);
  for (const sz of [-1, 1]) { panel(1.05, 1.85, .04, MP.dispBody, 0, 1.08, sz * .265, G, { ry: sz > 0 ? 0 : Math.PI }); panel(.82, .56, .02, live ? MP.disp : MP.dispS, 0, 1.6, sz * .272, G, { ry: sz > 0 ? 0 : Math.PI }); }
  rb(1.2, .36, .56, .05, MP.green, 0, 2.07, 0, G); rb(1.22, .05, .58, .02, MP.red, 0, 2.43, 0, G);
  for (const sx of [-1, 1]) { rb(.1, .32, .18, .03, MP.dark, sx * .62, .95, 0, G); rodBetween([sx * .5, 2.1, 0], [sx * .7, 2.0, 0], .03, MP.dark, G); }
  return G;
}
function nozzle(parent) {   // a fuel nozzle: a black grip, a trigger guard, a steel spout bent down
  const N = new T3.Group(); parent.add(N);
  rb(.06, .2, .05, .02, MP.dark, 0, -.1, 0, N, { rz: .25 }); put(new T3.TorusGeometry(.055, .009, 6, 14, Math.PI), MP.steel, .02, -.06, 0, N, { rz: Math.PI });
  tubeP([[0, .08, 0], [.08, .12, 0], [.2, .1, 0], [.26, .03, 0]], .012, MP.steel, N, { rs: 6 }); return N;
}
for (const z of [-3.2, 1.8]) for (const [x0, x1] of [[-6.6, -1.8], [1.8, 6.6]]) { rb(x1 - x0, .2, 1.3, .1, MP.kerb, (x0 + x1) / 2, 0, z, PUMPG); for (let k = 0; k < 9; k++) rb(.5, .21, 1.32, .02, k % 2 ? MP.kerbK : MP.kerbY, x0 + .3 + k * (x1 - x0 - .6) / 8, 0, z, PUMPG, { cast: false }); }
const D1 = dispenser(2.6, -3.2, true); dispenser(5.4, -3.2); dispenser(-2.6, -3.2); dispenser(-5.4, -3.2); dispenser(2.6, 1.8); dispenser(5.4, 1.8); dispenser(-2.6, 1.8); dispenser(-5.4, 1.8);
for (const [x, z] of [[-5.4, 1.8], [2.6, 1.8], [-2.6, -3.2]]) { const n = nozzle(PUMPG); n.position.set(x - .62, 1.18, z + .12); n.rotation.y = Math.PI / 2; tubeP([[x - .7, 2.0, z], [x - .9, 1.3, z + .1], [x - .82, .55, z + .2], [x - .66, 1.0, z + .14]], .022, MP.hose, PUMPG, { rs: 6 }); }
// D1's nozzle and hose: either on its holster or in the cab's filler (set in setMood)
const NOZ = nozzle(PUMPG);
const HOSE_H = tubeP([[2.0, 2.0, -3.2], [1.75, 1.2, -3.0], [1.85, .45, -2.85], [1.98, .95, -3.05]], .022, MP.hose, PUMPG, { rs: 6 });
let HOSE_T = null;
// sand buckets on a red stand, an extinguisher, a water drum on each island's end
for (const [x, z] of [[-9.8, -5.2], [9.8, 3.4]]) { rb(.08, 1.4, .08, .02, MP.red, x, 0, z - .5, PUMPG); rb(.08, 1.4, .08, .02, MP.red, x, 0, z + .5, PUMPG); rb(.08, .06, 1.1, .02, MP.red, x, 1.32, z, PUMPG);
  for (let k = 0; k < 3; k++) { lathe([[0, 0], [.12, 0], [.15, .26], [0, .26]], MP.bucket, x + .05, 1.04, z - .34 + k * .34, PUMPG, { seg: 14 }); cyl(.14, .14, .01, MP.sand, x + .05, 1.29, z - .34 + k * .34, PUMPG, { seg: 14 }); }
  cyl(.11, .11, .62, MP.red, x + .25, .2, z + .75, PUMPG, { seg: 14 }); rb(.12, .08, .06, .02, MP.dark, x + .25, .82, z + .75, PUMPG); }
// Bablu's corner: a moulded plastic chair, a stool with a steel tumbler and a cash pouch, his own bulb on a bracket off the column
const BCHAIR = [-3.05, 0, -4.35];
{ const C = new T3.Group(); C.position.set(BCHAIR[0], 0, BCHAIR[2]); C.rotation.y = Math.PI / 2; PUMPG.add(C);
  rb(.46, .05, .44, .06, MP.chair, 0, .43, 0, C); for (const dx of [-.19, .19]) for (const dz of [-.18, .18]) rodBetween([dx * 1.1, 0, dz * 1.1], [dx, .44, dz], .022, MP.chair, C);
  rb(.46, .42, .05, .06, MP.chair, 0, .5, -.22, C, { rx: -.12 }); for (const sx of [-1, 1]) rb(.05, .04, .36, .02, MP.chair, sx * .23, .66, -.03, C); }
rb(.34, .45, .34, .03, MP.wood, -2.35, 0, -4.75, PUMPG); lathe([[0, 0], [.035, 0], [.042, .11], [0, .11]], MP.steelT, -2.4, .45, -4.72, PUMPG, { seg: 12 }); rb(.16, .05, .1, .02, TM({ color: 0x6a3a1e }), -2.28, .45, -4.8, PUMPG);
rodBetween([-4.2, 2.95, -3.52], [-4.2, 2.95, -3.9], .02, MP.dark, PUMPG); rodBetween([-4.2, 2.95, -3.9], [-4.2, 2.72, -3.9], .006, MP.dark, PUMPG);
lathe([[0, 0], [.05, .03], [.055, .08], [.02, .12], [0, .12]], MP.bulb, -4.2, 2.6, -3.9, PUMPG, { cast: false });
const BULBP = [-4.2, 2.64, -3.9], BULBS = glowSprite(0xffd890, 1.5, PUMPG, ...BULBP, .95), BULBL = pointL(0xffc880, 0, 7, 1.5, -4.2, 2.55, -4.0, PUMPG);
// the price totem by the entrance
{ const x = -14, z = -10.8; rb(.4, 2.2, .4, .05, MP.dark, x, 0, z, PUMPG); rb(1.6, 3.4, .35, .06, MP.white, x, 2.2, z, PUMPG); panel(1.5, 3.0, .03, MP.price, x, 3.9, z - .18, PUMPG, { ry: Math.PI }); glowSprite(0xffffff, 5, PUMPG, x, 3.9, z - .5, .18); }
{ const x = 14, z = -10.8; rb(.4, 2.2, .4, .05, MP.dark, x, 0, z, PUMPG); rb(1.6, 3.4, .35, .06, MP.white, x, 2.2, z, PUMPG); panel(1.5, 3.0, .03, MP.price, x, 3.9, z - .18, PUMPG, { ry: Math.PI }); }

// ---- the sales office: plaster, a lit counter window, a door, a sign, the clock, notices, a bench, plants, an air machine ----
const OFFZ = 9.5;
wrb(14, 3.6, 4.5, .06, MP.wallO, 0, 0, OFFZ + 2.25, PUMPG, 2, 2.9); rb(14.4, .3, 4.9, .05, MP.kerb, 0, 3.6, OFFZ + 2.25, PUMPG); rb(14.6, .12, 1.4, .03, MP.green, 0, 2.95, OFFZ - .6, PUMPG);
panel(6.2, .82, .03, MP.office, -1.2, 3.25, OFFZ - .02, PUMPG, { ry: Math.PI });
panel(3.4, 1.4, .04, MP.inside, -3.8, 1.55, OFFZ - .015, PUMPG, { ry: Math.PI }); panel(3.4, 1.4, .04, MP.glassLit, -3.8, 1.55, OFFZ - .03, PUMPG, { ry: Math.PI });
rb(3.6, .08, .45, .02, MP.wood, -3.8, .82, OFFZ - .2, PUMPG); for (let k = 0; k < 5; k++) rodBetween([-5.4 + k * .8, .85, OFFZ - .05], [-5.4 + k * .8, 2.25, OFFZ - .05], .012, MP.dark, PUMPG);
rb(1.1, 2.2, .06, .02, TM({ color: 0x7a5a3a }), 1.4, 0, OFFZ - .03, PUMPG); rb(.08, .04, .06, .01, MP.chrome, 1.8, 1.05, OFFZ - .09, PUMPG);
panel(1.6, .06, .02, MP.tube, -3.8, 2.6, OFFZ - .08, PUMPG, { ry: Math.PI }); glowSprite(0xe8fff4, 3, PUMPG, -3.8, 2.55, OFFZ - .3, .5); const OFFL = pointL(0xe8fff0, 0, 9, 1.4, -3.8, 2.4, OFFZ - .8, PUMPG);
const CLOCKP = [3.4, 2.35, OFFZ - .06];
panel(.62, .62, .31, MP.clock, CLOCKP[0], CLOCKP[1], CLOCKP[2], PUMPG, { ry: Math.PI }); put(new T3.TorusGeometry(.31, .025, 8, 32), MP.dark, CLOCKP[0], CLOCKP[1], CLOCKP[2] + .01, PUMPG);
const CLK = new T3.Group(); CLK.position.set(CLOCKP[0], CLOCKP[1], CLOCKP[2] - .02); CLK.rotation.y = Math.PI; PUMPG.add(CLK);
const HAND_H = new T3.Group(), HAND_M = new T3.Group(), HAND_S = new T3.Group(); [HAND_H, HAND_M, HAND_S].forEach((g, i) => { CLK.add(g); g.position.z = .005 + i * .004; });
rb(.026, .15, .008, .004, MP.dark, 0, -.02, 0, HAND_H, { cast: false }); rb(.018, .24, .008, .004, MP.dark, 0, -.02, 0, HAND_M, { cast: false }); rb(.006, .25, .006, .002, MP.red, 0, -.04, 0, HAND_S, { cast: false });
function setClock(min) { const h = (1 + min / 60) % 12; HAND_H.rotation.z = -h / 12 * TAU; HAND_M.rotation.z = -(min % 60) / 60 * TAU; HAND_S.rotation.z = -((min * 60) % 60) / 60 * TAU; }
panel(.7, .52, .02, MP.noSmoke, 4.9, 1.7, OFFZ - .02, PUMPG, { ry: Math.PI }); panel(.7, .52, .02, MP.noPhone, 5.8, 1.7, OFFZ - .02, PUMPG, { ry: Math.PI }); panel(.7, .52, .02, MP.cash, -6.2, 1.9, OFFZ - .02, PUMPG, { ry: Math.PI });
rb(1.8, .06, .45, .02, MP.wood, 3.6, .45, OFFZ - .45, PUMPG); for (const dx of [-.8, .8]) rb(.06, .45, .4, .02, MP.dark, 3.6 + dx, 0, OFFZ - .45, PUMPG);
for (const x of [-6.6, -.4, 6.4]) { lathe([[0, 0], [.22, 0], [.3, .5], [0, .5]], MP.pot, x, 0, OFFZ - .45, PUMPG, { seg: 14 }); blob(.42, MP.lv2, x, .95, OFFZ - .45, PUMPG, { seed: 9200 + x * 10, amp: .35, det: 2 }); }
{ const x = 9.5, z = 7.6; rb(.6, 1.3, .45, .08, MP.red, x, 0, z, PUMPG); panel(.4, .3, .03, MP.dispS, x, 1.0, z - .23, PUMPG, { ry: Math.PI }); tubeP([[x + .3, 1.0, z], [x + .6, .4, z - .2], [x + .4, .1, z - .5], [x + .2, .5, z - .3]], .018, MP.hose, PUMPG, { rs: 6 }); }
{ const x = -9.2, z = 8.2; cyl(.32, .32, .9, TM({ color: 0x2a6ac8 }), x, 0, z, PUMPG, { seg: 16 }); rb(.3, .25, .2, .04, MP.white, x, .9, z, PUMPG); }

// ---- a parked truck by the boundary (painted tailboard toward the forecourt), and trucks passing on the highway ----
function truck(parent, body, cab) {   // a 10-wheeler: a cab with a sun visor, a high wooden body under a tarp, lights; built facing +x, its back at x 0
  const T = new T3.Group(); parent.add(T);
  rb(7.6, .3, 2.3, .05, MP.dark, 3.8, .55, 0, T); rb(5.6, 2.2, 2.4, .08, body, 2.9, .85, 0, T); arcRoof(2.2, 5.6, 2.4, MP.tarp, 2.9, 3.4, 0, T);
  rb(1.9, 1.9, 2.3, .22, cab, 6.75, .85, 0, T); rb(.3, .14, 2.4, .04, MP.chrome, 7.7, 2.6, 0, T); panel(1.6, .7, .1, MP.carDark, 7.71, 2.05, 0, T, { ry: Math.PI / 2 });
  for (const x of [1.2, 2.4, 6.6]) for (const sz of [-1, 1]) put(new T3.CylinderGeometry(.5, .5, .32, 18).rotateX(Math.PI / 2), MP.tyre, x, .5, sz * 1.0, T);
  panel(2.3, 2.1, .04, MP.truckArt, -.01, 1.95, 0, T, { ry: -Math.PI / 2 });
  const hl = [-1, 1].map(sz => glowSprite(0xfff0c8, 1.4, T, 7.75, 1.2, sz * .9, .9)), tl = [-1, 1].map(sz => glowSprite(0xff3020, .8, T, -.05, .9, sz * 1.0, .8));
  return { T, hl, tl };
}
const PARKT = truck(PUMPG, MP.truck, MP.truckCab); PARKT.T.position.set(13.5, 0, 5.5); PARKT.T.rotation.y = -Math.PI / 2 + .25; PARKT.hl.forEach(s => s.visible = false);
const HWT = [truck(PUMPG, TM({ color: 0xc8402a }), TM({ color: 0x2a8ac8 })), truck(PUMPG, TM({ color: 0x3a8a4a }), TM({ color: 0xe8e0d0 })), truck(PUMPG, MP.truck, TM({ color: 0xd8302a }))];
function placeTraffic(t) {   // two lorries on the far carriageway heading +x, one on the near side heading -x; they loop
  const lane = [[-25.2, 1, 13, 40], [-26.8, 1, 11, -160], [-16.2, -1, 12, 120]];
  HWT.forEach((tr, i) => { const [z, d, v, x0] = lane[i]; const span = 520, x = ((x0 + d * v * t + 260) % span + span) % span - 260; tr.T.position.set(x, 0, z); tr.T.rotation.y = d > 0 ? 0 : Math.PI; tr.T.visible = !TRAFFIC_OFF; });
}
let TRAFFIC_OFF = false;

// ---- the highway's sodium lamps on the median, a compound wall, the forest rings, hills, far lights, the moon ----
const HWLAMPS = []; for (let k = -8; k <= 8; k++) { const x = k * 34 + 6; HWLAMPS.push(lamp(x, -21, 1, true, PUMPG)); }
for (let k = 0; k < 40; k++) { const x = -22 + k * 1.1; rb(1.05, 1.4, .22, .03, MP.wallO, x, 0, 16.5, PUMPG, { cast: false }); }
{ const R = rng(9301), LV = [MP.lv1, MP.lv2, MP.lv3];
  const tree = (x, z, h, s) => { cyl(.28 * s, .2 * s, h * .65, MP.trunk, x, 0, z, PUMPG, { seg: 7, cast: false }); for (let k = 0; k < 3; k++) blob((1.8 + R() * 1.3) * s, LV[(((Math.round(x + z) + k) % 3) + 3) % 3], x + (R() - .5) * 2.2 * s, h * (.7 + k * .12), z + (R() - .5) * 2.2 * s, PUMPG, { seed: 9310 + Math.round(x * 7 + z * 13) + k, amp: .3, sy: .85, det: 2, cast: false }); };
  for (let i = 0; i < 26; i++) tree(-30 + i * 2.4 + R(), 19 + R() * 3, 7 + R() * 4, 1);           // the belt behind the office
  for (let i = 0; i < 14; i++) { tree(-26 - R() * 4, -9 + i * 2.2, 6 + R() * 4, 1); tree(26 + R() * 4, -9 + i * 2.2, 6 + R() * 4, 1); }
  for (let i = 0; i < 70; i++) tree(-300 + i * 8.6 + R() * 4, -34 - R() * 6, 6 + R() * 5, 1);    // across the highway
  for (const [r0, n, sc] of [[60, 80, 1.4], [95, 90, 1.9], [140, 100, 2.4]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + R() * .05, r = r0 + R() * 14, x = Math.cos(a) * r * 2.0, z = Math.sin(a) * r, h = (6 + R() * 4) * sc;
    for (let k = 0; k < 2; k++) blob((2.2 + R() * 1.6) * sc, LV[(i + k) % 3], x + (R() - .5) * 3 * sc, h * (.6 + k * .2), z + (R() - .5) * 3 * sc, PUMPG, { seed: 9600 + i * 2 + k + r0, amp: .28, sy: .8, det: 2, cast: false }); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = 260; blob(48 + R() * 24, i % 2 ? MP.hill : MP.hill2, Math.cos(a) * r * 1.8, -12, Math.sin(a) * r, PUMPG, { seed: 9900 + i, amp: .25, sy: .5, det: 2, cast: false }); } }
const FARL = []; { const R = rng(9500); for (let i = 0; i < 36; i++) FARL.push(glowSprite([0xffc070, 0xffe0a0][i % 2], .8 + R(), PUMPG, -300 + R() * 600, 1 + R() * 2.5, (R() < .5 ? -1 : 1) * (70 + R() * 90), .75)); }
const MOONS = glowSprite(0xe8eeff, 22, PUMPG, -140, 80, 260, 1), MOONH = glowSprite(0x8aa0e0, 100, PUMPG, -140, 80, 261, .3);
{ const m = new T3.Mesh(new T3.CircleGeometry(7, 32), new T3.MeshBasicMaterial({ color: 0xf4f6ff, fog: false })); m.position.set(-140, 80, 259); m.lookAt(0, 0, 0); PUMPG.add(m); }
{ const m = new T3.Mesh(new T3.CircleGeometry(7, 32), new T3.MeshBasicMaterial({ color: 0xf4f6ff, fog: false })); m.position.set(140, 70, -262); m.lookAt(0, 0, 0); PUMPG.add(m); MOONS.position.set(140, 70, -261); MOONH.position.set(140, 70, -262); }
// cartoon clouds drifting across the moon
const CLOUDS = []; { const R = rng(9551); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, r = 300 + R() * 40, G = new T3.Group(); G.position.set(Math.cos(a) * r, 60 + R() * 40, Math.sin(a) * r); G.lookAt(0, G.position.y, 0); PUMPG.add(G);
  for (let k = 0; k < 4; k++) blob(9 + R() * 7, new T3.MeshBasicMaterial({ color: 0x3a4a78, fog: false }), (k - 1.5) * 12, R() * 4, 0, G, { seed: 9560 + i * 4 + k, amp: .2, sy: .55, det: 2, cast: false }); CLOUDS.push(G); } }

// ======================= THE CAB: a white sedan with a yellow commercial plate; detailed; real suspension =======================
// Built facing +x (local), its right side (the driver's, right-hand drive) toward local +z, wheels touching y 0.
// G (on the ground, yaw) → SUSP (pitch / roll / heave) → BODY (lower shell, a foreground over whoever sits inside) + CABIN + INSIDE.
function sedan(paint, plateM, o = {}) {
  const G = new T3.Group(), SUSP = new T3.Group(), BODY = new T3.Group(), CABIN = new T3.Group(), INSIDE = new T3.Group(); PUMPG.add(G); G.add(SUSP); SUSP.add(BODY); SUSP.add(CABIN); SUSP.add(INSIDE);
  const L = 4.3, Wd = 1.72;
  rb(L, .45, Wd, .2, paint, 0, .3, 0, BODY); rb(3.2, .26, Wd - .02, .2, paint, -.52, .62, 0, BODY);             // the lower shell, the shoulder (to the windscreen)
  rb(1.2, .12, Wd - .04, .1, paint, 1.6, .66, 0, BODY, { rz: -.1 });                                                 // the bonnet, sloping to the nose
  rb(.8, .1, Wd - .1, .08, paint, -1.75, .82, 0, BODY);                                                               // the boot lid
  rb(L + .04, .12, Wd + .03, .05, MP.carTrim, 0, .26, 0, BODY);                                                       // the black skirt
  for (const dx of [-1.28, 1.28]) for (const sz of [-1, 1]) put(new T3.CylinderGeometry(.37, .37, .08, 20, 1, false, 0, Math.PI).rotateX(Math.PI / 2), MP.carDark, dx, .32, sz * .865, BODY);   // arches
  for (const sz of [-1, 1]) { for (const dx of [-.55, .45]) rb(.12, .03, .03, .01, MP.chrome, dx, .74, sz * .87, BODY);   // handles
    plane(.02, .5, MP.carTrim, -.08, .58, sz * .867, BODY, { ry: sz > 0 ? 0 : Math.PI }); plane(.02, .5, MP.carTrim, .92, .58, sz * .867, BODY, { ry: sz > 0 ? 0 : Math.PI });   // door shut-lines
    rb(.16, .1, .12, .03, paint, .98, .86, sz * .92, BODY); rodBetween([.98, .86, sz * .86], [1.0, .86, sz * .8], .02, MP.carTrim, BODY); }                                                                    // mirrors
  panel(.22, .13, .03, MP.carTrim, -1.45, .74, .867, BODY);                                                                       // the fuel flap (right rear)
  for (const sz of [-1, 1]) { rb(.08, .12, .34, .05, MP.headL, 2.13, .62, sz * .58, BODY); rb(.06, .12, .3, .04, MP.tail, -2.14, .66, sz * .62, BODY); }
  rb(.05, .16, .7, .04, MP.carDark, 2.15, .48, 0, BODY); panel(.5, .12, .01, plateM, 2.19, .36, 0, BODY, { ry: Math.PI / 2 }); panel(.5, .12, .01, plateM, -2.19, .5, 0, BODY, { ry: -Math.PI / 2 });
  // the cabin: pillars, roof, glass
  const rf = [[-1.15, .3], [.45, .3]];   // the roof's x span
  rb(1.62, .07, 1.44, .12, paint, -.34, 1.41, 0, CABIN);
  rb(.6, .06, 1.5, .03, MP.carDark, 1.85, .55, 0, BODY, { cast: false }); for (let k = 0; k < 4; k++) rb(.04, .02, 1.3, .01, MP.chrome, 2.16, .46 + k * .04, 0, BODY, { cast: false });   // grille slats
  for (const sz of [-1, 1]) { rodBetween([1.06, .9, sz * .72], [.45, 1.43, sz * .69], .035, MP.carTrim, CABIN); rodBetween([-.06, .9, sz * .73], [-.06, 1.43, sz * .7], .04, MP.carTrim, CABIN); rodBetween([-1.62, .91, sz * .72], [-1.12, 1.43, sz * .69], .07, paint, CABIN);
    rodBetween([1.05, .9, sz * .76], [-1.6, .9, sz * .76], .02, MP.carTrim, CABIN); }
  { const sh = new T3.Shape(); sh.moveTo(1.08, .88); sh.quadraticCurveTo(.7, 1.22, .44, 1.41); sh.lineTo(-1.12, 1.41); sh.quadraticCurveTo(-1.42, 1.2, -1.66, .9); sh.closePath();   // the greenhouse: tinted glass in the car's side profile
    const g = new T3.ExtrudeGeometry(sh, { depth: 1.34, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -.67); const m = new T3.Mesh(g, MP.tint); m.renderOrder = 2; CABIN.add(m);
    for (const sz of [-1, 1]) rb(1.36, .05, .02, .01, MP.chrome, -.33, .9, sz * .72, CABIN, { cast: false }); }
  // inside: front seats, the rear bench, a dash, the steering wheel on the right
  for (const sz of [-1, 1]) { rb(.5, .14, .5, .06, MP.seat, .0, .36, sz * .38, INSIDE); rb(.12, .66, .48, .05, MP.seat, -.28, .46, sz * .38, INSIDE, { rz: .18 }); rb(.1, .18, .26, .05, MP.seat, -.38, 1.12, sz * .38, INSIDE); }
  rb(.55, .14, 1.42, .06, MP.seat, -.95, .36, 0, INSIDE); rb(.12, .6, 1.42, .05, MP.seat, -1.27, .46, 0, INSIDE, { rz: .2 });
  rb(.45, .26, 1.5, .08, MP.dash, .82, .72, 0, INSIDE); put(new T3.TorusGeometry(.17, .022, 8, 22), MP.dash, .52, .98, .38, INSIDE, { ry: Math.PI / 2, rz: 0 }).rotateZ(.35);
  // wheels (on G, not the suspension, so they stay on the road); front ones steer
  const wheels = []; for (const dx of [-1.28, 1.28]) for (const sz of [-1, 1]) { const P = new T3.Group(); P.position.set(dx, .31, sz * .78); G.add(P); const Wh = new T3.Group(); P.add(Wh);
    put(new T3.CylinderGeometry(.31, .31, .2, 22).rotateX(Math.PI / 2), MP.tyre, 0, 0, 0, Wh); put(new T3.CylinderGeometry(.19, .19, .21, 14).rotateX(Math.PI / 2), MP.rim, 0, 0, 0, Wh);
    for (let k = 0; k < 5; k++) rb(.04, .17, .02, .01, MP.carDark, 0, 0, sz * .108, Wh, { rz: k / 5 * TAU, cast: false }); wheels.push({ P, Wh, front: dx > 0 }); }
  const hl = [-1, 1].map(sz => glowSprite(0xfff0c8, 1.1, SUSP, 2.25, .66, sz * .58, .9)), tl = [-1, 1].map(sz => glowSprite(0xff2a1a, .6, SUSP, -2.24, .7, sz * .62, .7));
  const beam = new T3.SpotLight(0xfff0d0, 0, 34, .45, .7, 1.2); beam.position.set(2.2, .7, 0); beam.target.position.set(14, 0, 0); SUSP.add(beam); SUSP.add(beam.target); LIGHTS.push(beam);
  return { G, SUSP, BODY, CABIN, INSIDE, wheels, hl, tl, beam };
}
const CAB = sedan(MP.car, MP.plateY);
// the police jeep: boxier and taller, a blue-and-red band, a light bar with real red and blue lights
const JEEP = sedan(MP.car, MP.plateW);
{ const J = JEEP; J.SUSP.scale.set(1.02, 1.12, 1.06);
  for (const sz of [-1, 1]) plane(3.6, .45, MP.police, -.1, .58, sz * .875, J.BODY, { ry: sz > 0 ? 0 : Math.PI });
  rb(.32, .12, 1.1, .04, MP.carDark, -.38, 1.49, 0, J.CABIN); J.lbR = rb(.3, .12, .48, .05, MP.lbRed, -.38, 1.52, .28, J.CABIN, { cast: false }); J.lbB = rb(.3, .12, .48, .05, MP.lbBlue, -.38, 1.52, -.28, J.CABIN, { cast: false });
  J.gR = glowSprite(0xff2a2a, 2.4, J.CABIN, -.38, 1.6, .3, .9); J.gB = glowSprite(0x2a6aff, 2.4, J.CABIN, -.38, 1.6, -.3, .9);
  J.LR = pointL(0xff2a2a, 0, 22, 1.3, -.38, 1.9, .5, J.CABIN); J.LB = pointL(0x3a6aff, 0, 22, 1.3, -.38, 1.9, -.5, J.CABIN);
  put(new T3.CylinderGeometry(.33, .33, .2, 18).rotateZ(Math.PI / 2), MP.tyre, -2.22, .75, 0, J.BODY); }

// ---- vehicle motion: a path in xz, constant speed then a steady brake to the stop; heading from the tangent; nose-dive while braking,
// a damped rebound after the stop, body roll in the turn, front wheels steer, wheels roll by the distance travelled ----
function vpath(pts) { return new T3.CatmullRomCurve3(pts.map(p => V3(p[0], 0, p[1])), false, 'centripetal'); }
const CABPATH = vpath([[60, -15.2], [30, -15.0], [14, -12.0], [6.5, -5.2], [2.5, -1.6], [-.8, -1.15]]);
const JEEPPATH = vpath([[70, -16.0], [34, -15.6], [16, -12.4], [9.5, -5.6], [5.6, -1.2], [3.9, -.3]]);
const CABRUN = { path: CABPATH, tb: 15.5, ts: 17.45, v: 10.5, back: 0 };      // brakes at tb, stops at ts
const JEEPRUN = { path: JEEPPATH, tb: 48.7, ts: 50.0, v: 12, back: 0 };
function runAt(R, t) {   // distance from the stop (m), speed, deceleration
  const T = R.ts - R.tb, a = R.v / T, Db = R.v * T / 2;
  if (t >= R.ts) return { d: 0, v: 0, a: 0 }; if (t >= R.tb) { const u = R.ts - t; return { d: .5 * a * u * u, v: a * u, a }; }
  return { d: Db + R.v * (R.tb - t), v: R.v, a: 0 };
}
function placeVehicle(V, R, t, o = {}) {
  const P = R.path, Ltot = P.getLength(), st = runAt(R, t), s = clamp((Ltot - st.d) / Ltot, 0, 1), p = P.getPointAt(s), tg = P.getTangentAt(s);
  const s2 = clamp(s + .01), tg2 = P.getTangentAt(s2), curv = (Math.atan2(-tg2.z, tg2.x) - Math.atan2(-tg.z, tg.x)) / Math.max(.01, (s2 - s) * Ltot);
  V.G.position.set(p.x, 0, p.z); V.G.rotation.y = Math.atan2(-tg.z, tg.x) + (o.yaw || 0);
  if (st.d > Ltot) V.G.position.set(p.x + tg.x * (Ltot - st.d), 0, p.z + tg.z * (Ltot - st.d));   // still out on the highway, before the path starts
  // suspension: a dive that builds over .2 s of braking, a rebound after the stop
  const onB = clamp((t - R.tb) / .2), dive = st.a > 0 ? .032 * onB : 0, since = t - R.ts;
  const reb = since > 0 ? -.034 * Math.cos(since * 10) * Math.exp(-since * 3.6) : 0;
  V.SUSP.rotation.z = -(dive - (since > 0 ? 0 : 0)) + reb;
  V.SUSP.rotation.x = clamp(-curv * st.v * st.v * .02, -.05, .05);
  V.SUSP.position.y = (since > 0 ? .012 * Math.sin(since * 10) * Math.exp(-since * 3.6) : 0) + Math.sin(t * 13) * .002 * clamp(st.v / 6);
  const dist = Ltot - st.d; V.wheels.forEach(w => { w.Wh.rotation.z = -dist / .31; w.P.rotation.y = w.front ? clamp(curv * 2.55, -.5, .5) : 0; });
  return { st, p: [p.x, 0, p.z] };
}
// a point in a vehicle's own frame → the world (for seats, the filler, the window)
function vw(V, l) { V.G.updateMatrixWorld(true); const v = V3(l[0], l[1], l[2]); V.SUSP.localToWorld(v); return [v.x, v.y, v.z]; }
const SEATY = .43;

// ---- the note (for the close-ups): real size, 15 × 6.6 cm; the kajal word as a second sheet just above it ----
const NOTEG = new T3.Group(); SC.add(NOTEG);
const NOTEM = put(new T3.PlaneGeometry(.15, .066, 12, 4), MP.note, 0, 0, 0, NOTEG, { cast: false });
const NGLOW = put(new T3.PlaneGeometry(.15, .066), MP.noteGlow, 0, 0, .0003, NOTEG, { cast: false });
const MSGM = put(new T3.PlaneGeometry(.15, .066), MP.msg, 0, 0, .0006, NOTEG, { cast: false });
{ const p = NOTEM.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 30) * .0025 + x * x * .25); } NOTEM.geometry.computeVertexNormals(); }   // a soft bow, a crease
NOTEG.traverse(c => c.layers.set(NOTE_L)); NOTEG.visible = false;
let _msgK = -1;
function setNote(o) {   // o: {p, look (the camera), glow, msg, tilt, roll}
  NOTEG.visible = !!o; if (!o) return; NOTEG.position.set(...o.p); NOTEG.lookAt(...o.look); NOTEG.rotateZ(o.roll || 0); NOTEG.rotateY(o.tilt || 0);
  if (o.anchor) { NOTEG.updateMatrixWorld(true); const a = V3(o.anchor[0], o.anchor[1], 0); NOTEG.localToWorld(a); NOTEG.position.x += o.p[0] - a.x; NOTEG.position.y += o.p[1] - a.y; NOTEG.position.z += o.p[2] - a.z; }
  NOTEG.updateMatrixWorld(true);
  MP.note.emissiveIntensity = .5 + .35 * (o.glow || 0); MP.noteGlow.opacity = .55 * (o.glow || 0); const k = Math.round((o.msg || 0) * 40) / 40; if (k !== _msgK) { _msgK = k; MSGP = k; reTex(TX.msg); }
}
// ---- the phone in Bablu's vest pocket (the insert): a patch of the vest, the pocket, the phone's top half with the call screen ----
const PHONEG = new T3.Group(); PHONEG.position.set(300, 1.2, 0); SC.add(PHONEG);
{ const P = PHONEG; rb(.7, .7, .04, .03, MP.vest, 0, -.35, -.02, P); rb(.7, .05, .045, .01, MP.strip, 0, -.2, -.02, P); rb(.7, .05, .045, .01, MP.strip, 0, -.05, -.02, P);
  rb(.3, .7, .03, .02, MP.shirt, .3, -.35, -.03, P);
  const ph = new T3.Group(); ph.position.set(-.02, -.04, .03); ph.rotation.z = .08; P.add(ph); rb(.078, .16, .011, .008, MP.phone, 0, -.06, 0, ph); panel(.068, .136, .006, MP.screen, 0, .02, .0062, ph); PHONEG.ph = ph;
  rb(.16, .17, .012, .01, MP.vest, -.015, -.27, .044, P); rb(.16, .02, .014, .005, MP.strip, -.015, -.11, .045, P);   // the pocket over it
  PHONEG.L = pointL(0xffc890, 0, 3, 1.4, .3, .2, .6, P); PHONEG.S = glowSprite(0x8ac0ff, .22, ph, 0, .02, .01, .5); }
PHONEG.visible = false;

// ---- the layer helpers (foreground re-renders over the 2D people) ----
LIGHTS.forEach(l => l.layers.enableAll());
function drawLayer3D(ctx, layer, o = {}) {
  if (Array.isArray(layer)) { CAM3.layers.disableAll(); layer.forEach(l => CAM3.layers.enable(l)); } else CAM3.layers.set(layer); R3.setClearColor(0x000000, 0); const sv = SKY.visible; SKY.visible = false;
  R3.render(SC, CAM3); SKY.visible = sv; CAM3.layers.set(0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (o.blur) ctx.filter = `blur(${o.blur}px)`; ctx.drawImage(R3.domElement, 0, 0, W, H); ctx.restore();
}
function fgEnable(obj, layer = FG) { obj.traverse(c => c.layers.enable(layer)); }
function placeRain() {}
const FGALL = () => [CAB.BODY, CAB.CABIN, JEEP.BODY, D1];
function fgSet(list) { FGALL().forEach(o => o && o.traverse(c => c.layers.disable(FG))); (list || []).forEach(o => o && fgEnable(o)); }

// ---------------- moods & per-shot state ----------------
const MOODS = {
  night: { top: 0x061030, mid: 0x142a5a, low: 0x2c3c6e, fog: 0x1a2a50, hemi: [0x5a72c8, 0x141e34, .5], sun: [0x9ab4ff, 1.0], dir: V3(-.5, .75, .45), exp: 1.05, fogNear: 40, fogFar: 300 },
};
let MOOD = null, _texDone = false, CAMUP = null, HOSE_IN = null;
const NEARLAMPS = [7, 8, 9];   // only the median lamps nearest the pump carry real lights
const lbFlash = t => { const u = (t * 2.2) % 1; return [u < .12 || (u > .22 && u < .34) ? 1 : 0, (u > .5 && u < .62) || (u > .72 && u < .84) ? 1 : 0]; };
function setMood(name, t, o = {}) {
  const m = MOODS[name]; CAMUP = null; MOOD = name;
  if (!_texDone) { TX_TEXT.forEach(reTex); _texDone = true; }
  const u = SKY.material.uniforms; u.top.value.set(m.top); u.mid.value.set(m.mid); u.low.value.set(m.low); SKY.children.forEach(c => c.visible = true);
  SC.fog.color.set(m.fog); SC.fog.near = o.fogNear ?? m.fogNear; SC.fog.far = o.fogFar ?? m.fogFar;
  HEMI.color.set(m.hemi[0]); HEMI.groundColor.set(m.hemi[1]); HEMI.intensity = o.hemi ?? m.hemi[2];
  SUN.color.set(m.sun[0]); SUN.intensity = o.sun ?? m.sun[1]; SUN.position.copy(o.dir || m.dir).normalize().multiplyScalar(60); SUN.target.position.set(0, 0, 0);
  R3.toneMappingExposure = o.exp ?? m.exp;
  const cn = o.canopy ?? 1; CANL.forEach(l => l.intensity = 9 * cn); CANSPOT.intensity = 18 * cn;
  BULBL.intensity = 4; BULBS.material.opacity = .95; OFFL.intensity = 9;
  HWLAMPS.forEach((l, i) => { l.L.intensity = NEARLAMPS.includes(i) ? 12 : 0; });
  FARL.forEach((s, i) => s.material.opacity = .6 + .25 * Math.sin(t * 2 + i));
  CLOUDS.forEach((c, i) => c.rotation.z = 0);
  TRAFFIC_OFF = !!o.noTraffic; placeTraffic(t);
  // the cab: on its run, or parked at the pump
  const cs = placeVehicle(CAB, CABRUN, t); const moving = cs.st.v > .05, lo = t < CABRUN.ts + .6 ? 1 : 0;
  CAB.hl.forEach(s => s.material.opacity = .95 * lo); CAB.beam.intensity = 60 * lo; CAB.tl.forEach(s => s.material.opacity = (moving ? 1 : .5) * lo + .15);
  CAB.G.visible = o.cab !== false;
  // the jeep: hidden until it comes; its light bar flashes red, red… blue, blue
  const jOn = o.jeep ?? t > JEEPRUN.tb - 3.2; JEEP.G.visible = jOn;
  if (jOn) { placeVehicle(JEEP, JEEPRUN, t); const [r, b] = lbFlash(t); JEEP.LR.intensity = 60 * r; JEEP.LB.intensity = 70 * b; JEEP.gR.material.opacity = .25 + .75 * r; JEEP.gB.material.opacity = .25 + .75 * b;
    MP.lbRed.color.setRGB(.4 + .6 * r, .08, .08); MP.lbBlue.color.setRGB(.08, .2 + .2 * b, .4 + .6 * b); JEEP.hl.forEach(s => s.material.opacity = .9); JEEP.beam.intensity = 50; }
  // D1's nozzle: on the holster, or left in the cab's tank
  if (o.noz === 'tank') {
    const f = vw(CAB, [-1.45, .74, .9]); NOZ.position.set(f[0], f[1] - .03, f[2] - .26); NOZ.rotation.set(0, -Math.PI / 2, 0); HOSE_H.visible = false;
    if (!HOSE_IN) HOSE_IN = tubeP([[2.0, 2.0, -3.2], [1.7, 1.3, -3.0], [1.35, .55, -2.7], [f[0] + .05, f[1] - .45, f[2] - .3], [f[0], f[1] - .2, f[2] - .26]], .022, MP.hose, PUMPG, { rs: 6 });
    HOSE_IN.visible = true;
  } else { NOZ.position.set(1.98, 1.18, -3.08); NOZ.rotation.set(0, Math.PI / 2, 0); HOSE_H.visible = true; if (HOSE_IN) HOSE_IN.visible = false; }
  setDisp(o.disp || { mode: 'idle' });
  setClock(o.clock ?? 7);
  setNote(o.note || null);
  PHONEG.visible = !!o.phone; PHONEG.L.intensity = o.phone ? 2.2 : 0;
  CAM3.near = o.near ?? .05; CAM3.updateProjectionMatrix();
}

// ---- 2D props in a hand (the figure's own units; p = the hand, b = the forearm's angle) ----
const props = (...fs) => (ctx, k, p, b, side, o) => fs.forEach(f => f(ctx, k, p, b, side, o));
const PR = (fn, oo) => (ctx, k, p, b, side) => fn(ctx, k, p, b, side, oo);
function noteProp(ctx, k, p, b, side, o) {   // a ₹500 note pinched in the fingers; o.glow lights it from behind
  if (k !== (o.hand || 'R')) return; ctx.save(); ctx.translate(p[0], p[1] - .03); ctx.rotate(o.rot ?? -.15);
  if (o.glow) { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, .2); g.addColorStop(0, `rgba(255,240,200,${.55 * o.glow})`); g.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = g; ctx.fillRect(-.2, -.2, .4, .4); }
  const w = .13, h = .058; ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.fillStyle = o.glow ? '#dcd8c8' : '#aeaa9c'; ctx.fill(); ctx.lineWidth = .007; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = '#f2efe4'; ctx.fillRect(-w / 2 + .004, -h / 2 + .004, .03, h - .008); ctx.fillStyle = '#5a4a5a'; ctx.font = '800 .026px Poppins'; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic'; ctx.fillText('500', w / 2 - .006, h / 2 - .008);
  ctx.strokeStyle = 'rgba(70,150,110,.9)'; ctx.lineWidth = .004; ctx.beginPath(); ctx.moveTo(.012, -h / 2); ctx.lineTo(.012, h / 2); ctx.stroke();
  if (o.msg) { ctx.fillStyle = 'rgba(20,18,22,.85)'; ctx.fillRect(-w / 2 + .008, -.006, .022, .012); }
  ctx.restore();
}
function knifeProp(ctx, k, p, b, side, o) {   // a short kitchen knife, the blade along the forearm's line
  if (k !== (o.hand || 'R')) return; ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(o.rot ?? (b - Math.PI / 2));
  rrect(ctx, -.014, -.04, .028, .07, .008); fillStroke(ctx, '#2a1e18', .007);
  ctx.beginPath(); ctx.moveTo(-.012, -.04); ctx.lineTo(.012, -.04); ctx.lineTo(.006, -.17); ctx.quadraticCurveTo(-.004, -.15, -.012, -.04); ctx.closePath(); fillStroke(ctx, '#dfe6ee', .006);
  ctx.beginPath(); ctx.moveTo(-.004, -.05); ctx.lineTo(.0, -.14); ctx.lineWidth = .004; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke(); ctx.restore();
}
function stache(ctx, hx, hy, col, k = 1, curl = 0) { ctx.beginPath(); ctx.moveTo(hx, hy + .06); ctx.bezierCurveTo(hx - .05 * k, hy + .032, hx - .1 * k, hy + .045, hx - .12 * k, hy + .09 - curl); ctx.bezierCurveTo(hx - .08 * k, hy + .088, hx - .04 * k, hy + .09, hx, hy + .078);
  ctx.bezierCurveTo(hx + .04 * k, hy + .09, hx + .08 * k, hy + .088, hx + .12 * k, hy + .09 - curl); ctx.bezierCurveTo(hx + .1 * k, hy + .045, hx + .05 * k, hy + .032, hx, hy + .06); fillStroke(ctx, col, .01); }
function stubble(ctx, hx, hy, hr, seed, a = .45) { ctx.save(); ctx.beginPath(); ctx.arc(hx, hy, hr, .15, Math.PI - .15); ctx.clip(); const R = rng(seed); ctx.fillStyle = `rgba(60,50,56,${a})`; for (let i = 0; i < 60; i++) { circle(ctx, hx + (R() - .5) * hr * 1.8, hy + hr * (.35 + R() * .6), .005); ctx.fill(); } ctx.restore(); }

// ======================= "पाँच सौ का नोट": THE CAST =======================
// a shirt body (the torso), shared by the cast's outfits
const shirtShape = (ctx, tw, top, hem) => { ctx.beginPath(); ctx.moveTo(-tw, top + .02); ctx.quadraticCurveTo(-tw - .01, -.45, -tw - .008, hem); ctx.lineTo(tw + .008, hem); ctx.quadraticCurveTo(tw + .01, -.45, tw, top + .02); ctx.quadraticCurveTo(0, top - .03, -tw, top + .02); ctx.closePath(); };
// Bablu: twenty-six, a sky-blue shirt under an orange hi-vis vest with silver strips, navy trousers, a thin moustache; his phone in the vest pocket
function vestOutfit(shirt, vest) { return (ctx, legP, lw, o) => {
  const top = -.62, hem = -.3, tw = (o.tw || .27) / 2;
  shirtShape(ctx, tw, top, hem); ctx.fillStyle = shirt; ctx.fill(); shirtShape(ctx, tw, top, hem); fillStroke(ctx, null, lw);
  ctx.beginPath(); ctx.moveTo(-.065, top + .005); ctx.lineTo(0, top + .07); ctx.lineTo(.065, top + .005); ctx.lineWidth = lw * .7; ctx.strokeStyle = INK; ctx.stroke();
  for (const sd of [-1, 1]) { const v = () => { ctx.beginPath(); ctx.moveTo(sd * .05, top + .012); ctx.lineTo(sd * (tw + .004), top + .028); ctx.quadraticCurveTo(sd * (tw + .016), -.45, sd * (tw + .012), hem + .004); ctx.lineTo(sd * .028, hem + .004); ctx.closePath(); };
    v(); ctx.fillStyle = vest; ctx.fill(); ctx.save(); v(); ctx.clip(); ctx.fillStyle = '#eef2f4'; ctx.fillRect(-.3, -.475, .6, .028); ctx.fillRect(-.3, -.395, .6, .028); ctx.fillStyle = 'rgba(80,20,0,.15)'; ctx.fillRect(sd > 0 ? tw * .4 : -tw, top, tw * .6, .4); ctx.restore(); v(); fillStroke(ctx, null, lw * .8); }
  // the phone sticking out of the left pocket; its screen glows during the call
  ctx.save(); ctx.translate(tw * .55, -.545); ctx.rotate(.1); rrect(ctx, -.022, -.03, .044, .05, .007); fillStroke(ctx, '#18181c', lw * .6);
  if (o.callOn) { ctx.fillStyle = '#9ad0ff'; ctx.fillRect(-.016, -.024, .032, .02); const g = ctx.createRadialGradient(0, -.02, 0, 0, -.02, .09); g.addColorStop(0, 'rgba(150,200,255,.45)'); g.addColorStop(1, 'rgba(150,200,255,0)'); ctx.fillStyle = g; ctx.fillRect(-.09, -.11, .18, .18); }
  ctx.restore(); rrect(ctx, tw * .55 - .035, -.52, .07, .06, .01); fillStroke(ctx, vest, lw * .6);
  ctx.fillStyle = '#1a1e2a'; ctx.fillRect(-tw - .008, hem - .022, tw * 2 + .016, .025);
}; }
const BABLU = { cols: ['#7aa6e0', '#7aa6e0'], hat: 'none', belt: false, tw: .27, sleeve: .5, legCol: '#2a3048', shoeCol: '#1a1414', seed: 51,
  hair: hairCap('#1a1416', true), headExtra: (ctx, hx, hy) => stache(ctx, hx, hy, '#2a2024', .6, -.004), outfit: vestOutfit('#7aa6e0', '#ff7a1a') };
// the cab driver: late twenties, a long plait, kajal, a rose kurti, small gold earrings and a bindi
const GIRL = Object.assign({}, NEHA, { seed: 52, cols: ['#c8486a', '#c8486a'], outfit: kurti('#c8486a', '#f2d27a', null), legCol: '#2a2a44', shoeCol: '#6a3a2a', tw: .23 });
// the man in the back: a dark olive jacket zipped to the throat, a black cap low on the brow, stubble
function capHair(col, brim) { return (ctx, hx, hy, hr, lw) => {
  ctx.beginPath(); ctx.arc(hx, hy, hr + .014, Math.PI * 1.04, Math.PI * 1.96); ctx.lineTo(hx + hr * .98, hy - hr * .34); ctx.quadraticCurveTo(hx, hy - hr * .44, hx - hr * .98, hy - hr * .34); ctx.closePath(); fillStroke(ctx, col, lw);
  ctx.beginPath(); ctx.ellipse(hx, hy - hr * .34, hr * 1.12, hr * .15, 0, 0, Math.PI); ctx.lineTo(hx - hr * 1.12, hy - hr * .34); fillStroke(ctx, brim, lw);
  ctx.beginPath(); ctx.moveTo(hx, hy - hr * 1.0); ctx.lineTo(hx, hy - hr * .42); ctx.lineWidth = .006; ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.stroke(); }; }
function jacketOutfit(body) { return (ctx, legP, lw, o) => { const top = -.62, hem = -.28, tw = (o.tw || .29) / 2;
  shirtShape(ctx, tw, top, hem); ctx.fillStyle = body; ctx.fill(); ctx.save(); shirtShape(ctx, tw, top, hem); ctx.clip(); ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(tw * .3, top, .2, .4); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-.3, hem - .03, .6, .03); ctx.restore();
  shirtShape(ctx, tw, top, hem); fillStroke(ctx, null, lw);
  line(ctx, 0, top + .02, 0, hem, lw * .6); ctx.beginPath(); ctx.moveTo(-.07, top - .005); ctx.quadraticCurveTo(0, top + .04, .07, top - .005); ctx.lineWidth = lw * 1.4; ctx.strokeStyle = '#2a2e2a'; ctx.stroke();
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * .03, -.4); ctx.lineTo(sd * (tw - .02), -.36); ctx.lineWidth = lw * .5; ctx.strokeStyle = INK; ctx.stroke(); } }; }
const MAN = { cols: ['#3e4636', '#3e4636'], hat: 'none', belt: false, tw: .29, sleeve: .62, legCol: '#22283a', shoeCol: '#111', seed: 53,
  hair: capHair('#18181c', '#101012'), headExtra: (ctx, hx, hy, hr) => stubble(ctx, hx, hy, hr, 531, .5), outfit: jacketOutfit('#3e4636') };
// the police: khaki, a Sam Browne belt, shoulder flashes; the inspector in a peaked cap, the constable in a beret
function khakiOutfit(stars) { return (ctx, legP, lw, o) => { const top = -.62, hem = -.3, tw = (o.tw || .29) / 2;
  shirtShape(ctx, tw, top, hem); ctx.fillStyle = '#c0a064'; ctx.fill(); ctx.save(); shirtShape(ctx, tw, top, hem); ctx.clip(); ctx.fillStyle = 'rgba(60,40,10,.18)'; ctx.fillRect(tw * .3, top, .2, .4); ctx.restore(); shirtShape(ctx, tw, top, hem); fillStroke(ctx, null, lw);
  for (const sd of [-1, 1]) { rrect(ctx, sd * tw * .5 - .035, -.53, .07, .055, .008); ctx.lineWidth = lw * .5; ctx.strokeStyle = 'rgba(60,40,10,.6)'; ctx.stroke(); rrect(ctx, sd * (tw - .045) - .03, top + .005, .06, .022, .006); fillStroke(ctx, '#3a2a1a', lw * .4); if (stars) { circle(ctx, sd * (tw - .045), top + .016, .007); ctx.fillStyle = '#f2d060'; ctx.fill(); } }
  ctx.beginPath(); ctx.moveTo(-.06, top); ctx.lineTo(0, top + .06); ctx.lineTo(.06, top); ctx.lineWidth = lw * .7; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(-tw - .008, hem - .028, tw * 2 + .016, .032); rrect(ctx, -.02, hem - .03, .04, .036, .005); fillStroke(ctx, '#e8c040', lw * .4);
  ctx.beginPath(); ctx.moveTo(-tw + .01, top + .03); ctx.lineTo(tw - .02, hem - .02); ctx.lineWidth = .016; ctx.strokeStyle = '#5a3a1e'; ctx.stroke();
  rrect(ctx, -tw * .5 - .02, -.5, .04, .012, .003); ctx.fillStyle = '#1a3a8a'; ctx.fill(); }; }
const peakCap = (ctx, hx, hy, hr, lw) => { ctx.beginPath(); ctx.moveTo(hx - hr * 1.02, hy - hr * .38); ctx.quadraticCurveTo(hx - hr * 1.1, hy - hr * 1.25, hx, hy - hr * 1.28); ctx.quadraticCurveTo(hx + hr * 1.1, hy - hr * 1.25, hx + hr * 1.02, hy - hr * .38); ctx.closePath(); fillStroke(ctx, '#c0a064', lw);
  ctx.fillStyle = '#2a1e14'; ctx.fillRect(hx - hr * 1.0, hy - hr * .62, hr * 2.0, hr * .22); ctx.beginPath(); ctx.ellipse(hx, hy - hr * .38, hr * 1.06, hr * .14, 0, 0, Math.PI); fillStroke(ctx, '#18120c', lw * .8);
  circle(ctx, hx, hy - hr * .82, hr * .13); fillStroke(ctx, '#e8c040', lw * .5); };
const beret = (ctx, hx, hy, hr, lw) => { ctx.beginPath(); ctx.moveTo(hx - hr * 1.02, hy - hr * .4); ctx.bezierCurveTo(hx - hr * 1.1, hy - hr * 1.3, hx + hr * .6, hy - hr * 1.45, hx + hr * 1.25, hy - hr * .8); ctx.quadraticCurveTo(hx + hr * 1.1, hy - hr * .45, hx + hr * .98, hy - hr * .38); ctx.closePath(); fillStroke(ctx, '#1e2a5a', lw);
  ctx.fillStyle = '#18120c'; ctx.fillRect(hx - hr * 1.0, hy - hr * .5, hr * 1.98, hr * .1); circle(ctx, hx - hr * .5, hy - hr * .72, hr * .1); fillStroke(ctx, '#e8c040', lw * .5); };
const COP1 = { cols: ['#c0a064', '#c0a064'], hat: 'none', belt: false, tw: .3, sleeve: .45, legCol: '#8a7040', shoeCol: '#1a1210', seed: 54, hair: peakCap, headExtra: (ctx, hx, hy) => stache(ctx, hx, hy, '#1e1a1c', 1.05, -.01), outfit: khakiOutfit(true) };
const COP2 = { cols: ['#c0a064', '#c0a064'], hat: 'none', belt: false, tw: .29, sleeve: .45, legCol: '#8a7040', shoeCol: '#1a1210', seed: 55, hair: beret, headExtra: (ctx, hx, hy) => stache(ctx, hx, hy, '#2a2024', .8, 0), outfit: khakiOutfit(false) };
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

