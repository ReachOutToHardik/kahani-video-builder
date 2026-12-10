// ---------- 3D world (three.js) for "टिफ़िन": an old Pune building, Neha's room, Sharma Aunty's home ----------
const T3 = window.THREE;
const R3 = new T3.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
R3.setPixelRatio(1); R3.setSize(W, H, false);
R3.shadowMap.enabled = true; R3.shadowMap.type = T3.PCFSoftShadowMap;
R3.toneMapping = T3.ACESFilmicToneMapping; R3.outputColorSpace = T3.SRGBColorSpace;
const SC = new T3.Scene();
const CAM3 = new T3.PerspectiveCamera(40, W / H, .05, 900);
const FG = 1;
const V3 = (x, y, z) => new T3.Vector3(x, y, z);

// ---- canvas textures ----
function canTex(w, h, fn, rep = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h);
  const t = new T3.CanvasTexture(c); if (srgb) t.colorSpace = T3.SRGBColorSpace;
  t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t;
}
function blotches(g, w, h, n, cols, r0, r1, a, seed) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = R() * h, r = r0 + R() * (r1 - r0), c = cols[Math.floor(R() * cols.length)];
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c.replace('A', a)); gr.addColorStop(1, c.replace('A', 0));
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { g.save(); g.translate(dx, dy); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); }
  }
}
function grainy(g, w, h, amt, seed) { const id = g.getImageData(0, 0, w, h), R = rng(seed); for (let i = 0; i < id.data.length; i += 4) { const v = (R() - .5) * amt; id.data[i] += v; id.data[i + 1] += v; id.data[i + 2] += v; } g.putImageData(id, 0, 0); }
function plaster(base, stains, seed, rep = [1, 1], band = null) {
  return canTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 70, stains, 30, 120, .28, seed);
    const R = rng(seed + 1); g.strokeStyle = 'rgba(60,50,40,.12)'; g.lineWidth = 2;
    for (let i = 0; i < 30; i++) { const x = R() * w; g.beginPath(); g.moveTo(x, h * .05); g.lineTo(x + (R() - .5) * 8, h * (.2 + R() * .3)); g.stroke(); }   // rain streaks
    if (band) { g.fillStyle = band; g.fillRect(0, h * .9, w, h * .1); }
    grainy(g, w, h, 14, seed + 2);
  }, rep);
}
const TX = {};
TX.extA = plaster('#e9dcb8', ['rgba(170,150,110,A)', 'rgba(120,110,90,A)', 'rgba(250,240,215,A)'], 3, [3, 1], '#a07a52');
TX.extB = plaster('#e7c9c0', ['rgba(170,130,120,A)', 'rgba(120,100,95,A)', 'rgba(250,230,220,A)'], 5, [3, 1]);
TX.side = plaster('#d8d0bc', ['rgba(150,140,120,A)', 'rgba(100,95,85,A)'], 7, [4, 2]);
TX.roomN = plaster('#bfe0d8', ['rgba(150,180,170,A)', 'rgba(220,240,232,A)', 'rgba(130,150,140,A)'], 9, [2, 1]);
TX.roomA = plaster('#f2d79a', ['rgba(220,180,110,A)', 'rgba(255,240,200,A)', 'rgba(190,150,90,A)'], 11, [2, 1]);
TX.tilesY = canTex(256, 256, (g, w, h) => {   // courtyard paving
  g.fillStyle = '#b9b0a0'; g.fillRect(0, 0, w, h); const R = rng(21);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const v = 170 + R() * 30; g.fillStyle = `rgb(${v},${v * .95},${v * .86})`; g.fillRect(c * 64 + 2, r * 64 + 2, 60, 60); }
  blotches(g, w, h, 20, ['rgba(90,80,70,A)'], 10, 40, .25, 22); grainy(g, w, h, 16, 23);
}, [40, 40]);
TX.floorKota = canTex(256, 256, (g, w, h) => {   // indoor floor tiles
  const R = rng(31);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { const v = 200 + R() * 25; g.fillStyle = `rgb(${v * .92},${v * .9},${v * .82})`; g.fillRect(c * 128, r * 128, 128, 128); g.strokeStyle = 'rgba(90,80,70,.45)'; g.lineWidth = 2; g.strokeRect(c * 128 + 1, r * 128 + 1, 126, 126); }
  blotches(g, w, h, 25, ['rgba(150,140,120,A)', 'rgba(230,225,210,A)'], 10, 50, .3, 32); grainy(g, w, h, 12, 33);
}, [6, 6]);
TX.asphalt = canTex(256, 256, (g, w, h) => { g.fillStyle = '#4a4a4e'; g.fillRect(0, 0, w, h); blotches(g, w, h, 30, ['rgba(30,30,32,A)', 'rgba(90,90,92,A)'], 10, 50, .35, 41); grainy(g, w, h, 30, 42); }, [30, 6]);
TX.wood = canTex(256, 512, (g, w, h) => {
  g.fillStyle = '#6a4428'; g.fillRect(0, 0, w, h); const R = rng(51);
  for (let p = 0; p < 4; p++) { const x = p * 64, c = 90 + R() * 30; g.fillStyle = `rgb(${c},${c * .64},${c * .38})`; g.fillRect(x + 2, 0, 60, h);
    g.strokeStyle = 'rgba(30,18,10,.3)'; g.lineWidth = 1; for (let k = 0; k < 8; k++) { const gx = x + 6 + R() * 50; g.beginPath(); g.moveTo(gx, 0); for (let y = 0; y < h; y += 30) g.lineTo(gx + Math.sin(y * .02 + k) * 3, y); g.stroke(); } }
  grainy(g, w, h, 14, 52);
});
TX.doorTeal = canTex(256, 512, (g, w, h) => { g.fillStyle = '#2f7a78'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1e5856'; g.lineWidth = 10; g.strokeRect(30, 30, w - 60, h * .42); g.strokeRect(30, h * .52, w - 60, h * .42); blotches(g, w, h, 20, ['rgba(220,230,220,A)'], 10, 30, .2, 53); grainy(g, w, h, 14, 54); });
TX.doorBrown = canTex(256, 512, (g, w, h) => { g.fillStyle = '#7a4a2a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5a321a'; g.lineWidth = 10; g.strokeRect(30, 30, w - 60, h * .42); g.strokeRect(30, h * .52, w - 60, h * .42); grainy(g, w, h, 14, 55); });
TX.mat = canTex(256, 160, (g, w, h) => { const cols = ['#b8402a', '#e2b23a', '#2a6a8a', '#e2b23a', '#b8402a']; cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * h / 5, w, h / 5); }); g.fillStyle = 'rgba(0,0,0,.15)'; for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 2, h); grainy(g, w, h, 30, 56); });
TX.rangoli = canTex(256, 256, (g, w, h) => {
  g.translate(128, 128); const cols = ['#e8452a', '#f2c12e', '#2a9a5a', '#ffffff', '#c03a8a'];
  for (let ring = 4; ring >= 0; ring--) { for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * TAU); g.fillStyle = cols[ring]; g.beginPath(); g.ellipse(0, -ring * 22 - 14, 12, 22, 0, 0, TAU); g.fill(); g.restore(); } }
  g.fillStyle = '#ffffff'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(Math.cos(i / 16 * TAU) * 118, Math.sin(i / 16 * TAU) * 118, 4, 0, TAU); g.fill(); }
}, [1, 1]);
TX.nameplate = canTex(256, 96, (g, w, h) => { g.fillStyle = '#c9a24a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a5a1a'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#3a2a10'; g.font = '700 46px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('शर्मा', w / 2, h / 2 + 4); });
TX.glow = canTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }, [1, 1], false);
TX.steam = canTex(128, 256, (g, w, h) => { const R = rng(61); for (let i = 0; i < 14; i++) { const x = 64 + (R() - .5) * 40, y = 30 + R() * 200, r = 18 + R() * 22; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } }, [1, 1], false);
function cityTex(night) {   // a painted view of Pune rooftops for the windows
  return canTex(1024, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); if (night) { sky.addColorStop(0, '#0e1630'); sky.addColorStop(1, '#2a3050'); } else { sky.addColorStop(0, '#8fc4ec'); sky.addColorStop(1, '#f2e2c4'); }
    g.fillStyle = sky; g.fillRect(0, 0, w, h); const R = rng(night ? 71 : 72);
    for (let layer = 0; layer < 3; layer++) for (let x = -20; x < w; x += 50 + R() * 80) {
      const bw = 60 + R() * 110, bh = 100 + R() * 200 - layer * 40, y = h - bh + layer * 30, v = night ? 25 + layer * 12 : 170 - layer * 30;
      g.fillStyle = night ? `rgb(${v},${v + 5},${v + 20})` : `rgb(${v + 30},${v + 15},${v})`; g.fillRect(x, y, bw, bh);
      for (let wy = y + 14; wy < h - 10; wy += 26) for (let wx = x + 10; wx < x + bw - 14; wx += 22) { if (R() < (night ? .45 : .9)) { g.fillStyle = night ? (R() < .7 ? '#ffd27a' : '#bfe0ff') : 'rgba(70,80,90,.55)'; g.fillRect(wx, wy, 10, 14); } }
      if (R() < .4) { g.fillStyle = night ? '#111522' : '#4a4a4a'; g.fillRect(x + bw * .3, y - 26, 26, 26); }   // water tank
    }
  }, [1, 1]);
}
TX.cityDay = cityTex(false); TX.cityNight = cityTex(true);
TX.daughter = canTex(256, 320, (g, w, h) => {   // a framed photo of Aunty's daughter (drawn in the reel's own style)
  g.fillStyle = '#e6eef2'; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h * 1.02); g.scale(330, 330);
  drawStick(g, C2(AUNTY_DAUGHTER, { x: 0, y: 0, s: 1, shadow: false, face: { eyes: 'happy', mouth: 'bigSmile' } })); g.restore();
  g.strokeStyle = '#fff'; g.lineWidth = 16; g.strokeRect(0, 0, w, h);
});

// ---- materials & helpers ----
const M = (o) => new T3.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o));
const MAT = {
  extA: M({ map: TX.extA }), extB: M({ map: TX.extB }), side: M({ map: TX.side }), roomN: M({ map: TX.roomN }), roomA: M({ map: TX.roomA }),
  paving: M({ map: TX.tilesY }), kota: M({ map: TX.floorKota }), asphalt: M({ map: TX.asphalt }), wood: M({ map: TX.wood }), woodDark: M({ color: 0x4a2e1c }),
  doorTeal: M({ map: TX.doorTeal }), doorBrown: M({ map: TX.doorBrown }), concrete: M({ color: 0xb8b2a6 }), slab: M({ color: 0xcfc6b2 }),
  iron: M({ color: 0x2f5a3a, roughness: .5, metalness: .4 }), ironDark: M({ color: 0x2a2a2a, roughness: .5, metalness: .5 }),
  steel: M({ color: 0xcdd3d9, roughness: .28, metalness: .35, emissive: 0x2a2e33 }), granite: M({ color: 0x1e1e22, roughness: .3, metalness: .1 }),
  leaf: M({ color: 0x3f6a2c, flatShading: true }), leaf2: M({ color: 0x527a34, flatShading: true }), bloom: M({ color: 0xe0442a, flatShading: true }), bark: M({ color: 0x4a3a2c }),
  clay: M({ color: 0xa4502e }), white: M({ color: 0xf4f0e6 }), fabricB: M({ color: 0x3a6ab0 }), fabricP: M({ color: 0xd8607a }), fabricY: M({ color: 0xe8c04a }),
  black: new T3.MeshBasicMaterial({ color: 0x0a0a0c }), mat: M({ map: TX.mat }),
};
const OUT_MAT = new T3.MeshBasicMaterial({ color: 0x221c22, side: T3.BackSide });
function outline(mesh, t = .022) {
  const gm = mesh.geometry; gm.computeBoundingBox(); const b = gm.boundingBox, sz = new T3.Vector3(), c = new T3.Vector3(); b.getSize(sz); b.getCenter(c);
  const o = new T3.Mesh(gm, OUT_MAT); const k = v => (v + 2 * t) / Math.max(v, 1e-3);
  o.scale.set(k(sz.x), k(sz.y), k(sz.z)); o.position.set(c.x * (1 - o.scale.x), c.y * (1 - o.scale.y), c.z * (1 - o.scale.z)); mesh.add(o); return mesh;
}
function put(geo, mat, x, y, z, parent, o = {}) {
  const m = new T3.Mesh(geo, mat); m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; if (o.ol !== false) outline(m, o.ol || .022);
  parent.add(m); return m;
}
const box = (w, h, d, mat, x, y, z, p, o) => put(new T3.BoxGeometry(w, h, d).translate(0, h / 2, 0), mat, x, y, z, p, o);
const cyl = (r0, r1, h, mat, x, y, z, p, o = {}) => put(new T3.CylinderGeometry(r1, r0, h, o.seg || 14).translate(0, h / 2, 0), mat, x, y, z, p, o);
const plane = (w, h, mat, x, y, z, p, o = {}) => put(new T3.PlaneGeometry(w, h), mat, x, y, z, p, Object.assign({ ol: false, cast: false }, o));
function rodBetween(a, b, r, mat, parent, o = {}) {   // a thin rod from point a to point b
  const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const m = new T3.Mesh(new T3.CylinderGeometry(r, r, len, o.seg || 6), mat); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); m.castShadow = o.cast !== false; parent.add(m); return m;
}

// ---- sky, lights ----
const SKY = new T3.Mesh(new T3.SphereGeometry(600, 32, 16), new T3.ShaderMaterial({
  side: T3.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new T3.Color(0x5a9ad8) }, mid: { value: new T3.Color(0xa8cbe8) }, low: { value: new T3.Color(0xf0dcc0) } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > .1 ? mix(mid, top, smoothstep(.1, .7, h)) : mix(low, mid, smoothstep(-.05, .1, h)); gl_FragColor = vec4(c,1.); }',
})); SKY.renderOrder = -10; SC.add(SKY);
const HEMI = new T3.HemisphereLight(0xcfe0f4, 0x6a5a48, 1.0); SC.add(HEMI);
const SUN = new T3.DirectionalLight(0xffe6c4, 3); SUN.castShadow = true; SUN.shadow.mapSize.set(2048, 2048);
Object.assign(SUN.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 120 }); SUN.shadow.bias = -.0006; SUN.shadow.normalBias = .03;
SC.add(SUN); SC.add(SUN.target);
SC.fog = new T3.Fog(0xe8dcc6, 30, 160);

// ---- ground ----
const COURT = new T3.Mesh(new T3.PlaneGeometry(60, 30), MAT.paving); COURT.rotation.x = -Math.PI / 2; COURT.position.set(0, 0, -7.5); COURT.receiveShadow = true; SC.add(COURT);
const ROAD = new T3.Mesh(new T3.PlaneGeometry(200, 7), MAT.asphalt); ROAD.rotation.x = -Math.PI / 2; ROAD.position.set(0, .005, 11.5); ROAD.receiveShadow = true; SC.add(ROAD);
const FAR = new T3.Mesh(new T3.PlaneGeometry(400, 400), M({ color: 0x9a9080 })); FAR.rotation.x = -Math.PI / 2; FAR.position.y = -.01; FAR.receiveShadow = true; SC.add(FAR);

// ---- trees ----
function tree(x, z, s = 1, seed = 1, parent = SC, flowers = 0) {
  const g = new T3.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = seed * 1.7; parent.add(g); const R = rng(seed + 100);
  cyl(.3, .2, 3.0, MAT.bark, 0, 0, 0, g, { seg: 9, ol: .025 });
  for (let b = 0; b < 3; b++) { const br = cyl(.12, .06, 2.0, MAT.bark, 0, 2.3 + b * .25, 0, g, { seg: 6, ol: .02 }); br.rotation.z = (b - 1) * .85; br.rotation.x = (R() - .5) * .6; }
  for (let i = 0; i < 11; i++) {
    const r = .8 + R() * .9, a = R() * TAU, d = R() * 1.8, geo = new T3.IcosahedronGeometry(r, 1), pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) pos.setXYZ(k, pos.getX(k) * (1 + (R() - .5) * .3), pos.getY(k) * (.7 + (R() - .5) * .2), pos.getZ(k) * (1 + (R() - .5) * .3));
    geo.computeVertexNormals();
    put(geo, flowers && R() < flowers ? MAT.bloom : (R() < .5 ? MAT.leaf : MAT.leaf2), Math.cos(a) * d, 3.4 + R() * 1.4, Math.sin(a) * d, g, { ol: .035 });
  }
  return g;
}

// ===================== THE BUILDING (front face at z = 0) =====================
const BLD = new T3.Group(); SC.add(BLD);
const Y1 = 3.22;                      // first-floor level (corridor floor)
box(10, 3.0, 4, MAT.extA, 0, 0, -2, BLD, { ol: .03 });
box(10.4, .22, 5.8, MAT.slab, 0, 3.0, -1.2, BLD, { ol: .025 });
box(10, 2.88, 4, MAT.extB, 0, Y1, -2, BLD, { ol: .03 });
box(10.4, .2, 5.8, MAT.slab, 0, 6.1, -1.2, BLD, { ol: .025 });
box(10.4, .6, .14, MAT.extB, 0, 6.3, 1.63, BLD, { ol: .02 }); box(10.4, .6, .14, MAT.extB, 0, 6.3, -4.03, BLD, { ol: .02 });
for (const x of [-5.05, 5.05]) { box(.3, 3.0, .3, MAT.concrete, x, 0, 1.45, BLD); box(.3, 2.88, .3, MAT.concrete, x, Y1, 1.45, BLD); }
// corridor railing (green iron), open at the right end where the stairs arrive
{
  const z = 1.55; rodBetween([-5.0, Y1 + 1.0, z], [4.0, Y1 + 1.0, z], .03, MAT.iron, BLD); rodBetween([-5.0, Y1 + .5, z], [4.0, Y1 + .5, z], .018, MAT.iron, BLD);
  for (let x = -4.9; x <= 4.01; x += .18) rodBetween([x, Y1, z], [x, Y1 + 1.0, z], .011, MAT.iron, BLD, { cast: true });
}
// ground floor: Sharma Aunty's teal door, nameplate, barred window, rangoli, pots
box(2.2, .14, .7, MAT.concrete, -1.6, 0, .35, BLD, { ol: .015 });
box(1.25, 2.25, .12, MAT.woodDark, -1.6, .14, .02, BLD, { ol: .015 });
const ADOOR = box(1.05, 2.1, .06, MAT.doorTeal, -1.6, .16, .06, BLD, { ol: .012 });
const plate = plane(.36, .14, M({ map: TX.nameplate, roughness: .4, metalness: .5 }), -1.6, 2.55, .04, BLD);
box(1.3, 1.2, .1, MAT.woodDark, -3.7, 1.0, .02, BLD, { ol: .015 });
plane(1.1, 1.0, M({ color: 0x3a5a9a }), -3.7, 1.6, .05, BLD);
for (let i = 0; i < 7; i++) rodBetween([-4.22 + i * .17, 1.1, .1], [-4.22 + i * .17, 2.1, .1], .012, MAT.iron, BLD);
for (let i = 0; i < 3; i++) rodBetween([-4.3, 1.1 + i * .5, .1], [-3.1, 1.1 + i * .5, .1], .012, MAT.iron, BLD);
{ const r = plane(1.1, 1.1, new T3.MeshStandardMaterial({ map: TX.rangoli, transparent: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2 }), -1.6, .148, .95, BLD, { rx: -Math.PI / 2 }); r.receiveShadow = true; }
function pot(x, y, z, s, parent, plant = 1) {
  const g = new T3.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  cyl(.13, .18, .3, MAT.clay, 0, 0, 0, g, { ol: .012 });
  for (let i = 0; i < (plant ? 7 : 0); i++) { const a = i / 7 * TAU, l = put(new T3.ConeGeometry(.07, .4, 5), i % 2 ? MAT.leaf : MAT.leaf2, Math.cos(a) * .07, .48, Math.sin(a) * .07, g, { ol: .01 }); l.rotation.set(Math.sin(a) * .5, 0, Math.cos(a) * .5); }
  return g;
}
pot(-.75, .14, .4, 1.1, BLD); pot(-2.45, .14, .4, .9, BLD); pot(-2.6, .14, .55, .7, BLD);
// first floor: Neha's brown door (hinged, can swing open), doormat, window, the neighbour's padlocked door, tube light, clothesline
const NDOOR_X = 2.4;
box(1.2, 2.2, .12, MAT.woodDark, NDOOR_X, Y1, .02, BLD, { ol: .015 });
const NHINGE = new T3.Group(); NHINGE.position.set(NDOOR_X - .5, Y1 + .02, .07); BLD.add(NHINGE);
box(1.0, 2.08, .06, MAT.doorBrown, .5, 0, 0, NHINGE, { ol: .012 });
put(new T3.SphereGeometry(.03, 8, 6), MAT.steel, .88, 1.05, .05, NHINGE, { ol: false });
plane(.9, 2.0, M({ color: 0x2a2220 }), NDOOR_X, Y1 + 1.02, .085, BLD);   // the dark room behind when the door opens
const MAT_MESH = plane(.82, .5, MAT.mat, NDOOR_X, Y1 + .012, .5, BLD, { rx: -Math.PI / 2 }); MAT_MESH.receiveShadow = true;
box(1.3, 1.2, .1, MAT.woodDark, .3, Y1 + 1.0, .02, BLD, { ol: .015 }); plane(1.1, 1.0, M({ color: 0xe8d090 }), .3, Y1 + 1.6, .05, BLD);
for (let i = 0; i < 7; i++) rodBetween([-.22 + i * .17, Y1 + 1.1, .1], [-.22 + i * .17, Y1 + 2.1, .1], .012, MAT.iron, BLD);
box(1.2, 2.2, .12, MAT.woodDark, -2.8, Y1, .02, BLD, { ol: .015 }); box(1.0, 2.08, .06, MAT.doorTeal, -2.8, Y1 + .02, .07, BLD, { ol: .012 });
box(.08, .1, .04, MAT.ironDark, -2.8, Y1 + 1.1, .12, BLD, { ol: false });
const TUBE = box(.9, .05, .05, new T3.MeshBasicMaterial({ color: 0xf4f8ff }), NDOOR_X + 1.1, Y1 + 2.45, .06, BLD, { ol: .008, cast: false });
const TUBELIGHT = new T3.PointLight(0xe8f0ff, 0, 7, 1.6); TUBELIGHT.position.set(NDOOR_X + 1.1, Y1 + 2.3, .4); BLD.add(TUBELIGHT);
rodBetween([-4.6, Y1 + 2.55, 1.3], [1.2, Y1 + 2.55, 1.3], .008, MAT.ironDark, BLD, { cast: false });
[[-3.8, MAT.fabricB, .55], [-2.9, MAT.fabricP, .7], [-2.0, MAT.fabricY, .5], [-1.0, MAT.white, .65]].forEach(([x, m, h]) => { const c = plane(.6, h, m, x, Y1 + 2.55 - h / 2, 1.3, BLD); c.material = m.clone(); c.material.side = T3.DoubleSide; c.castShadow = true; });
pot(-.9, Y1, .35, .8, BLD); pot(3.5, Y1, .35, .9, BLD);
const CHAPPAL = new T3.Group(); CHAPPAL.position.set(NDOOR_X + .65, Y1, .35); BLD.add(CHAPPAL);
for (const dx of [0, .11]) box(.09, .025, .24, M({ color: 0xc0406a }), dx, 0, 0, CHAPPAL, { ol: .006 });
// the outside staircase (right end, rising toward the corridor)
const STEP_R = .23, STEP_D = .26, STEP_N = 14, STAIR_X0 = 5.2 + STEP_N * STEP_D;
for (let i = 0; i < STEP_N; i++) box(STEP_D + .01, (i + 1) * STEP_R, 1.3, MAT.concrete, STAIR_X0 - (i + .5) * STEP_D, 0, .85, SC, { ol: .015 });
{
  const zR = 1.48; rodBetween([STAIR_X0, 1.0, zR], [5.2, Y1 + 1.0, zR], .03, MAT.iron, SC);
  for (let i = 0; i <= STEP_N; i += 1) { const x = STAIR_X0 - i * STEP_D, y = i * STEP_R; rodBetween([x, y, zR], [x, y + 1.0, zR], .011, MAT.iron, SC); }
}
const stairPt = (u) => [lerp(STAIR_X0 - .15, 5.3, u), lerp(0, Y1, u), .85];    // a point on the stairs, u = 0 bottom .. 1 top
// scooter, gulmohar, the compound wall and gate, poles and wires, neighbouring buildings
{
  const g = new T3.Group(); g.position.set(-3.4, 0, 3.4); g.rotation.y = -.5; SC.add(g);
  const body = M({ color: 0xc8303a, roughness: .35, metalness: .3 });
  box(.34, .5, 1.1, body, 0, .25, 0, g, { ol: .015 }); box(.32, .14, .7, M({ color: 0x1e1e22 }), 0, .78, -.15, g, { ol: .012 });
  box(.36, .7, .2, body, 0, .2, .55, g, { ol: .015 }); rodBetween([0, .9, .6], [0, 1.15, .62], .03, MAT.ironDark, g); rodBetween([-.32, 1.15, .62], [.32, 1.15, .62], .02, MAT.ironDark, g);
  for (const z of [-.45, .55]) { const w = put(new T3.TorusGeometry(.2, .07, 8, 18), M({ color: 0x1a1a1a }), 0, .22, z, g, { ry: Math.PI / 2, ol: false }); }
}
tree(-8.2, 2.2, 1.25, 4, SC, .45); tree(-10, -7, 1.3, 6); tree(12, 4, 1.1, 8);
for (const [x0, x1] of [[-14, -1.2], [2.4, 14]]) box(x1 - x0, 1.25, .25, MAT.side, (x0 + x1) / 2, 0, 7.6, SC, { ol: .02 });
for (const x of [-1.3, 2.5]) box(.4, 1.6, .4, MAT.extA, x, 0, 7.6, SC, { ol: .02 });
for (const x of [-12, 6.5, 24]) { cyl(.1, .08, 8.5, M({ color: 0x8a8a86 }), x, 0, 8.6, SC, { seg: 8, ol: .015 }); }
for (const [a, b, sag] of [[-12, 6.5, .5], [6.5, 24, .5]]) for (let w = 0; w < 3; w++) {
  const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(V3(lerp(a, b, u), 8.2 - w * .25 - Math.sin(Math.PI * u) * sag, 8.6)); }
  const tube = new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts), 40, .012, 4), MAT.ironDark); SC.add(tube);
}
function building(x, z, w, d, h, mat, parent = SC) { box(w, h, d, mat, x, 0, z, parent, { ol: .04 }); for (let f = 1; f < h / 3; f++) box(w + .2, .15, d + .2, MAT.slab, x, f * 3, z, parent, { ol: .02 }); }
building(-14, -2.5, 7, 6, 9.2, MAT.side); building(13.5, -3, 6, 7, 6.2, MAT.extA); building(-2, -14, 14, 6, 12.2, MAT.side); building(16, -15, 8, 6, 15.2, MAT.extB);
building(-22, -12, 8, 8, 18.2, MAT.extA); building(26, -6, 8, 8, 9.2, MAT.side);
for (let i = 0; i < 18; i++) { const R = rng(200 + i), x = -60 + i * 7 + R() * 3, z = -35 - R() * 25; building(x, z, 5 + R() * 4, 5, 6 + Math.floor(R() * 6) * 3 + .2, R() < .5 ? MAT.side : MAT.extA); }

// ---- the steel tiffin ----
function makeTiffin(open = false) {
  const g = new T3.Group();
  if (!open) {
    for (let i = 0; i < 3; i++) cyl(.09, .09, .075, MAT.steel, 0, i * .078, 0, g, { ol: .006, seg: 24 });
    cyl(.092, .07, .03, MAT.steel, 0, .234, 0, g, { ol: .006, seg: 24 });
    for (const s of [-1, 1]) rodBetween([s * .1, .0, 0], [s * .1, .3, 0], .008, MAT.steel, g);
    put(new T3.TorusGeometry(.1, .01, 6, 20, Math.PI), MAT.steel, 0, .3, 0, g, { ol: false });
  }
  return g;
}
const TIFFIN = makeTiffin(); SC.add(TIFFIN);
// the open tiffin on Neha's table: dal, rice, two rotis (+ steam)
const OPENT = new T3.Group(); SC.add(OPENT);
{
  const bowl = (x, z, food) => {
    const b = new T3.Group(); b.position.set(x, 0, z); OPENT.add(b);
    const pts = [[.0, 0], [.085, 0], [.092, .07], [.088, .075]].map(([r, y]) => new T3.Vector2(r, y));
    const m = put(new T3.LatheGeometry(pts, 28), MAT.steel, 0, 0, 0, b, { ol: false }); m.material = MAT.steel.clone(); m.material.side = T3.DoubleSide;
    const rim = new T3.Mesh(new T3.TorusGeometry(.09, .004, 6, 28), OUT_MAT.clone()); rim.material.side = T3.FrontSide; rim.rotation.x = Math.PI / 2; rim.position.y = .074; b.add(rim);
    food(b); return b;
  };
  bowl(-.1, 0, b => { const d = new T3.Mesh(new T3.CircleGeometry(.084, 24), M({ color: 0xe8a62a, roughness: .35 })); d.rotation.x = -Math.PI / 2; d.position.y = .06; b.add(d);
    for (let i = 0; i < 6; i++) { const s = new T3.Mesh(new T3.SphereGeometry(.006, 5, 4), M({ color: 0x3a6a2a })); s.position.set(Math.cos(i) * .04, .062, Math.sin(i * 1.7) * .04); b.add(s); } });
  bowl(.1, 0, b => { const R = rng(9); for (let i = 0; i < 70; i++) { const s = new T3.Mesh(new T3.SphereGeometry(.008, 5, 3), MAT.white); const a = R() * TAU, d = Math.sqrt(R()) * .075; s.position.set(Math.cos(a) * d, .062 + (1 - d / .075) * .025 * R(), Math.sin(a) * d); s.scale.set(1, .6, 1.8); s.rotation.y = R() * 3; b.add(s); } });
  bowl(0, .17, b => { for (let i = 0; i < 2; i++) { const r = put(new T3.CylinderGeometry(.075, .075, .006, 26), M({ color: 0xd8a868, roughness: .9 }), (i - .5) * .015, .03 + i * .008, 0, b, { ol: .004 }); r.rotation.z = (i - .5) * .1; } });
}
const STEAMS = [];
for (let i = 0; i < 3; i++) { const s = new T3.Sprite(new T3.SpriteMaterial({ map: TX.steam, transparent: true, opacity: .6, depthWrite: false })); s.scale.set(.16, .32, 1); SC.add(s); STEAMS.push(s); }

// ===================== NEHA'S ROOM (at x = 200) =====================
const NR = new T3.Group(); NR.position.set(200, 0, 0); SC.add(NR);
const NRP = (x, y, z) => [200 + x, y, z];
{
  const fl = plane(3.6, 4.4, MAT.kota, 0, 0, 0, NR, { rx: -Math.PI / 2 }); fl.receiveShadow = true;
  box(.3, 3, 4.4, MAT.roomN, -1.95, 0, 0, NR, { ol: false });                               // left wall (window cut below)
  box(.3, 3, 4.4, MAT.roomN, 1.95, 0, 0, NR, { ol: false });                                // right wall
  box(3.6, .95, .3, MAT.roomN, 0, 2.05, -2.35, NR, { ol: false });                         // door wall: over the door
  box(1.95, 2.05, .3, MAT.roomN, -.83, 0, -2.35, NR, { ol: false }); box(.85, 2.05, .3, MAT.roomN, 1.38, 0, -2.35, NR, { ol: false });
  box(3.6, 3, .3, MAT.roomN, 0, 0, 2.35, NR, { ol: false });
  const ce = plane(3.6, 4.4, M({ color: 0xe8e4dc }), 0, 3, 0, NR, { rx: Math.PI / 2 });
}
// the door (hinged on its right, opens into the room) and what lies beyond it: the bright corridor
const NRH = new T3.Group(); NRH.position.set(1.0, .02, -2.24); NR.add(NRH);
box(.92, 2.0, .05, MAT.doorBrown, -.46, 0, 0, NRH, { ol: .012 }); put(new T3.SphereGeometry(.028, 8, 6), MAT.steel, -.84, 1.0, .05, NRH, { ol: false });
box(1.02, .08, .1, MAT.woodDark, .54, 2.0, -2.2, NR, { ol: .01 });
const BEYOND = new T3.Group(); NR.add(BEYOND);
{ const f = plane(4, 3, MAT.slab, .54, 0, -3.8, BEYOND, { rx: -Math.PI / 2 }); f.receiveShadow = true; plane(.8, .5, MAT.mat, .54, .012, -2.8, BEYOND, { rx: -Math.PI / 2 });
  for (let x = -1.4; x <= 2.5; x += .18) rodBetween([200 + x - 200, 0, -4.0], [x, 1.0, -4.0], .011, MAT.iron, BEYOND);
  rodBetween([-1.5, 1.0, -4.0], [2.6, 1.0, -4.0], .03, MAT.iron, BEYOND);
  const sk = plane(8, 6, new T3.MeshBasicMaterial({ map: TX.cityDay, fog: false }), .54, 1.6, -6.0, BEYOND); }
// window on the left wall with a city view
const NWIN_Z = .3;
box(.32, 1.1, 1.3, M({ color: 0x0 }), -1.95, 1.0, NWIN_Z, NR, { ol: false }).visible = false;
const NVIEW = plane(3.4, 1.7, new T3.MeshBasicMaterial({ map: TX.cityDay, fog: false }), -2.6, 1.6, NWIN_Z, NR, { ry: Math.PI / 2 });
for (const dz of [-.65, .65]) box(.12, 1.2, .08, MAT.woodDark, -1.78, 1.0, NWIN_Z + dz, NR, { ol: .01 });
box(.12, .08, 1.38, MAT.woodDark, -1.78, 1.0, NWIN_Z, NR, { ol: .01 }); box(.12, .08, 1.38, MAT.woodDark, -1.78, 2.15, NWIN_Z, NR, { ol: .01 });
for (let i = 0; i < 6; i++) rodBetween([-1.76, 1.05, NWIN_Z - .55 + i * .22], [-1.76, 2.15, NWIN_Z - .55 + i * .22], .01, MAT.ironDark, NR);
// the window hole: rebuild the left wall in pieces around it
NR.children.filter(c => c.isMesh && Math.abs(c.position.x + 1.95) < .01 && c.geometry.parameters && c.geometry.parameters.depth === 4.4).forEach(c => NR.remove(c));
box(.3, 3, 4.4 / 2 + NWIN_Z - .65, MAT.roomN, -1.95, 0, (-2.2 + NWIN_Z - .65) / 2, NR, { ol: false });
box(.3, 3, 2.2 - NWIN_Z - .65, MAT.roomN, -1.95, 0, (2.2 + NWIN_Z + .65) / 2, NR, { ol: false });
box(.3, 1.0, 1.3, MAT.roomN, -1.95, 0, NWIN_Z, NR, { ol: false }); box(.3, .85, 1.3, MAT.roomN, -1.95, 2.15, NWIN_Z, NR, { ol: false });
// the bed (right wall), table with hotplate and pan, suitcase, mirror, calendar, tube light, fairy lights
{
  const bed = new T3.Group(); bed.position.set(1.3, 0, .9); NR.add(bed);
  for (const [x, z] of [[-.42, -1.05], [.42, -1.05], [-.42, 1.05], [.42, 1.05]]) box(.06, .32, .06, MAT.woodDark, x, 0, z, bed, { ol: .01 });
  box(.92, .1, 2.2, MAT.wood, 0, .3, 0, bed, { ol: .015 }); box(.88, .14, 2.12, M({ color: 0xd85a6a }), 0, .4, 0, bed, { ol: .012 });
  box(.6, .1, .32, MAT.white, 0, .54, -.85, bed, { ol: .01 }); box(.86, .08, .9, M({ color: 0x3a7ab0 }), 0, .54, .5, bed, { ol: .01 });
}
const NTABLE = new T3.Group(); NTABLE.position.set(-1.45, 0, -1.2); NR.add(NTABLE);
box(.7, .05, .9, MAT.wood, 0, .72, 0, NTABLE, { ol: .012 });
for (const [x, z] of [[-.3, -.4], [.3, -.4], [-.3, .4], [.3, .4]]) box(.05, .72, .05, MAT.woodDark, x, 0, z, NTABLE, { ol: .008 });
box(.32, .06, .32, M({ color: 0x1a1a1c }), 0, .77, .1, NTABLE, { ol: .008 });
const COIL = put(new T3.TorusGeometry(.09, .012, 6, 24), new T3.MeshBasicMaterial({ color: 0x401010 }), 0, .835, .1, NTABLE, { rx: Math.PI / 2, ol: false });
const PAN = new T3.Group(); PAN.position.set(0, .84, .1); NTABLE.add(PAN);
cyl(.12, .12, .07, MAT.steel, 0, 0, 0, PAN, { ol: .008, seg: 24 }); rodBetween([.12, .05, 0], [.32, .07, 0], .012, MAT.ironDark, PAN);
for (let i = 0; i < 3; i++) box(.1, .02, .14, M({ color: 0xf2c12e }), -.2 + i * .04, .745 + i * .02, -.3, NTABLE, { ol: .005 });
cyl(.035, .035, .26, M({ color: 0x8ac0e8, transparent: true, opacity: .7 }), .22, .745, -.3, NTABLE, { ol: .006 });
const OPENT_ON_BED = NRP(1.25, .545, .35);
const NCHAIR = new T3.Group(); NCHAIR.position.set(-.85, 0, -1.25); NCHAIR.rotation.y = Math.PI / 2; NR.add(NCHAIR);
{ const red = M({ color: 0xc8302e, roughness: .5 });
  for (const [x, z] of [[-.19, -.19], [.19, -.19], [-.19, .19], [.19, .19]]) { const l = box(.035, .42, .035, red, x, 0, z, NCHAIR, { ol: .006 }); l.rotation.z = x * -.3; l.rotation.x = z * .3; }
  box(.44, .04, .42, red, 0, .42, 0, NCHAIR, { ol: .01 }); box(.44, .42, .04, red, 0, .46, .2, NCHAIR, { ol: .01 }); }
box(.5, .7, .25, M({ color: 0x2a4a7a }), -.6, 0, 1.9, NR, { ol: .015 });
box(.36, .5, .02, M({ color: 0xbcd8e8, roughness: .1, metalness: .5 }), .6, 1.4, 2.19, NR, { ol: .01, ry: Math.PI });
const NTUBE = box(.9, .05, .05, new T3.MeshBasicMaterial({ color: 0xf4f8ff }), -.5, 2.7, -2.18, NR, { ol: .008, cast: false });
const NLIGHT = new T3.PointLight(0xeef4ff, 6, 9, 1.4); NLIGHT.position.set(-.3, 2.5, -1.0); NR.add(NLIGHT);
const FAIRY = []; for (let i = 0; i < 16; i++) { const s = new T3.Mesh(new T3.SphereGeometry(.02, 6, 4), new T3.MeshBasicMaterial({ color: i % 2 ? 0xffd27a : 0xffb0d0 })); s.position.set(1.8, 2.3 - Math.sin(i / 15 * Math.PI) * .25, -1.5 + i * .2); NR.add(s); FAIRY.push(s); }

// ===================== SHARMA AUNTY'S HOME (at x = 400) =====================
const AR = new T3.Group(); AR.position.set(400, 0, 0); SC.add(AR);
const ARP = (x, y, z) => [400 + x, y, z];
{
  const fl = plane(6, 6, MAT.kota, 0, 0, 0, AR, { rx: -Math.PI / 2 }); fl.receiveShadow = true;
  box(.3, 3.1, 6, MAT.roomA, -3.15, 0, 0, AR, { ol: false }); box(.3, 3.1, 6, MAT.roomA, 3.15, 0, 0, AR, { ol: false });
  box(6, 3.1, .3, MAT.roomA, 0, 0, -3.15, AR, { ol: false }); box(6, 3.1, .3, MAT.roomA, 0, 0, 3.15, AR, { ol: false });
  plane(6, 6, M({ color: 0xf0ebe0 }), 0, 3.1, 0, AR, { rx: Math.PI / 2 });
}
// kitchen platform along the back wall (left half): granite top, gas stove, saucepan, steel rack, window
box(2.6, .85, .62, M({ color: 0xd8cdb8 }), -1.7, 0, -2.69, AR, { ol: .015 }); box(2.64, .05, .66, MAT.granite, -1.7, .85, -2.69, AR, { ol: .01 });
const STOVE = new T3.Group(); STOVE.position.set(-1.6, .9, -2.62); AR.add(STOVE);
box(.7, .08, .38, M({ color: 0x2a2a2e, roughness: .3, metalness: .6 }), 0, 0, 0, STOVE, { ol: .008 });
const FLAMES = [];
for (const x of [-.17, .17]) { put(new T3.TorusGeometry(.06, .012, 6, 18), MAT.ironDark, x, .09, 0, STOVE, { rx: Math.PI / 2, ol: false });
  const f = put(new T3.ConeGeometry(.055, .05, 14, 1, true), new T3.MeshBasicMaterial({ color: 0x5aa0ff, transparent: true, opacity: .85, side: T3.DoubleSide, toneMapped: false }), x, .115, 0, STOVE, { ol: false, cast: false }); FLAMES.push(f); }
const SAUCE = new T3.Group(); SAUCE.position.set(-.17, .13, 0); STOVE.add(SAUCE);
cyl(.09, .09, .11, MAT.steel, 0, 0, 0, SAUCE, { ol: .007, seg: 22 }); rodBetween([.09, .08, 0], [.28, .1, 0], .01, MAT.ironDark, SAUCE);
const CHAI = new T3.Mesh(new T3.CircleGeometry(.085, 22), M({ color: 0x9a5a2a, roughness: .3 })); CHAI.rotation.x = -Math.PI / 2; CHAI.position.y = .09; SAUCE.add(CHAI);
const STOVEGLOW = new T3.PointLight(0x5aa0ff, 0, 1.5, 2); STOVEGLOW.position.set(-.17, .25, .1); STOVE.add(STOVEGLOW);
box(1.8, .04, .3, MAT.steel, -1.7, 1.75, -2.85, AR, { ol: .008 });
for (let i = 0; i < 7; i++) { const p = put(new T3.CylinderGeometry(.12, .12, .015, 20), MAT.steel, -2.4 + i * .22, 1.9, -2.92, AR, { rx: Math.PI / 2 - .2, ol: .004 }); }
for (let i = 0; i < 6; i++) cyl(.05, .06, .16 + (i % 3) * .05, MAT.steel, -2.5 + i * .3, .9, -2.85, AR, { ol: .006, seg: 14 });
box(1.0, .9, .1, MAT.woodDark, -1.0, 1.95, -2.98, AR, { ol: .012 }).visible = true;
plane(.86, .76, new T3.MeshBasicMaterial({ map: TX.cityDay, fog: false }), -1.0, 2.4, -2.92, AR);
// the right half of the back wall: the daughter's photo, a puja shelf with a diya, a wall clock
box(.5, .62, .04, MAT.woodDark, 1.4, 1.5, -2.98, AR, { ol: .012 });
plane(.42, .54, M({ map: TX.daughter, roughness: .8 }), 1.4, 1.81, -2.955, AR);
box(.7, .04, .3, MAT.wood, 2.4, 1.2, -2.85, AR, { ol: .01 }); cyl(.04, .05, .03, MAT.clay, 2.3, 1.24, -2.85, AR, { ol: .006 });
const DIYA = new T3.Sprite(new T3.SpriteMaterial({ map: TX.glow, color: 0xffa040, transparent: true, opacity: .9, depthWrite: false, blending: T3.AdditiveBlending })); DIYA.scale.set(.2, .2, 1); DIYA.position.set(402.3, 1.33, -2.85); SC.add(DIYA);
const DIYALIGHT = new T3.PointLight(0xffa040, 1.2, 2.5, 2); DIYALIGHT.position.set(402.3, 1.4, -2.7); SC.add(DIYALIGHT);
{ const c = cyl(.18, .18, .04, M({ color: 0xf4efe2 }), .3, 2.4, -2.98, AR, { rx: Math.PI / 2, ol: .01 }); }
// dining table (centre) with two chairs on the far side, steel thalis
const DT = new T3.Group(); DT.position.set(.4, 0, -.4); AR.add(DT);
box(1.5, .05, .85, MAT.wood, 0, .74, 0, DT, { ol: .014 });
for (const [x, z] of [[-.68, -.36], [.68, -.36], [-.68, .36], [.68, .36]]) box(.06, .74, .06, MAT.woodDark, x, 0, z, DT, { ol: .008 });
const DT_FRONT = box(1.5, .5, .04, MAT.wood, 0, .26, .42, DT, { ol: .012 });   // a modesty panel that hides seated legs
function chair(x, z, ry, parent) { const g = new T3.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  for (const [lx, lz] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) box(.04, .45, .04, MAT.woodDark, lx, 0, lz, g, { ol: .006 });
  box(.46, .05, .46, MAT.wood, 0, .45, 0, g, { ol: .01 }); box(.46, .5, .05, MAT.wood, 0, .5, -.21, g, { ol: .01 }); return g; }
chair(-.35, -.85, 0, DT); chair(.35, -.85, 0, DT);
for (const x of [-.35, .35]) { put(new T3.CylinderGeometry(.16, .14, .02, 26), MAT.steel, x, .775, -.12, DT, { ol: .004 }); for (const d of [-.07, .07]) cyl(.035, .035, .03, MAT.steel, x + d, .785, -.18, DT, { ol: .003 }); }
// sofa (right wall), fridge (left wall), the ceiling fan
{ const s = new T3.Group(); s.position.set(2.6, 0, .8); s.rotation.y = -Math.PI / 2; AR.add(s);
  box(1.9, .42, .75, M({ color: 0x7a3a2a }), 0, 0, 0, s, { ol: .014 }); box(1.9, .5, .18, M({ color: 0x7a3a2a }), 0, .42, -.3, s, { ol: .014 });
  box(1.4, .02, .5, M({ color: 0xf4efe2 }), 0, .9, -.3, s, { ol: false }); }
box(.7, 1.6, .65, M({ color: 0x9ac0c8, roughness: .4, metalness: .2 }), -2.6, 0, .6, AR, { ol: .014 });
const FAN = new T3.Group(); FAN.position.set(.4, 2.75, -.2); AR.add(FAN);
cyl(.015, .015, .35, MAT.ironDark, 0, 0, 0, FAN, { ol: false }); cyl(.12, .12, .1, M({ color: 0xe8e2d4 }), 0, -.05, 0, FAN, { ol: .008 });
const BLADES = new T3.Group(); BLADES.position.y = -.02; FAN.add(BLADES);
for (let i = 0; i < 3; i++) { const b = box(.7, .015, .12, M({ color: 0xe8e2d4 }), .45, 0, 0, BLADES, { ol: .006 }); b.parent.remove(b); const piv = new T3.Group(); piv.rotation.y = i / 3 * TAU; piv.add(b); BLADES.add(piv); }
const ATUBE = box(1.0, .05, .05, new T3.MeshBasicMaterial({ color: 0xfff6e4 }), .3, 2.75, -2.98, AR, { ol: .008, cast: false });
const ALIGHT = new T3.PointLight(0xfff0d8, 9, 12, 1.3); ALIGHT.position.set(.3, 2.6, -.5); AR.add(ALIGHT);
const AWARM = new T3.PointLight(0xffc890, 3, 8, 1.5); AWARM.position.set(-1.5, 1.8, 1.5); AR.add(AWARM);

// ---- foreground layer: railings and the dining table are drawn again over the 2D people when they stand behind them ----
function fgEnable(obj) { obj.traverse(c => c.layers.enable(FG)); }
SC.traverse(c => { if (c.isMesh && c.material === MAT.iron && c.position.z > 1.4 && c.position.z < 1.6 && c.position.x < 100) fgEnable(c); });
DT.children.forEach(c => { if (!c.isGroup) fgEnable(c); });
[HEMI, SUN, TUBELIGHT, NLIGHT, ALIGHT, AWARM, STOVEGLOW, DIYALIGHT].forEach(l => l.layers.enable(FG));
function drawFG3D(ctx, o = {}) {
  CAM3.layers.set(FG); R3.setClearColor(0x000000, 0); const sv = SKY.visible; SKY.visible = false;
  R3.render(SC, CAM3); SKY.visible = sv; CAM3.layers.set(0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (o.blur) ctx.filter = `blur(${o.blur}px)`; ctx.drawImage(R3.domElement, 0, 0, W, H); ctx.restore();
}
function redrawNameplate() {   // the font may not be ready when the texture is first made
  const g = TX.nameplate.image.getContext('2d'), w = 256, h = 96;
  g.fillStyle = '#c9a24a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a5a1a'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8);
  g.fillStyle = '#3a2a10'; g.font = '700 46px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('शर्मा', w / 2, h / 2 + 4); TX.nameplate.needsUpdate = true;
}
let _npDone = false;

// ---- moods ----
const MOODS = {
  morning: { top: 0x5a9ad8, mid: 0xa8cbe8, low: 0xf2dcbc, fog: 0xead9bd, hemi: [0xcfe0f4, 0x7a6450, 1.2], sun: [0xffdcae, 3.2], dir: V3(.65, .55, .55), exp: 1.0, tube: 0, city: 'day' },
  day:     { top: 0x4a90da, mid: 0x9ecbee, low: 0xe8e0cc, fog: 0xe0dccc, hemi: [0xd0e4f8, 0x7a6a58, 1.3], sun: [0xfff2dc, 3.6], dir: V3(.4, .85, .45), exp: 1.0, tube: 0, city: 'day' },
  dawn:    { top: 0x34507e, mid: 0x7a90b4, low: 0xe8b890, fog: 0x8a94ac, hemi: [0x8aa0c8, 0x40382e, .8], sun: [0xffb888, 1.0], dir: V3(.9, .18, .4), exp: 1.05, tube: 1, city: 'day' },
  night:   { top: 0x0c1430, mid: 0x1e2a4a, low: 0x3a3a58, fog: 0x1a2038, hemi: [0x4a5a88, 0x201a18, .45], sun: [0x8aa0ff, .4], dir: V3(-.5, .6, .4), exp: 1.1, tube: 1, city: 'night' },
  evening: { top: 0x3a4a8a, mid: 0xd08a6a, low: 0xf4b070, fog: 0xd0987a, hemi: [0xe0a888, 0x4a3a30, .9], sun: [0xffa860, 2.4], dir: V3(-.8, .25, .5), exp: 1.05, tube: 1, city: 'day' },
};
let MOOD = null;
function setMood(name, t, o = {}) {
  const m = MOODS[name];
  if (!_npDone) { redrawNameplate(); _npDone = true; }
  if (MOOD !== name) {
    MOOD = name; const u = SKY.material.uniforms; u.top.value.set(m.top); u.mid.value.set(m.mid); u.low.value.set(m.low);
    SC.fog.color.set(m.fog); HEMI.color.set(m.hemi[0]); HEMI.groundColor.set(m.hemi[1]); SUN.color.set(m.sun[0]); R3.toneMappingExposure = m.exp;
    const ct = m.city === 'night' ? TX.cityNight : TX.cityDay; NVIEW.material.map = ct; NVIEW.material.needsUpdate = true;
  }
  HEMI.intensity = o.hemi ?? m.hemi[2]; SUN.intensity = o.sun ?? m.sun[1];
  SUN.position.copy(m.dir).normalize().multiplyScalar(60).add(V3(o.sunAt ?? 0, 0, 0)); SUN.target.position.set(o.sunAt ?? 0, 0, 0);
  TUBELIGHT.intensity = (o.tube ?? m.tube) * 5; TUBE.material.color.setScalar((o.tube ?? m.tube) ? 1 : .55);
  NLIGHT.intensity = o.nlight ?? 6; NTUBE.material.color.setScalar((o.nlight ?? 6) > .5 ? 1 : .4);
  FAIRY.forEach((f, i) => f.visible = (o.fairy ?? (name === 'night')) && true);
  NRH.rotation.y = o.nDoor ?? 0; NHINGE.rotation.y = -(o.door ?? 0);
  BEYOND.visible = (o.nDoor ?? 0) > .02;
  // the tiffin: where it is (or hidden)
  TIFFIN.visible = !!o.tiffin; if (o.tiffin) TIFFIN.position.set(...o.tiffin);
  OPENT.visible = !!o.openTiffin; if (o.openTiffin) OPENT.position.set(...o.openTiffin);
  STEAMS.forEach((s, i) => { const on = o.openTiffin || o.steamAt; s.visible = !!on; if (on) { const b = o.steamAt || o.openTiffin, ph = (t * .5 + i / 3) % 1; s.position.set(b[0] + (i - 1) * .08 + Math.sin(t * 2 + i) * .02, b[1] + .1 + ph * .3, b[2]); s.material.opacity = .55 * Math.sin(ph * Math.PI) * (o.steam ?? 1); s.scale.set(.12 + ph * .12, .24 + ph * .2, 1); } });
  COIL.material.color.set((o.hot ?? 0) > 0 ? 0xff4a1a : 0x401010);
  FLAMES.forEach((f, i) => { f.visible = (o.flame ?? 0) > 0; f.scale.set(1, 1 + .15 * Math.sin(t * 30 + i), 1); }); STOVEGLOW.intensity = (o.flame ?? 0) * 1.2;
  BLADES.rotation.y = t * 9;
  DIYA.material.opacity = .8 + .2 * Math.sin(t * 13);
}
// ---- camera, render, projection (same contract as before) ----
function cam3(pos, look, fov = 40, roll = 0) {
  CAM3.position.set(pos[0], pos[1], pos[2]); CAM3.up.set(0, 1, 0); CAM3.lookAt(look[0], look[1], look[2]); if (roll) CAM3.rotateZ(roll);
  CAM3.fov = fov; CAM3.updateProjectionMatrix(); CAM3.updateMatrixWorld(); SKY.position.copy(CAM3.position);
}
function draw3D(ctx, o = {}) { CAM3.layers.set(0); R3.setClearColor(0x000000, 1); R3.render(SC, CAM3); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (o.blur) ctx.filter = `blur(${o.blur}px)`; ctx.drawImage(R3.domElement, 0, 0, W, H); ctx.restore(); }
const _v = new T3.Vector3();
function scr(p) { _v.set(p[0], p[1], p[2]).project(CAM3); return [(_v.x + 1) / 2 * W, (1 - _v.y) / 2 * H, _v.z]; }
const PB = document.createElement('canvas'); PB.width = W; PB.height = H; const pbx = PB.getContext('2d');
// pose3D: work out a person's 2D pose at world feet p (hM metres tall) without drawing; stick3D draws it.
//   o.ik: { L|R|near|far: { p: worldPoint } } — 'near' is whichever hand is on the target's side of the body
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
// the world point of a posed person's hand (the figure is a flat card facing the camera at its feet)
const _r = new T3.Vector3();
function handWorld(opts, k) {
  const p = opts._hands[k][2], L = opts.lean || 0, py = p[1] + (opts.bob || 0);
  const lx = (p[0] * Math.cos(L) - py * Math.sin(L)) * (opts.flip || 1), ly = (p[0] * Math.sin(L) + py * Math.cos(L)) * (opts.squash || 1);
  const m = opts._world.hM / .96; _r.setFromMatrixColumn(CAM3.matrixWorld, 0); _r.y = 0; _r.normalize();
  const w = opts._world.p; return [w[0] + _r.x * lx * m, w[1] - ly * m, w[2] + _r.z * lx * m];
}
function stickLit(ctx, opts, lit) {
  if (!lit) { drawStick(ctx, opts); return; }
  pbx.setTransform(1, 0, 0, 1, 0, 0); pbx.globalCompositeOperation = 'source-over'; pbx.clearRect(0, 0, W, H); drawStick(pbx, opts);
  pbx.globalCompositeOperation = 'source-atop'; pbx.fillStyle = lit.wash; pbx.fillRect(0, 0, W, H);
  if (lit.warm) { const q = scr(lit.warm), gr = pbx.createRadialGradient(q[0], q[1], 0, q[0], q[1], lit.warmR || 900); gr.addColorStop(0, lit.warmCol || 'rgba(255,170,90,.28)'); gr.addColorStop(1, 'rgba(255,170,90,0)'); pbx.fillStyle = gr; pbx.fillRect(0, 0, W, H); }
  pbx.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(PB, 0, 0); ctx.restore();
}
const LIT = {
  morning: { wash: 'rgba(255,214,160,.08)' }, day: { wash: 'rgba(255,240,220,.04)' }, dawn: { wash: 'rgba(60,80,140,.22)' },
  night: { wash: 'rgba(40,60,110,.16)' }, room: { wash: 'rgba(255,230,190,.06)' }, evening: { wash: 'rgba(255,150,80,.14)' },
};
