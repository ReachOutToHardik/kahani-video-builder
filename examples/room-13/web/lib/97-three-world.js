// ---------- 3D world (three.js) for "रूम नंबर 13": a hostel corridor at night, room 12, the old room 13, the warden's office ----------
const T3 = window.THREE;
const R3 = new T3.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
R3.setPixelRatio(1); R3.setSize(W, H, false);
R3.shadowMap.enabled = true; R3.shadowMap.type = T3.PCFSoftShadowMap;
R3.toneMapping = T3.ACESFilmicToneMapping; R3.outputColorSpace = T3.SRGBColorSpace;
const SC = new T3.Scene();
const CAM3 = new T3.PerspectiveCamera(40, W / H, .05, 900);
const FG = 1;
const V3 = (x, y, z) => new T3.Vector3(x, y, z);

// ---------------- the cast ----------------
const ROHAN = { cols: ['#d89a2a', '#d89a2a'], hat: 'none', belt: false, hair: hairCap('#1d1a1f'), sleeve: .5, legCol: '#2a3550' };
const VIKAS = { cols: ['#5a4aa8', '#5a4aa8'], hat: 'none', belt: false, hair: hairCap('#2a1e1a', true), sleeve: .5, legCol: '#3a3a3a' };
const WARDEN = {
  cols: ['#8a7a62', '#8a7a62'], hat: 'none', belt: false, sleeve: 1, legCol: '#4a4440',
  hair: (ctx, hx, hy, hr, lw) => {   // bald crown, grey sides
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx + s * hr * .92, hy - hr * .2, hr * .18, hr * .34, s * .25, 0, TAU); fillStroke(ctx, '#b8b4ae', lw * .8); }
    ellipse(ctx, hx - hr * .3, hy - hr * .72, hr * .2, hr * .08, -.4); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fill();
  },
  headExtra: (ctx, hx, hy) => {      // square specs, a grey moustache
    for (const s of [-1, 1]) { rrect(ctx, hx + s * .072 - .05, hy - .04, .1, .07, .012); ctx.lineWidth = .011; ctx.strokeStyle = INK; ctx.stroke(); }
    line(ctx, hx - .02, hy - .01, hx + .02, hy - .01, .01);
    ctx.beginPath(); ctx.moveTo(hx - .07, hy + .07); ctx.quadraticCurveTo(hx, hy + .02, hx + .07, hy + .07); ctx.quadraticCurveTo(hx, hy + .055, hx - .07, hy + .07); fillStroke(ctx, '#8a8680', .01);
  },
};

// ---------------- canvas textures ----------------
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
function plaster(base, stains, seed, rep = [1, 1], dado = null, dadoH = .4) {
  return canTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    blotches(g, w, h, 70, stains, 30, 120, .3, seed);
    const R = rng(seed + 1); g.strokeStyle = 'rgba(60,50,40,.14)'; g.lineWidth = 2;
    for (let i = 0; i < 30; i++) { const x = R() * w; g.beginPath(); g.moveTo(x, h * .02); g.lineTo(x + (R() - .5) * 8, h * (.15 + R() * .3)); g.stroke(); }
    if (dado) { g.fillStyle = dado; g.fillRect(0, h * (1 - dadoH), w, h * dadoH); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h * (1 - dadoH) - 3, w, 6);
      blotches(g, w, h, 18, ['rgba(30,40,30,A)', 'rgba(200,210,190,A)'], 10, 40, .25, seed + 5); }
    grainy(g, w, h, 16, seed + 2);
  }, rep);
}
const TX = {};
TX.wallC = plaster('#e6dfc8', ['rgba(170,150,110,A)', 'rgba(110,100,85,A)', 'rgba(250,245,225,A)'], 3, [12, 1], '#3f6e5a', .38);
TX.wallC2 = plaster('#d8d0b8', ['rgba(150,140,120,A)', 'rgba(100,95,85,A)'], 7, [6, 1]);
TX.room12 = plaster('#b8cfe0', ['rgba(140,160,180,A)', 'rgba(220,235,245,A)', 'rgba(120,130,140,A)'], 9, [2, 1], '#7a94aa', .3);
TX.room13 = plaster('#9cb39a', ['rgba(80,100,80,A)', 'rgba(60,70,55,A)', 'rgba(200,210,190,A)', 'rgba(110,90,60,A)'], 13, [2, 1], '#5e7258', .3);
TX.office = plaster('#efe2c2', ['rgba(200,170,120,A)', 'rgba(255,245,215,A)'], 17, [2, 1], '#a0784a', .3);
TX.floorC = canTex(256, 256, (g, w, h) => {   // red-oxide and grey checker, worn
  const R = rng(31);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const red = (r + c) % 2 === 0, v = 150 + R() * 20; g.fillStyle = red ? `rgb(${v * .62},${v * .38},${v * .34})` : `rgb(${v * .82},${v * .8},${v * .74})`; g.fillRect(c * 64, r * 64, 64, 64); }
  g.strokeStyle = 'rgba(40,30,25,.4)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
  blotches(g, w, h, 25, ['rgba(60,50,40,A)', 'rgba(230,225,210,A)'], 10, 50, .3, 32); grainy(g, w, h, 18, 33);
}, [24, 2]);
TX.floorR = canTex(256, 256, (g, w, h) => {   // grey mosaic floor inside the rooms
  g.fillStyle = '#9a968c'; g.fillRect(0, 0, w, h); const R = rng(35);
  for (let i = 0; i < 900; i++) { const v = 110 + R() * 90; g.fillStyle = `rgb(${v},${v * .97},${v * .9})`; g.fillRect(R() * w, R() * h, 3 + R() * 5, 3 + R() * 4); }
  blotches(g, w, h, 16, ['rgba(60,55,45,A)'], 15, 50, .25, 36); grainy(g, w, h, 14, 37);
}, [4, 4]);
TX.doorG = canTex(256, 512, (g, w, h) => { g.fillStyle = '#35604e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#22443a'; g.lineWidth = 10; g.strokeRect(28, 28, w - 56, h * .42); g.strokeRect(28, h * .52, w - 56, h * .42);
  blotches(g, w, h, 24, ['rgba(220,230,220,A)', 'rgba(20,30,25,A)'], 8, 26, .22, 53); grainy(g, w, h, 16, 54); });
TX.doorOld = canTex(256, 512, (g, w, h) => {   // room 13: a darker, older door, paint peeling to bare wood
  g.fillStyle = '#4a2e22'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2c1a12'; g.lineWidth = 10; g.strokeRect(28, 28, w - 56, h * .42); g.strokeRect(28, h * .52, w - 56, h * .42);
  const R = rng(57); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${150 + R() * 40},${110 + R() * 30},${70 + R() * 20},.55)`; g.beginPath(); const x = R() * w, y = R() * h; g.ellipse(x, y, 4 + R() * 16, 2 + R() * 7, R() * 3, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(20,10,5,.45)'; g.lineWidth = 2; for (let i = 0; i < 14; i++) { const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 40, y + R() * 50); g.stroke(); }
  grainy(g, w, h, 24, 58); });
const numPlate = (n, old) => canTex(160, 110, (g, w, h) => {
  g.fillStyle = old ? '#8a6a2a' : '#f2efe6'; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 4, h / 2 - 4, 0, 0, TAU); g.fill();
  g.lineWidth = 6; g.strokeStyle = old ? '#4a3510' : '#1e2a3a'; g.stroke();
  if (old) blotches(g, w, h, 10, ['rgba(40,60,40,A)', 'rgba(220,190,110,A)'], 6, 20, .4, 59);
  g.fillStyle = old ? '#2a1a08' : '#1e2a3a'; g.font = '700 64px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), w / 2, h / 2 + 4);
});
TX.num = {}; for (const n of [9, 10, 11, 12, 14, 15, 16]) TX.num[n] = numPlate(n, false); TX.num[13] = numPlate(13, true);
TX.slip12 = canTex(220, 90, (g, w, h) => {   // the name slip on door 12: only Vikas's name
  g.fillStyle = '#fbf6e6'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,150,200,.4)'; g.lineWidth = 2; for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(0, i * 30); g.lineTo(w, i * 30); g.stroke(); }
  g.fillStyle = '#1a2a7a'; g.font = '700 34px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('विकास शर्मा', w / 2, h / 2 + 2);
  g.fillStyle = 'rgba(200,180,120,.6)'; g.fillRect(w / 2 - 20, 0, 40, 10);
});
TX.notice = canTex(256, 320, (g, w, h) => {
  g.fillStyle = '#9a6a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8a070'; g.fillRect(12, 12, w - 24, h - 24);
  const papers = [[30, 30, 110, 130, '#fbf6e6', -0.05], [140, 40, 90, 110, '#f2e6a0', .06], [40, 170, 170, 120, '#ffffff', .02]];
  papers.forEach(([x, y, pw, ph, c, r]) => { g.save(); g.translate(x + pw / 2, y + ph / 2); g.rotate(r); g.fillStyle = c; g.fillRect(-pw / 2, -ph / 2, pw, ph); g.fillStyle = 'rgba(40,40,60,.55)'; for (let i = 0; i < 6; i++) g.fillRect(-pw / 2 + 10, -ph / 2 + 16 + i * 16, pw - 20 - (i % 3) * 14, 5); g.fillStyle = '#c8303a'; g.beginPath(); g.arc(0, -ph / 2 + 6, 5, 0, TAU); g.fill(); g.restore(); });
  g.fillStyle = '#7a1a1a'; g.font = '700 26px Poppins'; g.textAlign = 'center'; g.fillText('सूचना', 125, 200);
});
TX.blockN = canTex(1024, 512, (g, w, h) => {   // the opposite hostel block at night, a few lit windows
  g.fillStyle = '#22283a'; g.fillRect(0, 0, w, h); const R = rng(71);
  for (let f = 0; f < 4; f++) { g.fillStyle = '#2e3448'; g.fillRect(0, f * 128 + 110, w, 14);
    for (let x = 20; x < w; x += 64) { const lit = R() < .22; g.fillStyle = lit ? (R() < .7 ? '#ffd890' : '#cfe4ff') : '#141826'; g.fillRect(x, f * 128 + 30, 34, 56); g.fillStyle = 'rgba(0,0,0,.5)'; for (let b = 1; b < 4; b++) g.fillRect(x + b * 8.5, f * 128 + 30, 2, 56); } }
  grainy(g, w, h, 14, 72);
}, [1, 1]);
TX.glow = canTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }, [1, 1], false);
TX.moon = canTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(250,250,240,1)'); gr.addColorStop(.28, 'rgba(240,240,230,1)'); gr.addColorStop(.32, 'rgba(180,200,255,.35)'); gr.addColorStop(1, 'rgba(120,150,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(180,180,170,.5)'; for (const [x, y, r] of [[110, 115, 12], [140, 140, 9], [120, 150, 6]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }, [1, 1], false);
TX.poster1 = canTex(200, 280, (g, w, h) => {   // a cricket poster
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a4aa0'); gr.addColorStop(1, '#3aa0e0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#f2f2f2'; g.beginPath(); g.arc(100, 90, 22, 0, TAU); g.fill(); g.fillRect(88, 110, 24, 70); g.save(); g.translate(112, 120); g.rotate(-.8); g.fillStyle = '#e8c890'; g.fillRect(0, -6, 90, 12); g.restore();
  g.fillStyle = '#f2c12e'; g.font = '700 40px Poppins'; g.textAlign = 'center'; g.fillText('INDIA', w / 2, 240);
});
TX.poster2 = canTex(200, 280, (g, w, h) => { g.fillStyle = '#1e1e24'; g.fillRect(0, 0, w, h); g.fillStyle = '#e84a3a'; g.beginPath(); g.arc(100, 110, 60, 0, TAU); g.fill(); g.fillStyle = '#f2f2f2'; g.font = '700 30px Poppins'; g.textAlign = 'center'; g.fillText('ROCK', w / 2, 220); g.fillText('ON!', w / 2, 255); });
TX.cal98 = canTex(200, 280, (g, w, h) => {   // a 1998 calendar, yellowed
  g.fillStyle = '#e8dcb8'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a2a20'; g.fillRect(0, 0, w, 70);
  g.fillStyle = '#f4ead0'; g.font = '700 46px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1998', w / 2, 38);
  g.fillStyle = '#3a2a20'; g.font = '700 22px Poppins'; g.fillText('जुलाई', w / 2, 92);
  g.font = '700 15px Poppins'; for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const d = r * 7 + c - 2; if (d > 0 && d <= 31) { g.fillStyle = d === 14 ? '#c8303a' : '#3a2a20'; g.fillText(String(d), 20 + c * 27, 125 + r * 30); } }
  g.strokeStyle = '#c8303a'; g.lineWidth = 3; g.beginPath(); g.arc(20 + 5 * 27, 125 + 2 * 30, 13, 0, TAU); g.stroke();
  blotches(g, w, h, 12, ['rgba(140,110,60,A)'], 10, 40, .35, 81); grainy(g, w, h, 20, 82);
});
TX.cobweb = canTex(256, 256, (g, w, h) => {
  g.strokeStyle = 'rgba(235,235,235,.55)'; g.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI / 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 250, Math.sin(a) * 250); g.stroke(); }
  for (let r = 30; r < 250; r += 30) { g.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2, rr = r + Math.sin(i * 2.3 + r) * 6; i ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.stroke(); }
}, [1, 1]);
// the register on room 13's side table (rows: room, name, date) — the last entry is Rohan's
const REG_ROWS = [['09', 'सुरेश पाल', '12/07/98'], ['10', 'अजय मिश्रा', '12/07/98'], ['11', 'दीपक राणा', '13/07/98'], ['12', 'मनोज कुमार', '13/07/98'], ['13', 'रोहन वर्मा', '14/07/98']];
const REG_W = 1024, REG_H = 720;
const regRowY = i => 250 + i * 86;   // texture y of row i
TX.register = canTex(REG_W, REG_H, (g, w, h) => {
  g.fillStyle = '#e4d4a8'; g.fillRect(0, 0, w, h); blotches(g, w, h, 30, ['rgba(150,110,50,A)', 'rgba(250,240,210,A)'], 30, 140, .35, 91);
  g.fillStyle = 'rgba(80,50,20,.35)'; g.fillRect(w / 2 - 6, 0, 12, h);   // the spine fold
  g.strokeStyle = 'rgba(80,110,170,.45)'; g.lineWidth = 2; for (let y = 160; y < h - 20; y += 43) { g.beginPath(); g.moveTo(30, y); g.lineTo(w - 30, y); g.stroke(); }
  g.strokeStyle = 'rgba(190,60,60,.5)'; for (const x of [140, 560, 800]) { g.beginPath(); g.moveTo(x, 110); g.lineTo(x, h - 20); g.stroke(); }
  g.fillStyle = '#3a2410'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.font = '700 40px Poppins'; g.fillText('कमरा आवंटन रजिस्टर  —  सत्र 1998', 60, 70);
  g.font = '700 28px Poppins'; g.fillStyle = '#6a2a1a'; g.fillText('कमरा', 52, 140); g.fillText('नाम', 170, 140); g.fillText('दिनांक', 590, 140); g.fillText('हस्ताक्षर', 820, 140);
  REG_ROWS.forEach(([rm, nm, dt], i) => {
    const y = regRowY(i), last = i === REG_ROWS.length - 1; g.fillStyle = last ? '#1a1030' : '#2a2a5a';
    g.font = `700 ${last ? 44 : 38}px Poppins`; g.fillText(rm, 62, y); g.fillText(nm, 170, y); g.fillText(dt, 580, y);
    g.save(); g.translate(830, y); g.strokeStyle = g.fillStyle; g.lineWidth = 3; g.beginPath(); const R = rng(100 + i); g.moveTo(0, 0); for (let k = 0; k < 8; k++) g.quadraticCurveTo(k * 14 + 7, (R() - .5) * 40, k * 14 + 14, (R() - .5) * 10); g.stroke(); g.restore();
  });
  const gr = g.createRadialGradient(700, 640, 0, 700, 640, 120); gr.addColorStop(0, 'rgba(110,60,30,.45)'); gr.addColorStop(1, 'rgba(110,60,30,0)'); g.fillStyle = gr; g.fillRect(560, 500, 280, 220);   // an old tea stain
  grainy(g, w, h, 22, 92);
}, [1, 1]);
// the memorial photo in the warden's office: Rohan, black and white, with a garland
TX.memorial = canTex(300, 380, (g, w, h) => {
  g.fillStyle = '#f2ece0'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#9a968e'; g.fillRect(28, 28, w - 56, h - 120);
  g.save(); g.beginPath(); g.rect(28, 28, w - 56, h - 120); g.clip(); g.filter = 'grayscale(1) contrast(1.1) sepia(.25)';
  g.translate(w / 2, 600); g.scale(600, 600); drawStick(g, C2(ROHAN, { x: 0, y: 0, s: 1, shadow: false, face: { eyes: 'normal', mouth: 'soft', look: [0, 0] } })); g.restore();
  g.fillStyle = '#2a2420'; g.font = '700 30px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('स्व. रोहन वर्मा', w / 2, h - 68); g.font = '700 22px Poppins'; g.fillText('1980 – 1998', w / 2, h - 32);
  grainy(g, w, h, 16, 95);
});
TX.groupPhoto = canTex(320, 200, (g, w, h) => {   // an old hostel group photo
  g.fillStyle = '#d8cfbc'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a8478'; g.fillRect(14, 14, w - 28, h - 50);
  const R = rng(97); for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) { const x = 34 + i * 31 + row * 6, y = 50 + row * 32; g.fillStyle = '#3a3630'; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill(); g.fillRect(x - 8, y + 8, 16, 20); }
  g.fillStyle = '#2a2420'; g.font = '700 20px Poppins'; g.textAlign = 'center'; g.fillText('छात्रावास  1997–98', w / 2, h - 16); grainy(g, w, h, 20, 98);
});
TX.nameW = canTex(256, 70, (g, w, h) => { g.fillStyle = '#2a2a2e'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8d080'; g.font = "700 34px 'Nirmala UI', Poppins"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('वार्डन', w / 2, h / 2 + 2); });
TX.sheet = canTex(256, 256, (g, w, h) => { g.fillStyle = '#eceae4'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,120,130,.25)'; g.lineWidth = 3; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(0, i * 20); g.bezierCurveTo(80, i * 20 + 10, 170, i * 20 - 10, w, i * 20 + 4); g.stroke(); } grainy(g, w, h, 12, 99); }, [2, 2]);
TX.check = canTex(128, 128, (g, w, h) => { g.fillStyle = '#8a3040'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(240,220,160,.35)'; for (let i = 0; i < 4; i++) { g.fillRect(i * 32 + 12, 0, 8, h); g.fillRect(0, i * 32 + 12, w, 8); } }, [3, 3]);

// ---------------- materials & helpers ----------------
const M = (o) => new T3.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o));
const MAT = {
  wallC: M({ map: TX.wallC }), wallC2: M({ map: TX.wallC2 }), room12: M({ map: TX.room12 }), room13: M({ map: TX.room13 }), office: M({ map: TX.office }),
  floorC: M({ map: TX.floorC }), floorR: M({ map: TX.floorR }), slab: M({ color: 0xcfc6b2 }), ceil: M({ color: 0xd8d2c4 }),
  wood: M({ color: 0x7a5232 }), woodDark: M({ color: 0x4a2e1c }), doorG: M({ map: TX.doorG }), doorOld: M({ map: TX.doorOld }),
  iron: M({ color: 0x2a2e30, roughness: .5, metalness: .4 }), ironRust: M({ color: 0x5a3a2a, roughness: .8, metalness: .3 }),
  steel: M({ color: 0xcdd3d9, roughness: .28, metalness: .35, emissive: 0x22262b }), leaf: M({ color: 0x2f5a2c, flatShading: true }), leaf2: M({ color: 0x3f6a34, flatShading: true }), bark: M({ color: 0x3a2e24 }),
  white: M({ color: 0xf0ece2 }), sheet: M({ map: TX.sheet }), check: M({ map: TX.check }), blue: M({ color: 0x2a4a8a }), mattress: M({ color: 0x5a7a9a }),
  black: new T3.MeshBasicMaterial({ color: 0x0a0a0c }),
};
const OUT_MAT = new T3.MeshBasicMaterial({ color: 0x1a161c, side: T3.BackSide });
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
function rodBetween(a, b, r, mat, parent, o = {}) {
  const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const m = new T3.Mesh(new T3.CylinderGeometry(r, r, len, o.seg || 6), mat); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); m.castShadow = o.cast !== false; parent.add(m); return m;
}
function glowSprite(col, s, parent, x, y, z, op = .9) { const sp = new T3.Sprite(new T3.SpriteMaterial({ map: TX.glow, color: col, transparent: true, opacity: op, depthWrite: false, blending: T3.AdditiveBlending })); sp.scale.set(s, s, 1); sp.position.set(x, y, z); parent.add(sp); return sp; }

// ---------------- sky, lights, fog ----------------
const SKY = new T3.Mesh(new T3.SphereGeometry(600, 32, 16), new T3.ShaderMaterial({
  side: T3.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new T3.Color(0x0a1028) }, mid: { value: new T3.Color(0x1a2444) }, low: { value: new T3.Color(0x2a3050) } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > .1 ? mix(mid, top, smoothstep(.1, .7, h)) : mix(low, mid, smoothstep(-.05, .1, h)); gl_FragColor = vec4(c,1.); }',
})); SKY.renderOrder = -10; SC.add(SKY);
const HEMI = new T3.HemisphereLight(0x4a5a88, 0x201a18, .45); SC.add(HEMI);
const SUN = new T3.DirectionalLight(0x9ab0ff, .6); SUN.castShadow = true; SUN.shadow.mapSize.set(2048, 2048);
Object.assign(SUN.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 140 }); SUN.shadow.bias = -.0006; SUN.shadow.normalBias = .03;
SC.add(SUN); SC.add(SUN.target);
SC.fog = new T3.Fog(0x141a30, 14, 60);
const MOONSPR = new T3.Sprite(new T3.SpriteMaterial({ map: TX.moon, transparent: true, depthWrite: false, fog: false })); MOONSPR.scale.set(26, 26, 1); MOONSPR.position.set(-40, 70, 160); SC.add(MOONSPR);

function tree(x, y, z, s = 1, seed = 1, parent = SC) {
  const g = new T3.Group(); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = seed * 1.7; parent.add(g); const R = rng(seed + 100);
  cyl(.3, .2, 3.0, MAT.bark, 0, 0, 0, g, { seg: 9, ol: .025 });
  for (let b = 0; b < 3; b++) { const br = cyl(.12, .06, 2.0, MAT.bark, 0, 2.3 + b * .25, 0, g, { seg: 6, ol: .02 }); br.rotation.z = (b - 1) * .85; br.rotation.x = (R() - .5) * .6; }
  for (let i = 0; i < 12; i++) {
    const r = .8 + R() * .9, a = R() * TAU, d = R() * 1.8, geo = new T3.IcosahedronGeometry(r, 1), pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) pos.setXYZ(k, pos.getX(k) * (1 + (R() - .5) * .3), pos.getY(k) * (.7 + (R() - .5) * .2), pos.getZ(k) * (1 + (R() - .5) * .3));
    geo.computeVertexNormals(); put(geo, R() < .5 ? MAT.leaf : MAT.leaf2, Math.cos(a) * d, 3.4 + R() * 1.4, Math.sin(a) * d, g, { ol: .035 });
  }
  return g;
}

// ===================== THE CORRIDOR (first floor; the wall with the doors is z = 0, the corridor runs along x) =====================
const DX = n => (n - 13) * 3.2;               // door n's x (13 sits at x = 0)
const CW = 2.62;                               // corridor depth (wall z = 0 .. parapet z = CW)
const COR = new T3.Group(); SC.add(COR);
box(36, 3.0, .3, MAT.wallC, 0, 0, -.15, COR, { ol: false });
{ const f = plane(36, CW + .2, MAT.floorC, 0, 0, CW / 2, COR, { rx: -Math.PI / 2 }); f.receiveShadow = true; }
box(36, .22, CW + .5, MAT.ceil, 0, 3.0, CW / 2, COR, { ol: .02 });
box(36, .95, .16, MAT.wallC2, 0, 0, CW, COR, { ol: .02 }); box(36, .06, .28, MAT.slab, 0, .95, CW, COR, { ol: .015 });
for (let x = -16; x <= 16.1; x += 3.2) box(.3, 3.0, .3, MAT.wallC2, x, 0, CW, COR, { ol: .02 });
box(.3, 3.0, CW + .3, MAT.wallC, -17.9, 0, CW / 2, COR, { ol: false }); box(.3, 3.0, CW + .3, MAT.wallC, 14.2, 0, CW / 2, COR, { ol: false });
box(36, .15, CW + .4, MAT.slab, 0, -.15, CW / 2, COR, { ol: .02 });   // the slab edge seen from below
// doors
const DOORS = {};
function makeDoor(n) {
  const x = DX(n), old = n === 13, g = new T3.Group(); COR.add(g);
  const fr = box(1.2, 2.24, .12, MAT.woodDark, x, 0, .02, g, { ol: .015 });
  const hinge = new T3.Group(); hinge.position.set(x - .5, .02, .08); g.add(hinge);
  const leaf = box(1.0, 2.1, .06, old ? MAT.doorOld : MAT.doorG, .5, 0, 0, hinge, { ol: .012 });
  put(new T3.SphereGeometry(.03, 8, 6), MAT.steel, .88, 1.05, .05, hinge, { ol: false });
  box(.12, .05, .03, MAT.iron, .8, 1.15, .045, hinge, { ol: false });   // latch
  const np = plane(.26, .18, M({ map: TX.num[n], roughness: .4, metalness: old ? .4 : .1 }), .5, 1.72, .036, hinge);
  const dark = plane(.98, 2.08, new T3.MeshBasicMaterial({ color: old ? 0x050608 : 0x1a1612 }), x, 1.06, .085, g);   // beyond, when it opens
  DOORS[n] = { g, hinge, leaf, np, dark, x };
}
for (const n of [9, 10, 11, 12, 13, 14, 15, 16]) makeDoor(n);
plane(.24, .1, M({ map: TX.slip12 }), .5, 1.5, .037, DOORS[12].hinge);
// door 13 can fade in and out (the wall behind it is plain)
const D13_MATS = []; DOORS[13].g.traverse(c => { if (c.isMesh) { c.material = c.material.clone(); c.material.transparent = true; D13_MATS.push(c.material); } });
// notice board, fuse box, a dustbin, chappals outside 12, a bucket
plane(.7, .88, M({ map: TX.notice }), 1.75, 1.55, .02, COR);
box(.3, .4, .1, M({ color: 0x8a8a80 }), -1.6, 1.8, .05, COR, { ol: .01 });
cyl(.17, .2, .45, M({ color: 0x2a6a4a }), -5.0, 0, .3, COR, { ol: .012 });
for (const dx of [0, .12]) box(.1, .025, .26, M({ color: 0x2a2a6a }), DX(12) + .75 + dx, 0, .38, COR, { ol: .006 });
cyl(.16, .2, .32, M({ color: 0x3a6ac8 }), DX(10) + .8, 0, .3, COR, { ol: .012 });
// the water cooler at the end of the corridor
const COOLER = new T3.Group(); COOLER.position.set(12.9, 0, .45); COR.add(COOLER);
box(.7, 1.25, .55, MAT.steel, 0, 0, 0, COOLER, { ol: .015 }); box(.72, .06, .57, MAT.iron, 0, 1.25, 0, COOLER, { ol: .01 });
for (const dx of [-.15, .15]) { box(.05, .05, .08, MAT.iron, dx, .95, .3, COOLER, { ol: false }); }
box(.6, .04, .25, MAT.iron, 0, .55, .3, COOLER, { ol: .008 });
const COOLER_LED = glowSprite(0x40ff70, .12, COOLER, .25, 1.12, .29, .9);
// tube lights along the wall (a light every door; the ones near the gap flicker)
const TUBES = [];
for (const n of [9, 10, 11, 12, 13, 14, 15, 16]) {
  const x = DX(n) + (n === 13 ? 0 : 1.6);
  const m = box(1.0, .05, .05, new T3.MeshBasicMaterial({ color: 0xf4f8ff }), x, 2.62, .07, COR, { ol: .008, cast: false });
  const L = new T3.PointLight(0xcfe6d8, 0, 6.5, 1.7); L.position.set(x, 2.45, .6); COR.add(L);
  const gl = glowSprite(0xcfe0ff, 1.3, COR, x, 2.64, .14, .5);
  TUBES.push({ n, x, m, L, gl });
}
// outside: the courtyard below, a neem tree, the opposite block, a lamp post
{ const g = new T3.Mesh(new T3.PlaneGeometry(300, 300), M({ color: 0x2a2a26 })); g.rotation.x = -Math.PI / 2; g.position.set(0, -3.2, 40); g.receiveShadow = true; SC.add(g); }
box(36, 3.05, .3, MAT.wallC, 0, -3.2, -.15, COR, { ol: false });   // the ground floor below us
tree(4.5, -3.2, 8.5, 1.55, 3); tree(-9, -3.2, 11, 1.3, 7);
{ const b = new T3.Group(); SC.add(b);
  box(70, 13, 8, M({ color: 0x262c40 }), 0, -3.2, 28, b, { ol: .04 });
  plane(68, 12, new T3.MeshBasicMaterial({ map: TX.blockN, fog: false, color: 0x9098b0 }), 0, 3.0, 23.9, b, { ry: Math.PI }); }
cyl(.06, .05, 5.5, MAT.iron, -2, -3.2, 6.5, SC, { seg: 8, ol: .012 });
const POSTGLOW = glowSprite(0xffb060, 1.4, SC, -2, 2.4, 6.5, .8);
const POSTLIGHT = new T3.PointLight(0xffa050, 6, 14, 1.4); POSTLIGHT.position.set(-2, 2.2, 6.4); SC.add(POSTLIGHT);

// ===================== ROOM 12: Rohan and Vikas (at x = 200) =====================
const R12 = new T3.Group(); R12.position.set(200, 0, 0); SC.add(R12);
const RA = (x, y, z) => [200 + x, y, z];
function roomShell(G, wallMat, winX, o = {}) {   // 3.6 wide (x) × 4.4 deep (z); door in the front wall (z = +2.2) at x = .7; a window in the back wall
  { const f = plane(3.6, 4.4, MAT.floorR, 0, 0, 0, G, { rx: -Math.PI / 2 }); f.receiveShadow = true; }
  const WL = { left: [], right: [], back: [], front: [] }, wb = (k, ...a) => { const m = box(...a); WL[k].push(m); return m; };
  wb('left', .3, 3, 4.7, wallMat, -1.95, 0, 0, G, { ol: false }); wb('right', .3, 3, 4.7, wallMat, 1.95, 0, 0, G, { ol: false });
  // back wall with a window hole (x winX ± .55, y .95 .. 2.05)
  const w0 = winX - .55, w1 = winX + .55;
  wb('back', w0 + 1.8, 3, .3, wallMat, (-1.8 + w0) / 2, 0, -2.35, G, { ol: false }); wb('back', 1.8 - w1, 3, .3, wallMat, (w1 + 1.8) / 2, 0, -2.35, G, { ol: false });
  wb('back', 1.1, .95, .3, wallMat, winX, 0, -2.35, G, { ol: false }); wb('back', 1.1, .95, .3, wallMat, winX, 2.05, -2.35, G, { ol: false });
  for (let i = 0; i < 6; i++) rodBetween([winX - .45 + i * .18, .95, -2.25], [winX - .45 + i * .18, 2.05, -2.25], .012, MAT.iron, G);
  box(1.2, .06, .34, MAT.woodDark, winX, .92, -2.33, G, { ol: .01 }); box(1.2, .06, .34, MAT.woodDark, winX, 2.05, -2.33, G, { ol: .01 });
  // front wall around the door (door 1.0 wide at x .7, 2.1 tall)
  wb('front', 2.0, 3, .3, wallMat, -.8, 0, 2.35, G, { ol: false }); wb('front', .6, 3, .3, wallMat, 1.5, 0, 2.35, G, { ol: false }); wb('front', 1.0, .9, .3, wallMat, .7, 2.1, 2.35, G, { ol: false });
  WL.ceil = [plane(3.6, 4.4, M({ color: o.ceil || 0xd8d4c8 }), 0, 3, 0, G, { rx: Math.PI / 2 })];
  const hinge = new T3.Group(); hinge.position.set(1.2, .02, 2.22); G.add(hinge); WL.front.push(hinge);
  box(1.0, 2.08, .06, o.doorMat || MAT.doorG, -.5, 0, 0, hinge, { ol: .012 }); put(new T3.SphereGeometry(.028, 8, 6), MAT.steel, -.88, 1.0, -.05, hinge, { ol: false });
  G.userData.walls = WL;
  return hinge;
}
const R12DOOR = roomShell(R12, MAT.room12, .2);
function hostelBed(G, x, z0, ry = 0, o = {}) {   // a plain iron/wood cot along z, head at z0
  const g = new T3.Group(); g.position.set(x, 0, z0); g.rotation.y = ry; G.add(g);
  const frame = o.iron ? MAT.ironRust : MAT.woodDark;
  for (const [lx, lz] of [[-.42, .05], [.42, .05], [-.42, 1.85], [.42, 1.85]]) box(.05, .38, .05, frame, lx, 0, lz, g, { ol: .008 });
  box(.9, .07, 1.9, o.iron ? MAT.ironRust : MAT.wood, 0, .34, .95, g, { ol: .012 });
  box(.86, .12, 1.84, o.mattress || MAT.mattress, 0, .41, .95, g, { ol: .01 });
  if (o.headboard !== false) box(.9, .55, .05, frame, 0, .3, .0, g, { ol: .01 });
  const pil = box(.55, .1, .3, MAT.white, 0, .53, .25, g, { ol: .008 });
  return g;
}
const RBED = hostelBed(R12, -1.42, -2.15);       // Rohan's bed (left wall)
box(.84, .03, 1.2, MAT.check, -1.42, .535, -.65, R12, { ol: .006 });   // his blanket, neatly folded back
const VBED = hostelBed(R12, 1.42, -2.15, 0, { mattress: M({ color: 0x6a5a8a }) });   // Vikas's bed (right wall)
box(.86, .05, 1.1, M({ color: 0x3a6a5a }), 1.42, .52, -.6, R12, { ol: .006 });
// study table under the window, a table lamp, books, a steel bottle; shelves, posters, a clock, a clothesline
const TBL = new T3.Group(); TBL.position.set(.2, 0, -1.95); R12.add(TBL);
box(.9, .05, .5, MAT.wood, 0, .72, 0, TBL, { ol: .012 }); for (const [x, z] of [[-.4, -.2], [.4, -.2], [-.4, .2], [.4, .2]]) box(.04, .72, .04, MAT.woodDark, x, 0, z, TBL, { ol: .006 });
cyl(.07, .08, .03, MAT.iron, -.28, .745, .05, TBL, { ol: .006 }); rodBetween([-.28, .77, .05], [-.2, 1.02, .02], .012, MAT.iron, TBL);
const LSHADE = cyl(.09, .05, .1, M({ color: 0x2a7a5a }), -.17, .98, .01, TBL, { ol: .008 });
const LAMPGLOW = glowSprite(0xffc070, .5, TBL, -.17, .96, .04, .7);
const R12LAMP = new T3.PointLight(0xffb870, 3, 5, 1.6); R12LAMP.position.set(-.17, .9, .1); TBL.add(R12LAMP);
[['#c8303a', .06], ['#2a56b0', .1], ['#e8b030', .07], ['#3a8a4a', .08]].forEach(([c, h], i) => box(.22, h, .3, M({ color: c }), .2, .745 + [0, .06, .16, .23][i], 0, TBL, { ol: .005 }));
for (const [x, mat, h] of [[-1.42, M({ map: TX.poster1 }), .75], [1.42, M({ map: TX.poster2 }), .75]]) plane(.5, .7, mat, x > 0 ? 1.79 : -1.79, 1.85, -1.3, R12, { ry: x > 0 ? -Math.PI / 2 : Math.PI / 2 });
box(.25, .04, 1.0, MAT.wood, -1.68, 1.5, .4, R12, { ol: .008 }); [['#8a2a2a', .22], ['#2a4a8a', .25], ['#d8a030', .2]].forEach(([c, h], i) => box(.16, h, .05, M({ color: c }), -1.68, 1.52, .1 + i * .07, R12, { ol: .004 }));
const R12CLOCK = RA(1.79, 2.25, .3);
rodBetween([-1.8, 2.3, .6], [1.8, 2.3, 1.2], .006, MAT.iron, R12, { cast: false });
[[-1.0, 0xc8303a, .5], [-.3, 0xf0ece2, .45], [.5, 0x2a4a8a, .55]].forEach(([x, c, h]) => { const z = .6 + (x + 1.8) / 3.6 * .6; const cl = plane(.42, h, M({ color: c, side: T3.DoubleSide }), x, 2.3 - h / 2, z, R12); cl.castShadow = true; });
box(.65, .3, .4, M({ color: 0x5a6a7a, roughness: .4, metalness: .4 }), -1.4, 0, -.3, R12, { ol: .01 });   // a steel trunk under Rohan's bed end
box(.55, .42, .35, M({ color: 0x8a3a2a }), 1.5, 0, 1.6, R12, { ol: .01 });   // Vikas's suitcase
cyl(.06, .05, .32, M({ color: 0xe8e8e8 }), .85, 0, 1.9, R12, { ol: .006 });   // cricket bat-ish stump in the corner
const R12TUBE = box(.9, .05, .05, new T3.MeshBasicMaterial({ color: 0xf4f8ff }), -1.78, 2.6, -.5, R12, { ol: .008, cast: false, ry: Math.PI / 2 });
const R12LIGHT = new T3.PointLight(0xe8f0ff, 0, 7, 1.4); R12LIGHT.position.set(-1.3, 2.5, -.5); R12.add(R12LIGHT);
const R12FAN = new T3.Group(); R12FAN.position.set(0, 2.75, -.2); R12.add(R12FAN);
cyl(.015, .015, .25, MAT.iron, 0, 0, 0, R12FAN, { ol: false }); cyl(.1, .1, .08, M({ color: 0x7a6a5a }), 0, -.05, 0, R12FAN, { ol: .008 });
const R12BL = new T3.Group(); R12BL.position.y = -.02; R12FAN.add(R12BL);
for (let i = 0; i < 3; i++) { const piv = new T3.Group(); piv.rotation.y = i / 3 * TAU; R12BL.add(piv); box(.6, .012, .1, M({ color: 0x7a6a5a }), .38, 0, 0, piv, { ol: .005 }); }
// the night sky outside the window
plane(4, 3, new T3.MeshBasicMaterial({ map: TX.blockN, fog: false, color: 0x6a7090 }), .2, 1.5, -3.6, R12);
// Vikas asleep under his blanket (a lump), and the lit corridor beyond the open door
const VLUMP = new T3.Group(); VLUMP.position.set(1.42, .47, 0); R12.add(VLUMP);
{ const b = put(new T3.CapsuleGeometry(.2, 1.1, 6, 14), M({ color: 0x3a6a5a }), 0, .06, -1.0, VLUMP, { rx: Math.PI / 2, ol: .012 }); b.scale.set(1.2, 1, .55);
  const hd = put(new T3.SphereGeometry(.14, 14, 10), MAT.white, 0, .1, -1.85, VLUMP, { ol: .01 }); }
const doorBeyond = (G) => plane(1.6, 2.6, new T3.MeshBasicMaterial({ color: 0xbcc8e0, fog: false }), .7, 1.3, 2.75, G, { ry: Math.PI });
const R12BEYOND = doorBeyond(R12);

// ===================== ROOM 13: the old room (at x = 400) =====================
const R13 = new T3.Group(); R13.position.set(400, 0, 0); SC.add(R13);
const RB = (x, y, z) => [400 + x, y, z];
const R13DOOR = roomShell(R13, MAT.room13, .9, { ceil: 0xa8aa98, doorMat: MAT.doorOld });
const R13BEYOND = doorBeyond(R13);
hostelBed(R13, -1.3, -2.15, 0, { iron: true, mattress: M({ color: 0x8a8670 }) });
// the sleeper: a sheet over a body, the head at the pillow (z ≈ -1.9)
const SLEEPER = new T3.Group(); SLEEPER.position.set(-1.3, .47, 0); R13.add(SLEEPER);
{ const body = put(new T3.CapsuleGeometry(.2, 1.15, 6, 14), MAT.sheet, 0, .06, -.82, SLEEPER, { rx: Math.PI / 2, ol: .012 }); body.scale.set(1.25, 1, .55);
  box(.92, .05, 1.65, MAT.sheet, 0, -.02, -.55, SLEEPER, { ol: .008 }); }
const SLEEPHEAD = put(new T3.SphereGeometry(.15, 16, 12), MAT.sheet, 0, .12, -1.75, SLEEPER, { ol: .012 }); SLEEPHEAD.scale.set(1, .85, 1.1);
// side table with the register, an old kerosene lamp; a 1998 calendar; cobwebs; a hanging bulb; a trunk; a broken chair
const STBL = new T3.Group(); STBL.position.set(-.45, 0, -1.95); R13.add(STBL);
box(.55, .05, .45, MAT.woodDark, 0, .62, 0, STBL, { ol: .01 }); for (const [x, z] of [[-.24, -.19], [.24, -.19], [-.24, .19], [.24, .19]]) box(.04, .62, .04, MAT.woodDark, x, 0, z, STBL, { ol: .006 });
const REG = new T3.Group(); REG.position.set(.0, .652, .02); STBL.add(REG);
box(.46, .025, .33, M({ color: 0x5a2a1a }), 0, 0, 0, REG, { ol: .005 });   // the cover
const REGPAGE = plane(.44, .31, M({ map: TX.register, roughness: .95 }), 0, .027, 0, REG, { rx: -Math.PI / 2, recv: true });
const REG_PW = .44, REG_PH = .31;
const regPt = (u, v) => { const lx = -REG_PW / 2 + u * REG_PW, lz = -REG_PH / 2 + v * REG_PH; return RB(-.45 + lx, .652 + .03, -1.95 + .02 + lz); };   // texture (u,v) → world
cyl(.06, .07, .12, MAT.ironRust, .19, .652, -.1, STBL, { ol: .006 }); const CHIMNEY = cyl(.035, .045, .14, M({ color: 0xc8d0c0, transparent: true, opacity: .5 }), .19, .77, -.1, STBL, { ol: false });
const LAMPFLAME = glowSprite(0xffa040, .22, STBL, .19, .83, -.1, .0);
plane(.4, .56, M({ map: TX.cal98 }), -1.79, 1.6, -1.0, R13, { ry: Math.PI / 2 });
for (const [x, y, z, ry, rz] of [[-1.79, 2.98, -2.19, Math.PI / 2, 0], [1.79, 2.98, -2.19, -Math.PI / 2, 0]]) { const w = plane(.8, .8, new T3.MeshBasicMaterial({ map: TX.cobweb, transparent: true, depthWrite: false, side: T3.DoubleSide }), x, y - .4, z + .4, R13, { ry, rz: Math.PI }); }
{ const w = plane(.7, .7, new T3.MeshBasicMaterial({ map: TX.cobweb, transparent: true, depthWrite: false, side: T3.DoubleSide }), -1.45, 2.65, -2.18, R13, { rz: Math.PI }); }
const BULBG = new T3.Group(); BULBG.position.set(-.1, 3.0, -.4); R13.add(BULBG);
rodBetween([0, 0, 0], [0, -.7, 0], .006, MAT.iron, BULBG, { cast: false });
const BULB = put(new T3.SphereGeometry(.05, 10, 8), new T3.MeshBasicMaterial({ color: 0xffd890 }), 0, -.75, 0, BULBG, { ol: false, cast: false });
const BULBGLOW = glowSprite(0xffb050, .7, BULBG, 0, -.75, 0, .7);
const BULBLIGHT = new T3.PointLight(0xffd0a0, 1.6, 6, 1.5); BULBLIGHT.position.set(0, -.8, 0); BULBG.add(BULBLIGHT);
box(.7, .35, .42, M({ color: 0x3a4a3a, roughness: .6, metalness: .3 }), 1.3, 0, -1.6, R13, { ol: .012 });
{ const ch = new T3.Group(); ch.position.set(1.2, 0, .6); ch.rotation.y = .5; ch.rotation.z = .25; R13.add(ch);
  for (const [lx, lz] of [[-.2, -.2], [.2, -.2], [-.2, .2]]) box(.04, .45, .04, MAT.woodDark, lx, 0, lz, ch, { ol: .006 });
  box(.46, .05, .46, MAT.wood, 0, .45, 0, ch, { ol: .01 }); box(.46, .5, .05, MAT.wood, 0, .5, -.21, ch, { ol: .01 }); }
plane(4, 3, new T3.MeshBasicMaterial({ map: TX.blockN, fog: false, color: 0x404a68 }), .9, 1.5, -3.6, R13);
const DUST = [];   // dust motes in room 13's light
for (let i = 0; i < 40; i++) { const R = rng(500 + i); const s = new T3.Sprite(new T3.SpriteMaterial({ map: TX.glow, color: 0xfff0d0, transparent: true, opacity: .35, depthWrite: false, blending: T3.AdditiveBlending })); const sc = .015 + R() * .025; s.scale.set(sc, sc, 1); s.userData = { x: -1.6 + R() * 3.2, y: .5 + R() * 2.3, z: -2 + R() * 3.5, ph: R() * 10 }; R13.add(s); DUST.push(s); }

// ===================== THE WARDEN'S OFFICE (at x = 600) =====================
const OF = new T3.Group(); OF.position.set(600, 0, 0); SC.add(OF);
const RO = (x, y, z) => [600 + x, y, z];
roomShell(OF, MAT.office, -1.0, { ceil: 0xe8e2d4, doorMat: MAT.doorG });
plane(4, 3, new T3.MeshBasicMaterial({ map: TX.blockN, fog: false, color: 0xd8e0f0 }), -1.0, 1.5, -3.6, OF);   // (lit by day: a pale view)
const ODESK = new T3.Group(); ODESK.position.set(.3, 0, -1.2); OF.add(ODESK);
box(1.5, .05, .75, MAT.wood, 0, .76, 0, ODESK, { ol: .014 });
const ODESK_FRONT = box(1.5, .74, .05, MAT.woodDark, 0, 0, .36, ODESK, { ol: .012 });   // the front panel hides the warden's legs
for (const [x, z] of [[-.7, -.33], [.7, -.33]]) box(.05, .76, .05, MAT.woodDark, x, 0, z, ODESK, { ol: .006 });
plane(.36, .1, M({ map: TX.nameW }), -.35, .84, .3, ODESK, { rx: -.4 });
box(.3, .09, .4, M({ color: 0xd8c8a0 }), .35, .785, 0, ODESK, { ol: .006 }); box(.28, .06, .38, M({ color: 0xc8a060 }), .36, .875, .02, ODESK, { ol: .006 });
cyl(.05, .04, .1, MAT.steel, -.6, .785, -.1, ODESK, { ol: .005 });
box(.5, 1.0, .05, MAT.woodDark, .3, .5, -.75, ODESK, { ol: .01 });   // the chair back behind him
box(.8, 1.8, .5, M({ color: 0x6a7a6a, roughness: .5, metalness: .3 }), 1.45, 0, -1.9, OF, { ol: .015 });   // steel almirah
plane(.5, .32, M({ map: TX.groupPhoto }), .3, 2.1, -2.19, OF);
box(.54, .36, .03, MAT.woodDark, .3, 1.92, -2.2, OF, { ol: .008 });
// the memorial frame on the right wall, with a marigold garland
const MEMF = new T3.Group(); MEMF.position.set(1.78, 1.55, -.55); MEMF.rotation.y = -Math.PI / 2; OF.add(MEMF);
box(.42, .52, .03, MAT.woodDark, 0, 0, 0, MEMF, { ol: .008 }); plane(.36, .46, M({ map: TX.memorial }), 0, .26, .02, MEMF);
{ const pts = []; for (let i = 0; i <= 26; i++) { const u = i / 26, a = Math.PI * u; pts.push([Math.cos(a) * .2, .5 - Math.sin(a) * .34]); }
  pts.forEach(([x, y], i) => { const m = new T3.Mesh(new T3.SphereGeometry(.024, 7, 5), M({ color: i % 3 === 0 ? 0xf2c12e : 0xe8761a })); m.position.set(x, y, .04); MEMF.add(m); }); }
const AGARBATTI = glowSprite(0xff5020, .05, MEMF, .1, -.22, .1, .9);
const OFAN = new T3.Group(); OFAN.position.set(.2, 2.75, -.4); OF.add(OFAN);
cyl(.015, .015, .25, MAT.iron, 0, 0, 0, OFAN, { ol: false }); cyl(.1, .1, .08, M({ color: 0xe0dccc }), 0, -.05, 0, OFAN, { ol: .008 });
const OFBL = new T3.Group(); OFBL.position.y = -.02; OFAN.add(OFBL);
for (let i = 0; i < 3; i++) { const piv = new T3.Group(); piv.rotation.y = i / 3 * TAU; OFBL.add(piv); box(.62, .012, .1, M({ color: 0xe0dccc }), .38, 0, 0, piv, { ol: .005 }); }
const OLIGHT = new T3.PointLight(0xfff2dc, 5, 9, 1.3); OLIGHT.position.set(.2, 2.5, .3); OF.add(OLIGHT);

// ---------------- foreground layer (the parapet, the warden's desk) ----------------
function fgEnable(obj) { obj.traverse(c => c.layers.enable(FG)); }
fgEnable(ODESK_FRONT);
[HEMI, SUN, OLIGHT].forEach(l => l.layers.enable(FG));
function drawFG3D(ctx, o = {}) {
  CAM3.layers.set(FG); R3.setClearColor(0x000000, 0); const sv = SKY.visible; SKY.visible = false;
  R3.render(SC, CAM3); SKY.visible = sv; CAM3.layers.set(0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (o.blur) ctx.filter = `blur(${o.blur}px)`; ctx.drawImage(R3.domElement, 0, 0, W, H); ctx.restore();
}

// ---------------- moods ----------------
const MOODS = {
  night:   { top: 0x070b1e, mid: 0x141c38, low: 0x222a48, fog: 0x0c1222, hemi: [0x3a4a7a, 0x181418, .3], sun: [0x8aa0ff, .7], dir: V3(-.35, .6, .7), exp: .85 },
  room:    { top: 0x070b1e, mid: 0x141c38, low: 0x222a48, fog: 0x10162a, hemi: [0x3a4a7a, 0x181418, .32], sun: [0x8aa8ff, 1.1], dir: V3(.25, .55, -.8), exp: 1.1 },
  dead:    { top: 0x05080f, mid: 0x0e1622, low: 0x182030, fog: 0x0c121c, hemi: [0x5a7a9a, 0x101410, .45], sun: [0x9ac0f0, 1.6], dir: V3(.2, .5, -.85), exp: 1.1 },
  morning: { top: 0x6a9ad0, mid: 0xb0cce4, low: 0xeadcc4, fog: 0xd8d4c8, hemi: [0xd0dcec, 0x6a5a48, 1.0], sun: [0xffe2b8, 2.6], dir: V3(.3, .6, -.75), exp: 1.0 },
};
let MOOD = null, _texDone = false;
const flick = (t, seed = 0, rate = 1) => { const a = Math.sin(t * 23 * rate + seed) + Math.sin(t * 37 * rate + seed * 2.1) + Math.sin(t * 7.3 * rate + seed * .7); return a > -.6 ? 1 : (a > -1.4 ? .25 : 0); };
function setMood(name, t, o = {}) {
  const m = MOODS[name];
  if (!_texDone) { [TX.slip12, TX.notice, TX.cal98, TX.register, TX.memorial, TX.groupPhoto, TX.nameW, TX.poster1, TX.poster2, ...Object.values(TX.num)].forEach(reTex); _texDone = true; }
  if (MOOD !== name) {
    MOOD = name; const u = SKY.material.uniforms; u.top.value.set(m.top); u.mid.value.set(m.mid); u.low.value.set(m.low);
    SC.fog.color.set(m.fog); HEMI.color.set(m.hemi[0]); HEMI.groundColor.set(m.hemi[1]); SUN.color.set(m.sun[0]); R3.toneMappingExposure = m.exp;
  }
  const day = name === 'morning';
  SC.fog.near = o.fogNear ?? (day ? 30 : 12); SC.fog.far = o.fogFar ?? (day ? 120 : 55);
  HEMI.intensity = o.hemi ?? m.hemi[2]; SUN.intensity = o.sun ?? m.sun[1];
  const dir = o.dir || m.dir; SUN.position.copy(dir).normalize().multiplyScalar(60).add(V3(o.sunAt ?? 0, 0, 0)); SUN.target.position.set(o.sunAt ?? 0, 0, 0);
  MOONSPR.visible = !day;
  // corridor tubes: on at night, a few flicker; o.tubes = intensity scale, o.flick = {n: amount}
  TUBES.forEach((tb, i) => {
    let on = day ? 0 : (o.tubes ?? 1);
    const fk = o.flick && o.flick[tb.n] != null ? o.flick[tb.n] : 0;
    if (fk > 0) on *= lerp(1, flick(t, i * 3.1, 1 + fk), fk);
    if (o.off && o.off.includes(tb.n)) on = 0;
    tb.L.intensity = on * 2.1; tb.m.material.color.setScalar(on > .5 ? 1 : .35 + on * .4); tb.gl.material.opacity = .5 * on;
  });
  POSTLIGHT.intensity = day ? 0 : 6; POSTGLOW.visible = !day;
  // door 13: o.d13 (0 hidden .. 1 there); doors swing: o.open = {n: radians}
  const d13 = o.d13 ?? 0; DOORS[13].g.visible = d13 > .01; D13_MATS.forEach(mt => { mt.opacity = d13; mt.depthWrite = d13 > .95; });
  for (const n of Object.keys(DOORS)) { const a = (o.open && o.open[n]) || 0; DOORS[n].hinge.rotation.y = a; DOORS[n].dark.visible = a > .02; }
  // room 12
  R12LAMP.intensity = (o.lamp ?? 1) * 3; LAMPGLOW.material.opacity = .7 * (o.lamp ?? 1); R12LIGHT.intensity = (o.r12tube ?? 0) * 6; R12TUBE.material.color.setScalar((o.r12tube ?? 0) > .5 ? 1 : .4);
  R12DOOR.rotation.y = -(o.r12door ?? 0); R12BL.rotation.y = t * (o.fan ?? 7);
  VLUMP.visible = !!o.vlump; R12BEYOND.visible = (o.r12door ?? 0) > .02;
  // room 13
  R13DOOR.rotation.y = -(o.r13door ?? 0); R13BEYOND.visible = (o.r13door ?? 0) > .02;
  SLEEPER.scale.y = 1 + (o.breath ?? 1) * .04 * Math.sin(t * 1.6);
  const sw = o.swing ?? .05; BULBG.rotation.z = Math.sin(t * 1.9) * sw; BULBG.rotation.x = Math.sin(t * 1.3 + 1) * sw * .5;
  const bl = (o.bulb ?? 1) * (o.bulbFlick ? flick(t, 7, 1.3) : 1); BULBLIGHT.intensity = bl * 1.6; BULBGLOW.material.opacity = .7 * bl; BULB.material.color.setScalar(bl > .5 ? 1 : .3);
  LAMPFLAME.material.opacity = (o.kerosene ?? 0) * (.75 + .25 * Math.sin(t * 17));
  SLEEPER.visible = o.sleeper ?? true; SLEEPHEAD.visible = o.sleepHead ?? true;
  DUST.forEach((d, i) => { const u = d.userData; d.position.set(u.x + Math.sin(t * .3 + u.ph) * .15, u.y + Math.sin(t * .21 + u.ph * 2) * .2, u.z + Math.cos(t * .25 + u.ph) * .15); d.material.opacity = .3 * (o.dust ?? 1) * (.6 + .4 * Math.sin(t * 1.3 + u.ph)); });
  // cut-away walls (a film-set trick so the camera can stand back): o.cut = ['front', 'left', ...] for the room in shot
  for (const G of [R12, R13, OF]) { const WL = G.userData.walls; for (const k of Object.keys(WL)) WL[k].forEach(m => m.visible = !(o.cut && o.cut.includes(k))); }
  if (o.cut && o.cut.includes('front')) { R12BEYOND.visible = false; R13BEYOND.visible = false; }
  // office
  OFBL.rotation.y = t * 8; AGARBATTI.material.opacity = .7 + .3 * Math.sin(t * 9);
  COOLER_LED.material.opacity = day ? .3 : .9;
}

// ---------------- camera, render, projection ----------------
function cam3(pos, look, fov = 40, roll = 0) {
  CAM3.position.set(pos[0], pos[1], pos[2]); CAM3.up.set(0, 1, 0); CAM3.lookAt(look[0], look[1], look[2]); if (roll) CAM3.rotateZ(roll);
  CAM3.fov = fov; CAM3.updateProjectionMatrix(); CAM3.updateMatrixWorld(); SKY.position.copy(CAM3.position);
}
function draw3D(ctx, o = {}) { CAM3.layers.set(0); R3.setClearColor(0x000000, 1); R3.render(SC, CAM3); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (o.blur) ctx.filter = `blur(${o.blur}px)`; ctx.drawImage(R3.domElement, 0, 0, W, H); ctx.restore(); }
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
// stickLit: light a flat 2D person with the scene — multiply by the ambient colour, shade the side away from the key light,
// warm the side facing it, and lay a soft contact shadow on the floor (so they sit in the set instead of on top of it)
const PB2 = document.createElement('canvas'); PB2.width = W; PB2.height = H; const pb2 = PB2.getContext('2d');
function stickLit(ctx, opts, lit) {
  if (!lit) { drawStick(ctx, opts); return; }
  const o2 = Object.assign({}, opts, { shadow: false }), S = opts.s, cx = opts.x, cy = opts.y - S * .5;
  pb2.setTransform(1, 0, 0, 1, 0, 0); pb2.clearRect(0, 0, W, H); drawStick(pb2, o2); opts._hands = o2._hands;
  pbx.setTransform(1, 0, 0, 1, 0, 0); pbx.globalCompositeOperation = 'source-over'; pbx.clearRect(0, 0, W, H); pbx.drawImage(PB2, 0, 0);
  pbx.globalCompositeOperation = 'multiply'; pbx.fillStyle = lit.amb || '#8a96b8'; pbx.fillRect(0, 0, W, H);
  let dir = [-.6, -.8];
  if (lit.key) { const q = scr(lit.key); const dx = q[0] - cx, dy = q[1] - cy, d = Math.hypot(dx, dy) || 1; dir = [dx / d, dy / d]; }
  pbx.globalCompositeOperation = 'source-over';
  const g = pbx.createLinearGradient(cx + dir[0] * S * .32, cy + dir[1] * S * .32, cx - dir[0] * S * .32, cy - dir[1] * S * .32);
  const kc = lit.keyCol || 'rgba(255,190,130,.32)', sc = lit.shade || 'rgba(4,6,18,.42)';
  g.addColorStop(0, kc); g.addColorStop(.45, 'rgba(0,0,0,0)'); g.addColorStop(1, sc);
  pbx.fillStyle = g; pbx.fillRect(0, 0, W, H);
  if (lit.warm) { const q = scr(lit.warm), gr = pbx.createRadialGradient(q[0], q[1], 0, q[0], q[1], lit.warmR || 900); gr.addColorStop(0, lit.warmCol || 'rgba(255,170,90,.28)'); gr.addColorStop(1, 'rgba(255,170,90,0)'); pbx.fillStyle = gr; pbx.fillRect(0, 0, W, H); }
  if (lit.wash) { pbx.fillStyle = lit.wash; pbx.fillRect(0, 0, W, H); }
  pbx.globalCompositeOperation = 'destination-in'; pbx.drawImage(PB2, 0, 0); pbx.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const al = lit.alpha ?? 1;
  if (opts.shadow !== false && lit.floor !== false) {   // soft contact shadow, pushed away from the light
    ctx.save(); ctx.globalAlpha = al; ctx.filter = `blur(${Math.max(4, S * .025)}px)`; ctx.fillStyle = `rgba(0,0,6,${lit.shadowA ?? .55})`;
    ctx.beginPath(); ctx.ellipse(cx - dir[0] * S * .08, opts.y + S * .006, S * .17, S * .032, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
  ctx.globalAlpha = al; ctx.drawImage(PB, 0, 0); ctx.restore();
}
function litDraw(ctx, fn, lit, cx, cy, S) {
  pb2.setTransform(1, 0, 0, 1, 0, 0); pb2.clearRect(0, 0, W, H); fn(pb2);
  pbx.setTransform(1, 0, 0, 1, 0, 0); pbx.globalCompositeOperation = 'source-over'; pbx.clearRect(0, 0, W, H); pbx.drawImage(PB2, 0, 0);
  pbx.globalCompositeOperation = 'multiply'; pbx.fillStyle = lit.amb || '#8a96b8'; pbx.fillRect(0, 0, W, H); pbx.globalCompositeOperation = 'source-over';
  let dir = [-.6, -.8]; if (lit.key) { const q = scr(lit.key); const dx = q[0] - cx, dy = q[1] - cy, d = Math.hypot(dx, dy) || 1; dir = [dx / d, dy / d]; }
  const g = pbx.createLinearGradient(cx + dir[0] * S * .4, cy + dir[1] * S * .4, cx - dir[0] * S * .4, cy - dir[1] * S * .4);
  g.addColorStop(0, lit.keyCol || 'rgba(255,190,130,.32)'); g.addColorStop(.45, 'rgba(0,0,0,0)'); g.addColorStop(1, lit.shade || 'rgba(4,6,18,.42)'); pbx.fillStyle = g; pbx.fillRect(0, 0, W, H);
  pbx.globalCompositeOperation = 'destination-in'; pbx.drawImage(PB2, 0, 0); pbx.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (lit.alpha != null) ctx.globalAlpha = lit.alpha; ctx.drawImage(PB, 0, 0); ctx.restore();
}
const LIT = {
  day: { amb: '#ece4d8', key: [599.0, 1.6, -2.4], keyCol: 'rgba(255,236,200,.22)', shade: 'rgba(40,30,30,.22)', shadowA: .35 },
};
