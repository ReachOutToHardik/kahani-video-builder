// ---------- 3D world (three.js) behind flat 2D stick people ----------
// One WebGL renderer draws a real 3D set; each shot renders it into the 2D canvas, then draws the
// stick people on top at the screen point their 3D feet project to. Pieces on layer FG render in a
// second pass over the people (door frames, near grass).
const T3 = window.THREE;
const R3 = new T3.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
R3.setPixelRatio(1); R3.setSize(W, H, false);
R3.shadowMap.enabled = true; R3.shadowMap.type = T3.PCFSoftShadowMap;
R3.toneMapping = T3.ACESFilmicToneMapping; R3.toneMappingExposure = 1; R3.outputColorSpace = T3.SRGBColorSpace;
const SC = new T3.Scene();
const CAM3 = new T3.PerspectiveCamera(40, W / H, .05, 800);
const FG = 1;
const V3 = (x, y, z) => new T3.Vector3(x, y, z);
const R3rng = rng(77);

// ---- canvas textures ----
function canTex(w, h, fn, rep = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h);
  const t = new T3.CanvasTexture(c); if (srgb) t.colorSpace = T3.SRGBColorSpace;
  t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t;
}
function blotches(g, w, h, n, cols, r0, r1, a, seed) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = R() * h, r = r0 + R() * (r1 - r0);
    const gr = g.createRadialGradient(x, y, 0, x, y, r); const c = cols[Math.floor(R() * cols.length)];
    gr.addColorStop(0, c.replace('A', a)); gr.addColorStop(1, c.replace('A', 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    // wrap copies so the tile repeats cleanly
    for (const [dx, dy] of [[w, 0], [-w, 0], [0, h], [0, -h]]) { g.save(); g.translate(dx, dy); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); }
  }
}
function grainy(g, w, h, amt, seed) {
  const id = g.getImageData(0, 0, w, h), R = rng(seed);
  for (let i = 0; i < id.data.length; i += 4) { const v = (R() - .5) * amt; id.data[i] += v; id.data[i + 1] += v; id.data[i + 2] += v; }
  g.putImageData(id, 0, 0);
}
const TX = {};
TX.mud = canTex(512, 512, (g, w, h) => {
  g.fillStyle = '#7d5f41'; g.fillRect(0, 0, w, h);
  blotches(g, w, h, 90, ['rgba(60,42,26,A)', 'rgba(150,118,80,A)', 'rgba(95,80,52,A)', 'rgba(70,72,40,A)'], 20, 90, .35, 3);
  const R = rng(9); g.strokeStyle = 'rgba(40,28,18,.35)'; g.lineWidth = 1.2;
  for (let i = 0; i < 40; i++) { let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (R() - .5) * 40; y += (R() - .5) * 40; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 260; i++) { g.fillStyle = R() < .5 ? 'rgba(170,150,120,.5)' : 'rgba(40,30,20,.45)'; g.beginPath(); g.arc(R() * w, R() * h, .8 + R() * 2.4, 0, TAU); g.fill(); }
  grainy(g, w, h, 22, 4);
}, [14, 14]);
TX.wall = canTex(512, 512, (g, w, h) => {
  g.fillStyle = '#c99a62'; g.fillRect(0, 0, w, h);
  blotches(g, w, h, 60, ['rgba(150,105,60,A)', 'rgba(220,185,140,A)', 'rgba(120,90,60,A)'], 30, 110, .3, 5);
  g.fillStyle = '#8c4a2c'; g.fillRect(0, h * .78, w, h * .22);                     // terracotta lower band
  blotches(g, w, h * .22, 10, ['rgba(90,40,20,A)'], 20, 60, .25, 6);
  g.strokeStyle = '#f4ede0'; g.lineWidth = 4; g.fillStyle = '#f4ede0';            // white mandana zig-zag on the band edge
  g.beginPath(); for (let x = 0; x <= w; x += 32) { g.lineTo(x, h * .78 + 14); g.lineTo(x + 16, h * .78 + 2); } g.stroke();
  for (let x = 16; x < w; x += 32) { g.beginPath(); g.arc(x, h * .78 + 30, 4, 0, TAU); g.fill(); }
  const R = rng(12); g.strokeStyle = 'rgba(80,55,30,.25)'; g.lineWidth = 1.5;
  for (let i = 0; i < 25; i++) { let x = R() * w, y = R() * h * .7; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R() - .5) * 30; y += R() * 25; g.lineTo(x, y); } g.stroke(); }
  grainy(g, w, h, 18, 7);
});
TX.wallIn = canTex(512, 512, (g, w, h) => {
  g.fillStyle = '#b98c5a'; g.fillRect(0, 0, w, h);
  blotches(g, w, h, 70, ['rgba(130,95,55,A)', 'rgba(210,175,130,A)', 'rgba(100,75,45,A)'], 30, 120, .3, 15);
  g.fillStyle = '#6e3a24'; g.fillRect(0, h * .86, w, h * .14);
  grainy(g, w, h, 18, 17);
}, [2, 1]);
TX.tiles = canTex(256, 256, (g, w, h) => {
  g.fillStyle = '#5a2414'; g.fillRect(0, 0, w, h);
  const R = rng(21);
  for (let row = 0; row < 8; row++) for (let col = 0; col < 9; col++) {
    const x = col * 32 - (row % 2) * 16, y = row * 32, c = 120 + R() * 50;
    const gr = g.createLinearGradient(x, 0, x + 30, 0); gr.addColorStop(0, `rgb(${c * .7},${c * .32},${c * .2})`); gr.addColorStop(.5, `rgb(${c * 1.15},${c * .5},${c * .3})`); gr.addColorStop(1, `rgb(${c * .6},${c * .28},${c * .18})`);
    g.fillStyle = gr; g.beginPath(); g.roundRect(x + 1, y, 30, 34, [14, 14, 4, 4]); g.fill();
    g.strokeStyle = 'rgba(30,10,5,.6)'; g.lineWidth = 1.5; g.stroke();
  }
  grainy(g, w, h, 14, 22);
}, [6, 3]);
TX.wood = canTex(256, 512, (g, w, h) => {
  g.fillStyle = '#5e3f26'; g.fillRect(0, 0, w, h); const R = rng(31);
  for (let p = 0; p < 4; p++) {
    const x = p * 64, c = 80 + R() * 30; g.fillStyle = `rgb(${c},${c * .66},${c * .4})`; g.fillRect(x + 2, 0, 60, h);
    g.strokeStyle = 'rgba(30,18,10,.35)'; g.lineWidth = 1;
    for (let k = 0; k < 9; k++) { const gx = x + 6 + R() * 50; g.beginPath(); g.moveTo(gx, 0); for (let y = 0; y < h; y += 30) g.lineTo(gx + Math.sin(y * .02 + k) * 3, y); g.stroke(); }
    g.fillStyle = 'rgba(20,10,5,.8)'; g.fillRect(x, 0, 3, h);
  }
  for (let i = 0; i < 4; i++) { g.fillStyle = '#2a2a2e'; g.beginPath(); g.arc(20 + R() * 220, 40 + R() * 430, 5, 0, TAU); g.fill(); }
  grainy(g, w, h, 16, 32);
});
TX.brick = canTex(512, 256, (g, w, h) => {
  g.fillStyle = '#6e6458'; g.fillRect(0, 0, w, h); const R = rng(41);
  for (let row = 0; row < 8; row++) for (let col = 0; col < 9; col++) {
    const x = col * 64 - (row % 2) * 32, y = row * 32, c = 95 + R() * 45;
    g.fillStyle = `rgb(${c * 1.2},${c * .62},${c * .45})`; g.fillRect(x + 2, y + 2, 60, 28);
  }
  g.fillStyle = 'rgba(60,80,40,.55)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(R() * w, h - R() * 70, 6 + R() * 22, 0, TAU); g.fill(); } // moss low down
  blotches(g, w, h, 30, ['rgba(40,30,25,A)', 'rgba(70,90,50,A)'], 20, 60, .35, 44);
  grainy(g, w, h, 20, 42);
}, [5, 1]);
TX.weave = canTex(128, 128, (g, w, h) => {
  g.fillStyle = '#6a4e2c'; g.fillRect(0, 0, w, h); g.lineWidth = 5;
  for (let i = -w; i < w * 2; i += 12) { g.strokeStyle = '#c9a56a'; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.strokeStyle = '#b48d55'; g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); }
  grainy(g, w, h, 18, 52);
}, [3, 6]);
TX.mist = canTex(512, 256, (g, w, h) => {
  const R = rng(61);
  for (let i = 0; i < 70; i++) { const x = 60 + R() * (w - 120), y = h * .5 + (R() - .5) * h * .45, r = 30 + R() * 70; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
}, [1, 1], false);
TX.glow = canTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.2, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, [1, 1], false);
TX.moon = canTex(256, 256, (g, w, h) => {
  g.fillStyle = '#f3efdc'; g.beginPath(); g.arc(128, 128, 124, 0, TAU); g.fill();
  const R = rng(71); for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(150,145,130,${.2 + R() * .3})`; g.beginPath(); g.arc(40 + R() * 176, 40 + R() * 176, 6 + R() * 26, 0, TAU); g.fill(); }
}, [1, 1]);
TX.foot = canTex(64, 128, (g) => {   // a small bare footprint pressed into wet mud
  g.fillStyle = 'rgba(38,26,16,.92)';
  g.beginPath(); g.ellipse(32, 80, 15, 34, 0, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(30, 44, 17, 20, 0, 0, TAU); g.fill();
  [[14, 20, 6], [24, 14, 5.5], [33, 12, 5], [42, 15, 4.5], [50, 21, 4]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); });
  g.fillStyle = 'rgba(120,140,150,.35)'; g.beginPath(); g.ellipse(28, 70, 6, 18, 0, 0, TAU); g.fill();   // a little water sitting in it
});
TX.wet = canTex(256, 256, (g, w, h) => { blotches(g, w, h, 18, ['rgba(35,25,15,A)'], 30, 90, .6, 81); }, [1, 1]);

// ---- materials & mesh helpers ----
const M = (o) => new T3.MeshStandardMaterial(Object.assign({ roughness: .95, metalness: 0 }, o));
const MAT = {
  mud: M({ map: TX.mud }), wall: M({ map: TX.wall }), wallIn: M({ map: TX.wallIn }), tiles: M({ map: TX.tiles }),
  wood: M({ map: TX.wood }), woodDark: M({ color: 0x3a2618 }), brick: M({ map: TX.brick }), weave: M({ map: TX.weave }),
  plinth: M({ color: 0x8a6a48, map: TX.mud }), iron: M({ color: 0x2c2a2a, roughness: .6, metalness: .6 }), rope: M({ color: 0x8a7350 }),
  bark: M({ color: 0x3e2e22 }), leaf: M({ color: 0x2f4a26, flatShading: true }), leaf2: M({ color: 0x3d5a2c, flatShading: true }),
  hay: M({ color: 0xb8954e, flatShading: true }), clay: M({ color: 0x9a4a2c, roughness: .8 }), stone: M({ color: 0x6d675e, flatShading: true }),
  black: new T3.MeshBasicMaterial({ color: 0x050608 }), tin: M({ color: 0x4a6a7a, roughness: .5, metalness: .4 }),
};
const OUT_MAT = new T3.MeshBasicMaterial({ color: 0x221c22, side: T3.BackSide });
function outline(mesh, t = .025) {
  const gm = mesh.geometry; gm.computeBoundingBox(); const b = gm.boundingBox, sz = new T3.Vector3(), c = new T3.Vector3(); b.getSize(sz); b.getCenter(c);
  const o = new T3.Mesh(gm, OUT_MAT); const k = v => (v + 2 * t) / Math.max(v, 1e-3);
  o.scale.set(k(sz.x), k(sz.y), k(sz.z)); o.position.set(c.x * (1 - o.scale.x), c.y * (1 - o.scale.y), c.z * (1 - o.scale.z));
  mesh.add(o); return mesh;
}
function put(geo, mat, x, y, z, parent, o = {}) {
  const m = new T3.Mesh(geo, mat); m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false;
  if (o.ol !== false) outline(m, o.ol || .025);
  parent.add(m); return m;
}
const box = (w, h, d, mat, x, y, z, p, o) => put(new T3.BoxGeometry(w, h, d).translate(0, h / 2, 0), mat, x, y, z, p, o);
const cyl = (r0, r1, h, mat, x, y, z, p, o = {}) => put(new T3.CylinderGeometry(r1, r0, h, o.seg || 12).translate(0, h / 2, 0), mat, x, y, z, p, o);
function setLayer(obj, l) { obj.traverse(c => c.layers.set(l)); }

// ---- sky, moon, stars ----
const SKY = new T3.Mesh(new T3.SphereGeometry(500, 32, 16), new T3.ShaderMaterial({
  side: T3.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new T3.Color(0x0a1022) }, mid: { value: new T3.Color(0x1d2c4a) }, low: { value: new T3.Color(0x2c3a52) } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > .12 ? mix(mid, top, smoothstep(.12, .7, h)) : mix(low, mid, smoothstep(-.05, .12, h)); gl_FragColor = vec4(c,1.); }',
}));
SKY.renderOrder = -10; SC.add(SKY);
const SKYG = new T3.Group(); SC.add(SKYG);      // things that ride with the camera: moon, stars
const MOON = new T3.Mesh(new T3.CircleGeometry(14, 48), new T3.MeshBasicMaterial({ map: TX.moon, fog: false, toneMapped: false }));
const MOONGLOW = new T3.Sprite(new T3.SpriteMaterial({ map: TX.glow, color: 0x9fb4e0, transparent: true, opacity: .55, depthWrite: false, fog: false, blending: T3.AdditiveBlending }));
MOONGLOW.scale.set(150, 150, 1); SKYG.add(MOONGLOW); SKYG.add(MOON);
const MOON_DIR = V3(-.45, .42, -.79).normalize();
MOON.position.copy(MOON_DIR).multiplyScalar(400); MOON.lookAt(0, 0, 0); MOONGLOW.position.copy(MOON.position);
const STARS = (() => {
  const n = 1400, p = new Float32Array(n * 3), R = rng(91);
  for (let i = 0; i < n; i++) { const a = R() * TAU, y = .08 + R() * .92, r = Math.sqrt(1 - y * y); p.set([Math.cos(a) * r * 450, y * 450, Math.sin(a) * r * 450], i * 3); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(p, 3));
  return new T3.Points(g, new T3.PointsMaterial({ color: 0xdfe6ff, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: .8 }));
})();
SKYG.add(STARS);
// dark clouds drifting past the moon
const CLOUDS = [];
for (let i = 0; i < 6; i++) {
  const s = new T3.Sprite(new T3.SpriteMaterial({ map: TX.mist, color: 0x2a3550, transparent: true, opacity: .9, depthWrite: false, fog: false }));
  s.scale.set(260, 80, 1); SKYG.add(s); CLOUDS.push(s);
}

// ---- lights ----
const HEMI = new T3.HemisphereLight(0x8090c0, 0x302820, .6); SC.add(HEMI);
const KEY = new T3.DirectionalLight(0xaabfff, 1.2); KEY.castShadow = true;
KEY.shadow.mapSize.set(2048, 2048); Object.assign(KEY.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 120 }); KEY.shadow.bias = -.0008; KEY.shadow.normalBias = .03;
SC.add(KEY); SC.add(KEY.target);

// ---- ground ----
const GROUND3 = (() => { const sh = new T3.Shape(); sh.moveTo(-200, -200); sh.lineTo(200, -200); sh.lineTo(200, 200); sh.lineTo(-200, 200); sh.closePath();
  const hole = new T3.Path(); hole.absarc(6.6, 5.2, .8, 0, TAU, true); sh.holes.push(hole);   // the mouth of the well (shape y = -world z)
  const g = new T3.ShapeGeometry(sh, 48); const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 400 + .5, pos.getY(i) / 400 + .5);
  return new T3.Mesh(g, MAT.mud); })(); GROUND3.rotation.x = -Math.PI / 2; GROUND3.receiveShadow = true; SC.add(GROUND3);

// ---- trees ----
function tree(x, z, s = 1, seed = 1, parent = SC, kind = 0) {
  const g = new T3.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = seed * 1.7; parent.add(g);
  const R = rng(seed + 100);
  cyl(.42, .26, 3.2, MAT.bark, 0, 0, 0, g, { seg: 9, ol: .03 });
  for (let b = 0; b < 3; b++) {   // crooked branches
    const br = cyl(.16, .07, 2.2, MAT.bark, 0, 2.4 + b * .3, 0, g, { seg: 6, ol: .025 }); br.rotation.z = (b - 1) * .8 + (R() - .5) * .3; br.rotation.x = (R() - .5) * .6;
  }
  const n = kind ? 5 : 9;
  for (let i = 0; i < n; i++) {
    const r = .9 + R() * 1.1, a = R() * TAU, d = R() * 1.5;
    const geo = new T3.IcosahedronGeometry(r, 1); const pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) pos.setXYZ(k, pos.getX(k) * (1 + (R() - .5) * .3), pos.getY(k) * (.75 + (R() - .5) * .2), pos.getZ(k) * (1 + (R() - .5) * .3));
    geo.computeVertexNormals();
    put(geo, R() < .5 ? MAT.leaf : MAT.leaf2, Math.cos(a) * d, 3.4 + R() * 1.6 + (kind ? 0 : 0), Math.sin(a) * d, g, { ol: .04 });
  }
  return g;
}
function deadTree(x, z, s = 1, seed = 1, parent = SC) {   // the bare, crooked tree by the well
  const g = new T3.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g); const R = rng(seed);
  const trunk = cyl(.38, .18, 3.6, MAT.bark, 0, 0, 0, g, { seg: 8, ol: .03 }); trunk.rotation.z = .12;
  const limb = (px, py, len, rz, rx, w, d) => {
    const m = cyl(w, w * .45, len, MAT.bark, px, py, 0, g, { seg: 6, ol: .02 }); m.rotation.z = rz; m.rotation.x = rx;
    if (d > 0) { const tip = V3(0, len, 0).applyEuler(m.rotation).add(m.position); for (let k = 0; k < 2; k++) limb(tip.x, tip.y, len * .62, rz + (k ? .6 : -.6) + (R() - .5) * .4, rx + (R() - .5) * .8, w * .55, d - 1); }
  };
  limb(.3, 3.2, 1.8, -.7, .2, .15, 2); limb(-.1, 3.4, 1.6, .8, -.3, .14, 2); limb(.1, 3.5, 1.4, .1, .7, .12, 2);
  return g;
}

// ---- the hut ----
const HUT = new T3.Group(); SC.add(HUT);
const DOOR_Z = 2.25, PL = .32;      // front wall z, plinth height
box(7.6, PL, 5.6, MAT.plinth, 0, 0, .55, HUT, { ol: .03 });
box(7, 2.55, 4.5, MAT.wall, 0, PL, 0, HUT, { ol: .03 });
// gable roof (ridge along x)
{
  const pitch = .62, half = 3.0, len = 8.2;
  for (const s of [-1, 1]) {
    const r = box(len, .12, half / Math.cos(pitch), MAT.tiles, 0, 0, 0, HUT, { ol: .03 });
    r.geometry.translate(0, -.06, 0); r.rotation.x = s * pitch; r.position.set(0, PL + 2.55 + half * Math.tan(pitch) * .5 + .12, s * half / 2 * .98);
  }
  // gable triangles
  const tp = Math.tan(pitch), tri = new T3.Shape(); tri.moveTo(-2.25, 0); tri.lineTo(2.25, 0); tri.lineTo(2.25, .75 * tp + .06); tri.lineTo(0, 3 * tp + .06); tri.lineTo(-2.25, .75 * tp + .06); tri.closePath();
  for (const s of [-1, 1]) { const m = put(new T3.ShapeGeometry(tri), MAT.wall, s * 3.5, PL + 2.55, 0, HUT, { ry: Math.PI / 2, ol: false }); m.material = MAT.wall.clone(); m.material.side = T3.DoubleSide; }
}
// verandah posts and a front beam
for (const x of [-3.3, -1.2, 1.2, 3.3]) cyl(.09, .08, 2.45, MAT.woodDark, x, PL, 3.05, HUT, { seg: 8 });
box(7.2, .16, .18, MAT.woodDark, 0, PL + 2.45, 3.05, HUT);
// the front door: frame + two leaves + a chain latch
const DOOR = new T3.Group(); DOOR.position.set(0, PL, DOOR_Z + .02); HUT.add(DOOR);
box(1.42, .14, .16, MAT.woodDark, 0, 2.02, 0, DOOR); box(.14, 2.1, .16, MAT.woodDark, -.7, 0, 0, DOOR); box(.14, 2.1, .16, MAT.woodDark, .7, 0, 0, DOOR);
const LEAF_L = box(.6, 1.98, .06, MAT.wood, -.31, .02, -.02, DOOR, { ol: .015 }), LEAF_R = box(.6, 1.98, .06, MAT.wood, .31, .02, -.02, DOOR, { ol: .015 });
for (const lf of [LEAF_L, LEAF_R]) for (const y of [.35, 1.0, 1.65]) for (const dx of [-.2, 0, .2]) put(new T3.SphereGeometry(.025, 6, 4), MAT.iron, dx, y, .04, lf, { ol: false });
put(new T3.TorusGeometry(.05, .012, 6, 12), MAT.iron, 0, 1.15, .07, DOOR, { ol: false });
// window with bars, left of the door
box(.9, .8, .1, MAT.woodDark, -2.2, PL + 1.0, DOOR_Z + .01, HUT);
box(.72, .62, .02, MAT.black, -2.2, PL + 1.09, DOOR_Z + .05, HUT, { ol: false });
for (let i = 0; i < 5; i++) cyl(.015, .015, .62, MAT.iron, -2.5 + i * .15, PL + 1.09, DOOR_Z + .08, HUT, { ol: false, seg: 5 });
// a hanging lantern by the door (night)
const LANTERN = new T3.Group(); LANTERN.position.set(.95, PL + 1.95, DOOR_Z + .3); HUT.add(LANTERN);
cyl(.09, .09, .04, MAT.iron, 0, -.32, 0, LANTERN, { ol: .01 });
const LGLASS = cyl(.07, .07, .2, new T3.MeshBasicMaterial({ color: 0xffc070, toneMapped: false }), 0, -.28, 0, LANTERN, { ol: .01, cast: false });
cyl(.05, .1, .07, MAT.iron, 0, -.08, 0, LANTERN, { ol: .01 });
const LAMP = new T3.PointLight(0xff9a40, 6, 10, 1.6); LAMP.position.set(0, -.2, .1); LANTERN.add(LAMP);
const LAMPGLOW = new T3.Sprite(new T3.SpriteMaterial({ map: TX.glow, color: 0xffa050, transparent: true, opacity: .6, depthWrite: false, blending: T3.AdditiveBlending }));
LAMPGLOW.scale.set(1.2, 1.2, 1); LAMPGLOW.position.set(0, -.2, 0); LANTERN.add(LAMPGLOW);
// courtyard pieces
function charpai(x, z, ry, parent = SC) {
  const g = new T3.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  for (const [lx, lz] of [[-.9, -.42], [.9, -.42], [-.9, .42], [.9, .42]]) cyl(.05, .045, .45, MAT.woodDark, lx, 0, lz, g, { seg: 6, ol: .015 });
  box(1.95, .07, .08, MAT.woodDark, 0, .4, -.44, g, { ol: .015 }); box(1.95, .07, .08, MAT.woodDark, 0, .4, .44, g, { ol: .015 });
  box(.08, .07, .9, MAT.woodDark, -.95, .4, 0, g, { ol: .015 }); box(.08, .07, .9, MAT.woodDark, .95, .4, 0, g, { ol: .015 });
  box(1.84, .03, .82, MAT.weave, 0, .41, 0, g, { ol: false });
  return g;
}
charpai(-3.1, 5.2, .3);
{ // tulsi chaura
  const g = new T3.Group(); g.position.set(2.4, 0, 5.6); SC.add(g);
  box(.7, .5, .7, MAT.wall, 0, 0, 0, g); box(.5, .45, .5, MAT.wall, 0, .5, 0, g); box(.6, .06, .6, MAT.plinth, 0, .95, 0, g);
  for (let i = 0; i < 6; i++) put(new T3.ConeGeometry(.13, .5, 5), MAT.leaf2, Math.cos(i) * .1, 1.22, Math.sin(i) * .1, g, { ol: .012 });
}
// clay pots on the plinth
function matka(x, y, z, s, parent = SC) {
  const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(new T3.Vector2(Math.max(.02, Math.sin(u * Math.PI) * .26 + (u > .85 ? .05 : 0)) * s, u * .55 * s)); }
  return put(new T3.LatheGeometry(pts, 16), MAT.clay, x, y, z, parent, { ol: .015 });
}
matka(-1.3, PL, 2.75, 1); matka(-1.75, PL, 2.65, .8); matka(1.6, PL, 2.7, .9);
// haystack, a second hut far off, boundary wall, trees
put(new T3.ConeGeometry(1.6, 2.6, 9), MAT.hay, -8.5, 1.3, 8.5, SC, { ol: .04 });
{
  const g = new T3.Group(); g.position.set(-13, 0, -7); g.rotation.y = .6; SC.add(g);
  box(5, 2.2, 3.6, MAT.wall, 0, 0, 0, g, { ol: .04 }); const r = put(new T3.ConeGeometry(3.6, 1.8, 4), MAT.tiles, 0, 3.1, 0, g, { ol: .04, ry: Math.PI / 4 }); r.scale.set(1, 1, .75);
}
for (const [x0, x1] of [[-11, -1.4], [1.4, 11]]) { const w = box(x1 - x0, 1.15, .4, MAT.wall, (x0 + x1) / 2, 0, 13, SC, { ol: .03 }); }
box(.4, 1.15, 17, MAT.wall, -11, 0, 4.5, SC, { ol: .03 });
tree(-6.2, 1.5, 1.15, 3); tree(-8.5, -4, 1.3, 5); tree(9.5, 6, 1.2, 7); tree(-14, 4, 1.4, 9); tree(13, -10, 1.5, 11, SC, 1);
const R0 = rng(5);
for (let i = 0; i < 46; i++) { const a = R0() * TAU, d = 28 + R0() * 22; tree(Math.cos(a) * d, Math.sin(a) * d, 1.2 + R0() * .8, 20 + i, SC, i % 2); }

// ---- the well (behind the house, to the right) ----
const WELL = new T3.Group(); const WX = 6.6, WZ = -5.2; WELL.position.set(WX, 0, WZ); SC.add(WELL);
{
  const prof = [[.78, -3.5], [.78, .82], [.84, .9], [1.06, .9], [1.1, .84], [1.1, 0], [1.16, -.02]].map(([r, y]) => new T3.Vector2(r, y));
  const ring = put(new T3.LatheGeometry(prof, 28), MAT.brick, 0, 0, 0, WELL, { ol: false }); ring.material = MAT.brick.clone(); ring.material.side = T3.DoubleSide;
  const rimOl = new T3.Mesh(new T3.TorusGeometry(1.1, .02, 6, 40), OUT_MAT.clone()); rimOl.material.side = T3.FrontSide; rimOl.rotation.x = Math.PI / 2; rimOl.position.y = .87; WELL.add(rimOl);
  const rimIn = new T3.Mesh(new T3.TorusGeometry(.8, .018, 6, 40), rimOl.material); rimIn.rotation.x = Math.PI / 2; rimIn.position.y = .88; WELL.add(rimIn);
  const water = new T3.Mesh(new T3.CircleGeometry(.79, 28), new T3.MeshStandardMaterial({ color: 0x05080a, roughness: .15, metalness: .6 })); water.rotation.x = -Math.PI / 2; water.position.y = -2.4; WELL.add(water);
  const shaft = new T3.Mesh(new T3.CylinderGeometry(.77, .77, 2.2, 28, 1, true), new T3.MeshBasicMaterial({ color: 0x000000, side: T3.BackSide, transparent: true, opacity: .75 })); shaft.position.y = -1.5; WELL.add(shaft);
  // frame, pulley, rope, bucket
  for (const s of [-1, 1]) { const p = box(.15, 2.5, .15, MAT.woodDark, s * 1.25, 0, 0, WELL, { ol: .02 }); p.rotation.z = -s * .04; }
  const bar = cyl(.06, .06, 2.7, MAT.woodDark, 0, 2.45, 0, WELL, { ol: .015, seg: 8 }); bar.geometry.translate(0, -1.35, 0); bar.rotation.z = Math.PI / 2; bar.position.set(0, 2.45, 0);
  put(new T3.TorusGeometry(.14, .04, 8, 18), MAT.iron, 0, 2.38, 0, WELL, { ol: false });
}
const BUCKET = new T3.Group(); BUCKET.position.set(0, 2.38, 0); WELL.add(BUCKET);
cyl(.012, .012, 1.3, MAT.rope, 0, -1.3, 0, BUCKET, { ol: false, seg: 4 });
cyl(.16, .2, .3, MAT.tin, 0, -1.62, 0, BUCKET, { ol: .012 });
put(new T3.TorusGeometry(.17, .01, 4, 16, Math.PI), MAT.iron, 0, -1.32, 0, BUCKET, { ol: false });
const WELLGLOW = new T3.PointLight(0x7fb0d0, 0, 7, 1.4); WELLGLOW.position.set(0, -.6, 0); WELL.add(WELLGLOW);
deadTree(WX + 2.6, WZ - 2.2, 1.25, 7);
{ // stones and dry leaves around the well
  const R = rng(13);
  for (let i = 0; i < 14; i++) { const a = R() * TAU, d = 1.3 + R() * 1.2; const st = put(new T3.DodecahedronGeometry(.08 + R() * .14, 0), MAT.stone, WX + Math.cos(a) * d, .04, WZ + Math.sin(a) * d, SC, { ol: .012 }); st.scale.y = .5; }
  const leafG = new T3.PlaneGeometry(.12, .07); const lm = new T3.MeshStandardMaterial({ color: 0x8a6a2a, side: T3.DoubleSide, roughness: 1 });
  const lv = new T3.InstancedMesh(leafG, lm, 260); const o = new T3.Object3D();
  for (let i = 0; i < 260; i++) { const a = R() * TAU, d = .9 + Math.pow(R(), .6) * 4.5; o.position.set(WX + Math.cos(a) * d, .012 + R() * .01, WZ + Math.sin(a) * d); o.rotation.set(-Math.PI / 2, 0, R() * TAU); o.updateMatrix(); lv.setMatrixAt(i, o.matrix); lv.setColorAt(i, new T3.Color().setHSL(.08 + R() * .05, .5, .2 + R() * .2)); }
  lv.receiveShadow = true; SC.add(lv);
}
// the morning: wet mud by the well and small footprints from the well, round the corner, to the front door
const MORNING = new T3.Group(); SC.add(MORNING);
const TRAIL = new T3.CatmullRomCurve3([V3(WX - .7, 0, WZ + .55), V3(WX - 1.5, 0, WZ + 2.4), V3(4.6, 0, -.6), V3(4.1, 0, 2.4), V3(2.6, 0, 3.75), V3(.9, 0, 3.55), V3(.15, 0, 3.3)]);
{
  const wet = new T3.Mesh(new T3.PlaneGeometry(4.2, 4.2), new T3.MeshStandardMaterial({ map: TX.wet, transparent: true, roughness: .25, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
  wet.rotation.x = -Math.PI / 2; wet.position.set(WX - .8, .006, WZ + 1.2); MORNING.add(wet);
  const fm = new T3.MeshStandardMaterial({ map: TX.foot, transparent: true, roughness: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const len = TRAIL.getLength(), n = Math.floor(len / .3);
  for (let i = 0; i < n; i++) {
    const u = i / n, p = TRAIL.getPointAt(u), tg = TRAIL.getTangentAt(u), side = i % 2 ? 1 : -1;
    const nx = -tg.z, nz = tg.x, f = new T3.Mesh(new T3.PlaneGeometry(.11, .22), fm);
    f.rotation.order = 'YXZ'; f.rotation.y = Math.atan2(tg.x, tg.z) + Math.PI; f.rotation.x = -Math.PI / 2;
    f.position.set(p.x + nx * side * .07, .01, p.z + nz * side * .07); f.scale.x = side; MORNING.add(f);
  }
}

// ---- mist: soft planes that turn to the camera and drift ----
const MIST = [];
{
  const R = rng(33), spots = [[0, 7], [-4, 9], [4, 9], [6, -2], [7, -6], [3, -7], [-3, 11], [9, 2], [-7, 3], [1, 11], [5, -4], [8, -8]];
  spots.forEach(([x, z], i) => {
    const m = new T3.Mesh(new T3.PlaneGeometry(9 + R() * 5, 2.4 + R()), new T3.MeshBasicMaterial({ map: TX.mist, transparent: true, depthWrite: false, opacity: .6, color: 0xbfd0ea }));
    m.position.set(x, .7 + R() * .5, z); m.userData = { x, z, ph: R() * TAU, sp: .15 + R() * .2 }; SC.add(m); MIST.push(m);
  });
}

// ---- the inside of the hut (built away from the village, at x = 200) ----
const ROOM = new T3.Group(); ROOM.position.set(200, 0, 0); SC.add(ROOM);
const RD = -3;     // the inside of the door wall
{
  const fl = new T3.Mesh(new T3.PlaneGeometry(7, 7), MAT.mud); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; ROOM.add(fl);
  box(1.0, 3, 7, MAT.wallIn, -3.5, 0, 0, ROOM, { ol: false });            // left wall
  box(1.0, 3, 2.5, MAT.wallIn, 3.5, 0, -2.25, ROOM, { ol: false }); box(1.0, 3, 3.7, MAT.wallIn, 3.5, 0, 1.65, ROOM, { ol: false });   // right wall around the window
  box(1.0, 1.2, .8, MAT.wallIn, 3.5, 0, -.6, ROOM, { ol: false }); box(1.0, 1.0, .8, MAT.wallIn, 3.5, 2.0, -.6, ROOM, { ol: false });
  box(7, 3, .3, MAT.wallIn, 0, 2.05, RD - .15, ROOM, { ol: false });       // over the door
  box(2.7, 2.05, .3, MAT.wallIn, -2.0, 0, RD - .15, ROOM, { ol: false }); box(2.7, 2.05, .3, MAT.wallIn, 2.0, 0, RD - .15, ROOM, { ol: false });
  const ceil = new T3.Mesh(new T3.PlaneGeometry(7, 7), MAT.woodDark); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3; ROOM.add(ceil);
  for (let i = -3; i <= 3; i++) box(.16, .16, 7, MAT.woodDark, i * .9, 2.84, 0, ROOM, { ol: .015 });   // ceiling beams
  }
// the door from inside, with the chain latch (kundi) at the seam
const RDOOR = new T3.Group(); RDOOR.position.set(0, 0, RD + .02); ROOM.add(RDOOR);
box(1.42, .14, .14, MAT.woodDark, 0, 1.98, 0, RDOOR); box(.14, 2.05, .14, MAT.woodDark, -.68, 0, 0, RDOOR); box(.14, 2.05, .14, MAT.woodDark, .68, 0, 0, RDOOR);
const RLEAF_L = box(.6, 1.94, .06, MAT.wood, -.31, .02, .02, RDOOR, { ol: .012 }), RLEAF_R = box(.6, 1.94, .06, MAT.wood, .31, .02, .02, RDOOR, { ol: .012 });
for (const lf of [RLEAF_L, RLEAF_R]) { box(.5, .06, .03, MAT.woodDark, 0, .45, .04, lf, { ol: false }); box(.5, .06, .03, MAT.woodDark, 0, 1.45, .04, lf, { ol: false }); }
const KUNDI = new T3.Group(); KUNDI.position.set(0, 1.05, .1); RDOOR.add(KUNDI);   // the latch hasp on the left leaf, the staple on the right
put(new T3.TorusGeometry(.035, .01, 6, 12), MAT.iron, .09, 0, 0, KUNDI, { ol: false });
const KCHAIN = new T3.Group(); KUNDI.add(KCHAIN);
for (let i = 0; i < 4; i++) { const l = put(new T3.TorusGeometry(.022, .007, 5, 10), MAT.iron, -.03 - i * .035, 0, 0, KCHAIN, { ol: false }); l.rotation.y = i % 2 ? Math.PI / 2 : 0; l.rotation.z = Math.PI / 2; }
// moonlight leaking under the door and through the seam
const SEAM = new T3.Mesh(new T3.PlaneGeometry(1.2, .025), new T3.MeshBasicMaterial({ color: 0x9fc0ff, toneMapped: false, transparent: true, opacity: .9 }));
SEAM.position.set(0, .012, RD + .05); ROOM.add(SEAM);
const SEAMV = new T3.Mesh(new T3.PlaneGeometry(.012, 1.9), SEAM.material); SEAMV.position.set(0, 1.0, RD + .06); ROOM.add(SEAMV);
// window on the right wall: bars + a moonbeam spot
box(.1, .08, .96, MAT.woodDark, 2.97, 1.14, -.6, ROOM, { ol: .012 }); box(.1, .08, .96, MAT.woodDark, 2.97, 1.98, -.6, ROOM, { ol: .012 });
box(.1, .9, .08, MAT.woodDark, 2.97, 1.14, -1.04, ROOM, { ol: .012 }); box(.1, .9, .08, MAT.woodDark, 2.97, 1.14, -.16, ROOM, { ol: .012 });
const RWIN = new T3.Mesh(new T3.PlaneGeometry(3, 3), new T3.MeshBasicMaterial({ color: 0x1c2846, fog: false })); RWIN.rotation.y = -Math.PI / 2; RWIN.position.set(5.5, 1.6, -.6); ROOM.add(RWIN);
for (let i = 0; i < 5; i++) cyl(.015, .015, .8, MAT.iron, 2.97, 1.2, -.93 + i * .165, ROOM, { ol: false, seg: 5 });
const BEAM = new T3.SpotLight(0x8fb0ff, 30, 12, .38, .5, 1.2); BEAM.position.set(4.6, 2.6, -.6); BEAM.target.position.set(-.4, 0, .3); BEAM.castShadow = true; BEAM.shadow.mapSize.set(1024, 1024); BEAM.shadow.bias = -.001;
ROOM.add(BEAM); ROOM.add(BEAM.target);
// a niche with the oil lantern on the left wall
box(.3, .5, .6, MAT.black, -2.98, 1.3, -1.4, ROOM, { ol: false });
const RLANT = new T3.Group(); RLANT.position.set(-2.85, 1.3, -1.4); ROOM.add(RLANT);
cyl(.08, .08, .04, MAT.iron, 0, 0, 0, RLANT, { ol: .01 });
const RGLASS = cyl(.06, .06, .18, new T3.MeshBasicMaterial({ color: 0xffb860, toneMapped: false }), 0, .04, 0, RLANT, { ol: .01, cast: false });
cyl(.04, .09, .06, MAT.iron, 0, .22, 0, RLANT, { ol: .01 });
const RLAMP = new T3.PointLight(0xff9a40, 5, 9, 1.5); RLAMP.position.set(.35, .15, 0); RLANT.add(RLAMP);
const RLGLOW = new T3.Sprite(new T3.SpriteMaterial({ map: TX.glow, color: 0xffa050, transparent: true, opacity: .55, depthWrite: false, blending: T3.AdditiveBlending })); RLGLOW.scale.set(.9, .9, 1); RLGLOW.position.set(0, .1, 0); RLANT.add(RLGLOW);
// furniture: a charpai along the left wall, pots, a tin trunk, a garlanded photo, the pendulum clock
charpai(-2.2, .9, Math.PI / 2, ROOM);
matka(-2.6, 0, -2.4, 1.1, ROOM); matka(-2.15, 0, -2.6, .85, ROOM); matka(-2.62, .6, -2.4, .7, ROOM);
box(1.1, .55, .6, MAT.tin, 2.2, 0, -2.4, ROOM, { ol: .015 }); box(1.12, .05, .62, MAT.iron, 2.2, .55, -2.4, ROOM, { ol: false });
{
  const ph = canTex(128, 160, (g, w, h) => { g.fillStyle = '#d8cfbd'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3a3a'; g.beginPath(); g.arc(64, 62, 26, 0, TAU); g.fill(); g.fillRect(30, 92, 68, 70); grainy(g, w, h, 30, 3); });
  box(.42, .52, .04, MAT.woodDark, 1.5, 1.75, RD + .02, ROOM, { ol: .012 });
  const pic = new T3.Mesh(new T3.PlaneGeometry(.34, .44), new T3.MeshStandardMaterial({ map: ph, roughness: .9 })); pic.position.set(1.5, 2.01, RD + .065); ROOM.add(pic);
  for (let i = 0; i < 14; i++) { const a = Math.PI * (i / 13); put(new T3.SphereGeometry(.035, 6, 4), M({ color: 0xe8901a }), 1.5 + Math.cos(a) * .24, 2.0 - Math.sin(a) * .3, RD + .1, ROOM, { ol: false }); }
}
const CLOCK = new T3.Group(); CLOCK.position.set(-1.15, 1.6, RD + .05); ROOM.add(CLOCK);
box(.5, .95, .12, MAT.woodDark, 0, -.75, 0, CLOCK, { ol: .015 });
const CLOCKFACE = canTex(256, 256, (g) => {
  g.fillStyle = '#efe6cf'; g.beginPath(); g.arc(128, 128, 124, 0, TAU); g.fill(); g.strokeStyle = '#2a2020'; g.lineWidth = 6; g.stroke();
  g.fillStyle = '#2a2020'; g.font = '700 30px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) { const a = i / 12 * TAU - Math.PI / 2; g.fillText(String(i), 128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96); }
});
const face = new T3.Mesh(new T3.CircleGeometry(.19, 32), new T3.MeshStandardMaterial({ map: CLOCKFACE, roughness: .7 })); face.position.set(0, 0, .065); CLOCK.add(face);
const HAND_H = put(new T3.BoxGeometry(.018, .1, .006).translate(0, .05, 0), MAT.iron, 0, 0, .072, CLOCK, { ol: false, cast: false });
const HAND_M = put(new T3.BoxGeometry(.012, .15, .006).translate(0, .075, 0), MAT.iron, 0, 0, .075, CLOCK, { ol: false, cast: false });
const PEND = new T3.Group(); PEND.position.set(0, -.22, .07); CLOCK.add(PEND);
put(new T3.BoxGeometry(.012, .3, .005).translate(0, -.15, 0), M({ color: 0xb08a3a, metalness: .7, roughness: .4 }), 0, 0, 0, PEND, { ol: false });
put(new T3.CylinderGeometry(.06, .06, .01, 18).rotateX(Math.PI / 2), M({ color: 0xc89a3a, metalness: .8, roughness: .3 }), 0, -.3, 0, PEND, { ol: false });

// ---- moods ----
const MOODS = {
  night: { top: 0x070c1c, mid: 0x15213a, low: 0x26324a, fog: 0x1a2438, dens: .045, hemi: [0x5a6aa0, 0x1a1612, .5], key: [0x9db4ff, 1.1], dir: MOON_DIR, exp: 1.05, moon: 1, stars: 1, mist: .35, mistCol: 0x56658a, lamp: 1, morning: 0 },
  day:   { top: 0x4f8fd0, mid: 0x9cc4e4, low: 0xe8d8b8, fog: 0xd8cdb4, dens: .012, hemi: [0xbcd4f0, 0x6a5038, 1.1], key: [0xfff0d8, 3.2], dir: V3(.55, .7, .45).normalize(), exp: 1.0, moon: 0, stars: 0, mist: 0, mistCol: 0xffffff, lamp: 0, morning: 0 },
  morn:  { top: 0x8a9cb0, mid: 0xbcc6cc, low: 0xd6d4cc, fog: 0xc4c8c8, dens: .055, hemi: [0xc0c8d4, 0x5a5048, 1.4], key: [0xffe2c0, 2.0], dir: V3(-.7, .3, .4).normalize(), exp: 1.15, moon: 0, stars: 0, mist: .8, mistCol: 0xf2f2ee, lamp: 0, morning: 1 },
  room:  { top: 0x000000, mid: 0x000000, low: 0x000000, fog: 0x0a0c14, dens: .02, hemi: [0x3a4870, 0x1a1410, .35], key: [0x9db4ff, 0], dir: MOON_DIR, exp: 1.1, moon: 0, stars: 0, mist: 0, mistCol: 0xffffff, lamp: 0, morning: 0 },
};
SC.fog = new T3.FogExp2(0x1a2438, .045);
let MOOD = null;
function setMood(name, t, o = {}) {
  const m = MOODS[name];
  if (MOOD !== name) {
    MOOD = name;
    SKY.material.uniforms.top.value.set(m.top); SKY.material.uniforms.mid.value.set(m.mid); SKY.material.uniforms.low.value.set(m.low);
    SC.fog.color.set(m.fog); HEMI.color.set(m.hemi[0]); HEMI.groundColor.set(m.hemi[1]); KEY.color.set(m.key[0]);
    MOON.visible = MOONGLOW.visible = !!m.moon; STARS.visible = !!m.stars; CLOUDS.forEach(c => c.visible = !!m.moon);
    MIST.forEach(p => { p.visible = m.mist > 0; p.material.color.set(m.mistCol); });
    MORNING.visible = !!m.morning; LANTERN.visible = !!m.lamp; R3.toneMappingExposure = m.exp;
  }
  SC.fog.density = o.fog ?? m.dens; HEMI.intensity = o.hemi ?? m.hemi[2]; KEY.intensity = o.key ?? m.key[1];
  const flick = 1 + .07 * Math.sin(t * 13.3) + .05 * Math.sin(t * 31.7) + .04 * Math.sin(t * 5.1);
  LAMP.intensity = (o.lamp ?? m.lamp) * 6 * flick; LAMPGLOW.material.opacity = .6 * (o.lamp ?? m.lamp) * flick; LGLASS.visible = (o.lamp ?? m.lamp) > .05;
  RLAMP.intensity = (o.rlamp ?? 0) * 5 * flick; RLGLOW.material.opacity = .55 * Math.min(1, o.rlamp ?? 0) * flick; RGLASS.visible = (o.rlamp ?? 0) > .05;
  BEAM.intensity = o.beam ?? 0; SEAM.material.opacity = o.seam ?? 0; SEAM.visible = SEAMV.visible = (o.seam ?? 0) > 0;
  WELLGLOW.intensity = o.wellGlow ?? 0;
  MIST.forEach(p => p.userData.op = (o.mist ?? m.mist));
  BUCKET.rotation.z = (o.swing ?? .05) * Math.sin(t * 1.9) ; BUCKET.rotation.x = (o.swing ?? .05) * .4 * Math.sin(t * 1.3 + 1);
  PEND.rotation.z = .22 * Math.sin(t * Math.PI);
  const clk = o.clock ?? [11, 58];
  HAND_H.rotation.z = -((clk[0] % 12) + clk[1] / 60) / 12 * TAU; HAND_M.rotation.z = -clk[1] / 60 * TAU;
  KCHAIN.rotation.z = o.chain ?? Math.sin(t * 2) * .05;
  LEAF_L.rotation.y = o.doorL ?? 0; LEAF_R.rotation.y = o.doorR ?? 0;
  RLEAF_L.position.z = .02 + (o.rattle ?? 0) * Math.sin(t * 70) * .012; RLEAF_R.position.z = .02 + (o.rattle ?? 0) * Math.sin(t * 70 + 1) * .012;
  KEY.castShadow = KEY.intensity > 0; BEAM.castShadow = BEAM.intensity > 0;
  const md = o.moon ? V3(...o.moon).normalize() : MOON_DIR; MOON.position.copy(md).multiplyScalar(400); MOON.lookAt(0, 0, 0); MOONGLOW.position.copy(MOON.position);
  KEY.position.copy(m.dir).multiplyScalar(60).add(V3(2, 0, 0)); KEY.target.position.set(2, 0, 0);
  CLOUDS.forEach((c, i) => { const a = -.5 + i * .17 + t * .004, y = .3 + (i % 3) * .07; c.position.set(Math.sin(a) * 400 * .9, y * 400, -Math.cos(a) * 400 * .9); c.material.opacity = .85; });
}
// ---- camera, render, projection ----
function cam3(pos, look, fov = 38, roll = 0) {
  CAM3.position.set(pos[0], pos[1], pos[2]); CAM3.up.set(0, 1, 0); CAM3.lookAt(look[0], look[1], look[2]);
  if (roll) CAM3.rotateZ(roll);
  CAM3.fov = fov; CAM3.updateProjectionMatrix(); CAM3.updateMatrixWorld();
  SKY.position.copy(CAM3.position); SKYG.position.copy(CAM3.position);
  MIST.forEach(p => { p.rotation.set(0, Math.atan2(CAM3.position.x - p.position.x, CAM3.position.z - p.position.z), 0);
    const d = Math.hypot(CAM3.position.x - p.position.x, CAM3.position.z - p.position.z); p.material.opacity = (p.userData.op ?? .5) * clamp((d - 3) / 6); });
}
function mistDrift(t) { MIST.forEach(p => { const u = p.userData; p.position.x = u.x + Math.sin(t * u.sp + u.ph) * 1.2 + t * .08; }); }
function draw3D(ctx, o = {}) {
  CAM3.layers.set(0); R3.setClearColor(0x000000, 1); R3.render(SC, CAM3);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (o.blur) ctx.filter = `blur(${o.blur}px)`; ctx.drawImage(R3.domElement, 0, 0, W, H); ctx.restore();
}
function drawFG3D(ctx, o = {}) {
  CAM3.layers.set(FG); R3.setClearColor(0x000000, 0); const bgVis = SKY.visible; SKY.visible = false;
  R3.render(SC, CAM3); SKY.visible = bgVis; CAM3.layers.set(0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (o.blur) ctx.filter = `blur(${o.blur}px)`; ctx.drawImage(R3.domElement, 0, 0, W, H); ctx.restore();
}
const _v = new T3.Vector3();
function scr(p) { _v.set(p[0], p[1], p[2]).project(CAM3); return [(_v.x + 1) / 2 * W, (1 - _v.y) / 2 * H, _v.z]; }
// a stick person standing at world point p (feet), hM metres tall; lit = a colour wash for the scene's light
const PB = document.createElement('canvas'); PB.width = W; PB.height = H; const pbx = PB.getContext('2d');
function stick3D(ctx, preset, p, hM, o = {}, lit = null) {
  const f = scr(p), h = scr([p[0], p[1] + hM, p[2]]), s = (f[1] - h[1]) / .96;
  const opts = C2(preset, Object.assign({}, o, { x: f[0], y: f[1], s }));
  if (o.ik) { for (const k of ['L', 'R']) if (o.ik[k]) { const q = scr(o.ik[k].p), fl = opts.flip || 1; opts.arms = Object.assign({}, opts.arms || { L: [.35, -.15], R: [.35, -.15] }); opts.arms[k] = { ik: [(q[0] - f[0]) / s * fl, (q[1] - f[1]) / s], bend: o.ik[k].bend ?? -1 }; } }
  stickLit(ctx, opts, lit); return opts;
}
function stickLit(ctx, opts, lit) {
  if (!lit) { drawStick(ctx, opts); return; }
  pbx.setTransform(1, 0, 0, 1, 0, 0); pbx.globalCompositeOperation = 'source-over'; pbx.clearRect(0, 0, W, H); drawStick(pbx, opts);
  pbx.globalCompositeOperation = 'source-atop'; pbx.fillStyle = lit.wash; pbx.fillRect(0, 0, W, H);
  if (lit.warm) { const q = scr(lit.warm), gr = pbx.createRadialGradient(q[0], q[1], 0, q[0], q[1], lit.warmR || 900); gr.addColorStop(0, lit.warmCol || 'rgba(255,160,70,.32)'); gr.addColorStop(1, 'rgba(255,160,70,0)'); pbx.fillStyle = gr; pbx.fillRect(0, 0, W, H); }
  if (lit.cold) { const q = scr(lit.cold), gr = pbx.createRadialGradient(q[0], q[1], 0, q[0], q[1], lit.coldR || 900); gr.addColorStop(0, 'rgba(140,190,230,.35)'); gr.addColorStop(1, 'rgba(140,190,230,0)'); pbx.fillStyle = gr; pbx.fillRect(0, 0, W, H); }
  pbx.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(PB, 0, 0); ctx.restore();
}
const NIGHT_LIT = { wash: 'rgba(14,22,58,.42)' };
const ROOM_LIT = (warmP) => ({ wash: 'rgba(16,18,46,.4)', warm: warmP, warmR: 1100, warmCol: 'rgba(255,150,60,.28)' });
const MORN_LIT = { wash: 'rgba(150,160,175,.18)' };
const DAY_LIT = { wash: 'rgba(255,220,170,.06)' };
// helpers for a world point inside the room
const RP = (x, y, z) => [200 + x, y, z];

// ---- 2D overlays for this story ----
const DADI = { cols: ['#e9e4d6', '#e9e4d6'], hat: 'none', belt: false, hair: hairCap('#d8d6d2'),
  behindHead: (ctx, hx, hy, hr, lw) => { circle(ctx, hx + hr * .6, hy - hr * .55, hr * .36); fillStroke(ctx, '#d8d6d2', lw); },
  headExtra: (ctx, hx, hy, hr) => { circle(ctx, hx, hy - hr * .5, .014); ctx.fillStyle = '#b02020'; ctx.fill(); },
  outfit: makeSaree('#e9e4d6', '#7a5a9a', '#d6d0c0', '#c8c2b2') };
const AARAV = { cols: ['#2f6fb5', '#2f6fb5'], hat: 'none', belt: false, hair: hairCap('#1d1a1f', true) };
function paleHand(ctx, x, y, s, a = 1, curl = 1) {   // grey fingers hooking over the rim
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s);
  for (let i = 0; i < 4; i++) {
    const fx = -.36 + i * .24, len = [.42, .52, .5, .4][i] * curl;
    ctx.beginPath(); ctx.moveTo(fx, .55); ctx.lineTo(fx + .02, .05); ctx.quadraticCurveTo(fx + .05, -len * .55, fx + .02, -len * .35 + .1);
    ctx.lineWidth = .16; ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = .11; ctx.strokeStyle = '#c9d0cf'; ctx.stroke();
  }
  ctx.restore();
}
function oldPhone(ctx, x, y, s, lines, a = 1) {   // a keypad phone showing the call log
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s);
  rrect(ctx, -.5, -1, 1, 2, .14); fillStroke(ctx, '#2a2e36', .04);
  rrect(ctx, -.4, -.88, .8, .7, .04); ctx.fillStyle = '#b8e0c8'; ctx.fill();
  ctx.save(); ctx.translate(0, -.53); lines.forEach((ln, i) => text(ctx, ln, 0, -.18 + i * .2, .13, '#16302a', INK, 0, 'Poppins', 700)); ctx.restore();
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { rrect(ctx, -.36 + c * .26, .02 + r * .22, .2, .14, .05); ctx.fillStyle = '#505662'; ctx.fill(); }
  ctx.restore();
}
function mapCard(ctx, lt, a = 1) {   // village ... 300 km ... city
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a;
  const y = 780; rrect(ctx, 120, y - 150, 840, 330, 30); ctx.fillStyle = 'rgba(244,238,224,.94)'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  const p = clamp((lt - .5) / 1.4), x0 = 250, x1 = 830;
  ctx.setLineDash([22, 18]); line(ctx, x0, y, lerp(x0, x1, easeOut(p)), y, 8, '#8a3a2a'); ctx.setLineDash([]);
  const pin = (x, lab, k) => { ctx.save(); ctx.globalAlpha = a * k; ctx.beginPath(); ctx.arc(x, y - 44, 26, Math.PI, 0); ctx.lineTo(x, y); ctx.closePath(); fillStroke(ctx, '#c0392b', 5); circle(ctx, x, y - 46, 9); ctx.fillStyle = '#fff'; ctx.fill(); text(ctx, lab, x, y + 70, 46, '#24283a', INK, 0, 'Poppins', 700); ctx.restore(); };
  pin(x0, 'गाँव', 1); pin(x1, 'शहर', clamp((p - .85) * 7));
  const k = clamp((lt - 1.6) / .3); if (k > 0) { ctx.save(); ctx.translate(540, y - 90); ctx.scale(.7 + .3 * backOut(k), .7 + .3 * backOut(k)); ctx.globalAlpha = a * k; text(ctx, '300 km', 0, 0, 64, '#8a3a2a', INK, 0, 'Poppins', 700); ctx.restore(); }
  ctx.restore();
}
function endCardDark(ctx, t, lt, title) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0c0d12'; ctx.fillRect(0, 0, W, H);
  const a1 = clamp(lt * 1.6), a2 = clamp(lt * 1.6 - .7);
  ctx.save(); ctx.globalAlpha = a1; ctx.translate(0, 16 * (1 - easeOut(a1))); wrapText(ctx, title, 540, 900, 860, 62, '#e9e4d6', 'Lora', 700); ctx.restore();
  ctx.save(); ctx.globalAlpha = a2; ctx.fillStyle = '#8a2a22'; ctx.fillRect(480, 1030, 120 * a2, 5); ctx.restore();
}
