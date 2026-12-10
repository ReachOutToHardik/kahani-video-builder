// ---------- more everyday places: kitchen, kirana shop, classroom, bus stop, hospital, an office meeting ----------
// Each paintX(c) paints a static place once into a cached canvas: draw it with drawPlace(ctx, cam, 'key', paintX).
// World layout (same as every place): back wall above y ≈ 1000–1250, floor below; people stand at y ≈ 1740 with s ≈ 620,
// and the default camera {x: 540, y: 1240, z: 1.15} frames them full-length.

// ---- a few more people ----
const DOCTOR = { cols: ['#f4f6f8', '#f4f6f8'], hat: 'none', belt: false, hair: hairCap('#2a2324'),
  headExtra: (ctx, hx, hy) => { for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + s * .072, hy - .005, .042, 0, TAU); ctx.lineWidth = .01; ctx.strokeStyle = INK; ctx.stroke(); } line(ctx, hx - .03, hy - .005, hx + .03, hy - .005, .009); } };
const TEACHER = { cols: ['#2a7a8a', '#2a7a8a'], hat: 'none', belt: false, hair: hairCap('#1d1a1f'), behindHead: MAA.behindHead, headExtra: MAA.headExtra, outfit: makeSaree('#3aa0b0', '#f2b632', '#2a7a8a', '#1f6a78') };
const SHOPKEEPER = { cols: ['#f2ead8', '#f2ead8'], hat: 'none', belt: false, hair: DADA.hair, headExtra: PAPA.headExtra };
const KID = { cols: ['#f2c12e', '#2a56b0'], hat: 'none', belt: false, hair: hairCap('#1d1a1f', true) };   // draw with a smaller s (≈ 420)
const DRIVER = { cols: ['#8a7a5a', '#8a7a5a'], hat: 'none', belt: false, hair: hairCap('#2a2324'), headExtra: PAPA.headExtra };

// a seated pose seen side-on: thighs level toward what the person faces, shins straight down (use with flip to face left)
const PROFILE_SIT = { L: [-1.45, 1.4], R: [1.35, -1.38] };

// ---- an Indian kitchen: tiled wall, a window with a grill, steel plates and ladles, granite counter, a gas stove ----
function paintKitchen(c) {
  const R = rng(51);
  c.fillStyle = lin(c, 0, ST_Y0, 0, 600, [[0, '#efe3c8'], [1, '#e6d6b4']]); c.fillRect(ST_X0, ST_Y0, ST_W, 1100); texture(c, ST_X0, ST_Y0, ST_W, 1100, .08);
  for (let y = 560; y < 1000; y += 70) for (let x = ST_X0; x < ST_X0 + ST_W; x += 70) { c.fillStyle = mix('#f6f4ee', '#e6e2d8', R()); c.fillRect(x + 2, y + 2, 66, 66); }
  for (let x = ST_X0; x < ST_X0 + ST_W; x += 70) { c.fillStyle = '#3a6ea8'; c.fillRect(x + 2, 562, 66, 24); }
  // window with a grill
  const wx0 = -60, wx1 = 360, wy0 = 120, wy1 = 520;
  c.fillStyle = lin(c, 0, wy0, 0, wy1, [[0, '#8fc8ee'], [1, '#dff0f6']]); c.fillRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
  c.fillStyle = '#d8c4a0'; c.fillRect(wx0 + 220, wy0 + 110, 220, 400);
  for (let r = 0; r < 4; r++) for (let q = 0; q < 2; q++) { c.fillStyle = '#9ab8c8'; c.fillRect(wx0 + 250 + q * 80, wy0 + 140 + r * 80, 40, 50); }
  for (let k = 0; k < 6; k++) { circle(c, wx0 + 40 + k * 34, wy0 + 330 + (k % 2) * 40, 72); c.fillStyle = mix('#4f8f3a', '#6aaa4a', R()); c.fill(); }
  c.strokeStyle = '#3a3a40'; c.lineWidth = 14; c.strokeRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
  for (let k = 1; k < 6; k++) line(c, wx0 + k * (wx1 - wx0) / 6, wy0, wx0 + k * (wx1 - wx0) / 6, wy1, 5, '#3a3a40');
  line(c, wx0, (wy0 + wy1) / 2, wx1, (wy0 + wy1) / 2, 5, '#3a3a40');
  rrect(c, wx0 - 30, wy1, wx1 - wx0 + 60, 24, 4); c.fillStyle = '#cfc6b4'; c.fill();
  // steel plates on a shelf, ladles on a rail
  rrect(c, 500, 260, 560, 18, 4); c.fillStyle = '#8a6a4a'; c.fill();
  for (let k = 0; k < 5; k++) { circle(c, 560 + k * 108, 200, 56); c.fillStyle = lin(c, 0, 144, 0, 256, [[0, '#eef0f4'], [1, '#9aa0a8']]); c.fill(); circle(c, 560 + k * 108, 200, 34); c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 3; c.stroke(); }
  line(c, 520, 420, 1060, 420, 10, '#8a8e96');
  for (let k = 0; k < 6; k++) { const x = 560 + k * 90; line(c, x, 420, x, 520, 6, '#b8bcc4'); ellipse(c, x, 540, 22, 28); c.fillStyle = lin(c, x - 22, 0, x + 22, 0, [[0, '#d8dce4'], [1, '#8a9098']]); c.fill(); }
  // spice tins
  for (let k = 0; k < 5; k++) { rrect(c, 1120 + k * 60, 880, 48, 70, 6); c.fillStyle = ['#c0392b', '#e8a03a', '#f2d23a', '#3a8a3a', '#8a5a2a'][k]; c.fill(); rrect(c, 1120 + k * 60, 872, 48, 14, 4); c.fillStyle = '#b8bcc4'; c.fill(); }
  // granite counter and cabinets
  rrect(c, ST_X0, 960, ST_W, 52, 6); c.fillStyle = lin(c, 0, 960, 0, 1012, [[0, '#3a3a40'], [1, '#22222a']]); c.fill();
  for (let k = 0; k < 160; k++) { c.fillStyle = `rgba(255,255,255,${.08 + R() * .15})`; c.fillRect(ST_X0 + R() * ST_W, 966 + R() * 40, 3, 2); }
  c.fillStyle = lin(c, 0, 1012, 0, 1260, [[0, '#c9a87a'], [1, '#a8885a']]); c.fillRect(ST_X0, 1012, ST_W, 248);
  for (let x = ST_X0 + 40; x < ST_X0 + ST_W; x += 230) { rrect(c, x, 1030, 210, 210, 8); c.strokeStyle = 'rgba(80,50,20,.35)'; c.lineWidth = 4; c.stroke(); rrect(c, x + 95, 1050, 20, 50, 6); c.fillStyle = '#8a8e96'; c.fill(); }
  // gas stove with a pressure cooker and a pan
  rrect(c, 420, 900, 460, 64, 10); c.fillStyle = lin(c, 0, 900, 0, 964, [[0, '#4a4e58'], [1, '#2a2e36']]); c.fill();
  for (const bx of [530, 770]) { ellipse(c, bx, 902, 60, 12); c.fillStyle = '#1a1c22'; c.fill(); }
  rrect(c, 470, 760, 120, 140, 30); c.fillStyle = lin(c, 470, 0, 590, 0, [[0, '#e8eaee'], [.5, '#ffffff'], [1, '#9aa0a8']]); c.fill();
  rrect(c, 480, 740, 100, 30, 10); c.fillStyle = '#2a2e36'; c.fill(); rrect(c, 520, 700, 20, 44, 6); c.fill(); line(c, 590, 770, 690, 750, 14, '#2a2e36');
  ellipse(c, 770, 880, 90, 22); c.fillStyle = '#3a3a40'; c.fill(); line(c, 860, 878, 960, 860, 12, '#2a2e36');
  c.fillStyle = lin(c, 0, 1260, 0, 2400, [[0, '#b8a890'], [1, '#d8c8ae']]); c.fillRect(ST_X0, 1260, ST_W, 1200);
  for (let i = -16; i <= 16; i++) line(c, 540 + i * 70, 1260, 540 + i * 260, 2400, 2, 'rgba(90,70,50,.22)');
  for (let j = 1; j < 9; j++) { const yy = 1260 + Math.pow(j / 9, 1.6) * 1140; line(c, ST_X0, yy, ST_X0 + ST_W, yy, 2, 'rgba(90,70,50,.22)'); }
  texture(c, ST_X0, 1260, ST_W, 1200, .1);
  c.fillStyle = lin(c, 0, 1260, 0, 1330, [[0, 'rgba(40,20,10,.35)'], [1, 'rgba(40,20,10,0)']]); c.fillRect(ST_X0, 1260, ST_W, 70);
}

// ---- a kirana (general) store: shelves of packets, chips strips hanging, a rolled-up shutter, a shop sign ----
function paintKirana(c, sign = 'जनरल स्टोर') {
  const R = rng(61);
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1260, [[0, '#e8d6b0'], [1, '#d8c294']]); c.fillRect(ST_X0, ST_Y0, ST_W, 1700); texture(c, ST_X0, ST_Y0, ST_W, 1700, .1);
  // shutter and sign board
  c.fillStyle = '#8a9098'; c.fillRect(ST_X0, ST_Y0, ST_W, 280); for (let y = ST_Y0; y < -120; y += 22) line(c, ST_X0, y, ST_X0 + ST_W, y, 3, 'rgba(0,0,0,.25)');
  rrect(c, -160, -110, 1400, 190, 10); c.fillStyle = lin(c, 0, -110, 0, 80, [[0, '#f2c12e'], [1, '#e8a01e']]); c.fill(); c.lineWidth = 8; c.strokeStyle = '#b8261e'; c.stroke();
  text(c, sign, 540, -15, 96, '#b8261e', INK, 0, 'Poppins', 700);
  // shelves full of packets
  for (let r = 0; r < 4; r++) {
    const sy = 330 + r * 200;
    for (let x = -120; x < 1240;) { const w = 40 + R() * 50, h = 90 + R() * 70, col = ['#d8262e', '#2a56b0', '#f2c12e', '#3a9a4a', '#e8762a', '#8a3ab0', '#f4f4f0'][Math.floor(R() * 7)];
      rrect(c, x, sy - h, w, h, 6); c.fillStyle = lin(c, x, 0, x + w, 0, [[0, col], [1, shade(col, -.25)]]); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x + 6, sy - h * .6, w - 12, 10); x += w + 6; }
    rrect(c, -160, sy, 1440, 22, 4); c.fillStyle = '#7a5432'; c.fill();
  }
  // chips strips hanging from the top
  for (let k = 0; k < 8; k++) { const x = 40 + k * 140; line(c, x, 90, x, 300, 3, '#555'); for (let j = 0; j < 3; j++) { rrect(c, x - 30, 110 + j * 64, 60, 58, 8); c.fillStyle = ['#2a9ad8', '#d8262e', '#3a9a4a'][(k + j) % 3]; c.fill(); circle(c, x, 140 + j * 64, 12); c.fillStyle = '#f2c12e'; c.fill(); } }
  // floor: worn concrete
  c.fillStyle = lin(c, 0, 1250, 0, 2400, [[0, '#9a968e'], [1, '#bab6ae']]); c.fillRect(ST_X0, 1250, ST_W, 1200); texture(c, ST_X0, 1250, ST_W, 1200, .16);
  c.fillStyle = lin(c, 0, 1250, 0, 1320, [[0, 'rgba(40,20,10,.35)'], [1, 'rgba(40,20,10,0)']]); c.fillRect(ST_X0, 1250, ST_W, 70);
}
// the shop counter: draw it per frame OVER the shopkeeper (so it hides his legs), glass jars of sweets on top
function kiranaCounter(ctx, x, y, w) {
  softShadow(ctx, () => ellipse(ctx, x, y + 300, w * .55, 24), 14, 'rgba(0,0,0,.35)');
  rrect(ctx, x - w / 2, y, w, 300, 8); ctx.fillStyle = lin(ctx, 0, y, 0, y + 300, [[0, '#a8764a'], [1, '#7a5030']]); ctx.fill();
  for (let k = 0; k < 6; k++) line(ctx, x - w / 2, y + 40 + k * 46, x + w / 2, y + 40 + k * 46, 2, 'rgba(60,30,10,.3)');
  rrect(ctx, x - w / 2 - 14, y - 16, w + 28, 26, 6); ctx.fillStyle = '#5a3a20'; ctx.fill();
  [[-.32, '#f2c12e'], [-.12, '#d8262e'], [.1, '#3a9a4a']].forEach(([k, col]) => { const jx = x + k * w;
    rrect(ctx, jx - 40, y - 120, 80, 104, 14); ctx.fillStyle = 'rgba(220,240,255,.45)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.stroke();
    for (let i = 0; i < 9; i++) { circle(ctx, jx - 24 + (i % 3) * 24, y - 34 - Math.floor(i / 3) * 20, 10); ctx.fillStyle = col; ctx.fill(); }
    rrect(ctx, jx - 34, y - 134, 68, 18, 6); ctx.fillStyle = '#c0392b'; ctx.fill(); });
  rrect(ctx, x + w * .28, y - 60, 120, 50, 6); ctx.fillStyle = '#3a3e48'; ctx.fill(); rrect(ctx, x + w * .28 + 12, y - 52, 60, 20, 3); ctx.fillStyle = '#9adf8a'; ctx.fill();   // a small digital scale
}

// ---- a government-school classroom: green chalkboard, a clock, charts, benches at the back ----
function paintClassroom(c) {
  const R = rng(71);
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1260, [[0, '#f2e6b8'], [1, '#e6d49a']]); c.fillRect(ST_X0, ST_Y0, ST_W, 1700); texture(c, ST_X0, ST_Y0, ST_W, 1700, .1);
  c.fillStyle = '#7aa0b8'; c.fillRect(ST_X0, 1000, ST_W, 260);   // painted dado
  softShadow(c, () => c.rect(80, 420, 920, 520), 16, 'rgba(0,0,0,.35)');
  rrect(c, 60, 400, 960, 560, 10); c.fillStyle = '#7a5432'; c.fill();
  rrect(c, 84, 424, 912, 512, 6); c.fillStyle = lin(c, 0, 424, 0, 936, [[0, '#2f5a46'], [1, '#244a3a']]); c.fill();
  for (let k = 0; k < 30; k++) { c.fillStyle = `rgba(255,255,255,${.03 + R() * .04})`; c.beginPath(); c.ellipse(120 + R() * 840, 460 + R() * 440, 60 + R() * 120, 10 + R() * 20, R(), 0, TAU); c.fill(); }
  rrect(c, 84, 940, 912, 18, 4); c.fillStyle = '#5a3a20'; c.fill(); for (let k = 0; k < 4; k++) { rrect(c, 160 + k * 30, 932, 22, 8, 3); c.fillStyle = '#f6f6f0'; c.fill(); }
  // clock and charts
  circle(c, 1180, 220, 70); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#2a2a30'; c.stroke(); line(c, 1180, 220, 1180, 175, 6, '#2a2a30'); line(c, 1180, 220, 1215, 230, 6, '#2a2a30');
  for (const [px, col] of [[-260, '#e8762a'], [-100, '#2a9ad8']]) { rrect(c, px - 70, 300, 140, 190, 6); c.fillStyle = col; c.globalAlpha = .7; c.fill(); c.globalAlpha = 1; for (let k = 0; k < 4; k++) { c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(px - 50, 330 + k * 36, 100, 12); } }
  rrect(c, 1100, 400, 200, 300, 8); c.fillStyle = lin(c, 0, 400, 0, 700, [[0, '#8fc8ee'], [1, '#dff0f6']]); c.fill(); c.lineWidth = 12; c.strokeStyle = '#3a3a40'; c.stroke();
  for (let k = 1; k < 4; k++) line(c, 1100 + k * 50, 400, 1100 + k * 50, 700, 4, '#3a3a40');
  // floor and a row of benches along the back
  c.fillStyle = lin(c, 0, 1260, 0, 2400, [[0, '#a85a3a'], [1, '#c4744a']]); c.fillRect(ST_X0, 1260, ST_W, 1200); texture(c, ST_X0, 1260, ST_W, 1200, .14);
  c.fillStyle = lin(c, 0, 1260, 0, 1330, [[0, 'rgba(40,20,10,.35)'], [1, 'rgba(40,20,10,0)']]); c.fillRect(ST_X0, 1260, ST_W, 70);
  for (const bx of [-420, 1300]) { rrect(c, bx, 1080, 380, 30, 6); c.fillStyle = '#8a5a32'; c.fill(); c.fillStyle = '#5a3a20'; c.fillRect(bx + 20, 1110, 16, 150); c.fillRect(bx + 344, 1110, 16, 150); rrect(c, bx + 20, 1170, 340, 22, 4); c.fillStyle = '#7a4a2a'; c.fill(); }
}
// chalk writing on the board that reveals letter by letter (p 0..1); keep it short, 1–2 lines
function chalkWrite(ctx, str, x, y, size, p) {
  const n = Math.floor(str.length * clamp(p)); if (n <= 0) return;
  ctx.save(); ctx.globalAlpha = .92; text(ctx, str.slice(0, n), x, y, size, '#f4f4ec', INK, 0, 'Poppins', 700, 'left'); ctx.restore();
}

// ---- a bus stop on a city road: shelter with a bench, a lamp post, buildings across the road ----
function paintBusStop(c) {
  const R = rng(81);
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1000, [[0, '#7fbde8'], [1, '#e8f2f4']]); c.fillRect(ST_X0, ST_Y0, ST_W, 1400);
  for (let x = ST_X0; x < ST_X0 + ST_W;) { const w = 120 + R() * 160, h = 400 + R() * 600, col = mix('#d8c4a0', '#b8c4cc', R());
    c.fillStyle = col; c.fillRect(x, 1060 - h, w, h + 60); for (let r = 0; r < h / 90 - 1; r++) for (let q = 0; q < Math.floor(w / 60); q++) { c.fillStyle = 'rgba(70,90,110,.45)'; c.fillRect(x + 16 + q * 60, 1060 - h + 30 + r * 90, 34, 46); }
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x + w - 10, 1060 - h, 10, h + 60); x += w + 4; }
  for (let k = 0; k < 9; k++) { circle(c, ST_X0 + 100 + k * 290, 1000, 90 + R() * 30); c.fillStyle = mix('#3f7a3a', '#5a9a4a', R()); c.fill(); }
  c.fillStyle = '#b8b4aa'; c.fillRect(ST_X0, 1080, ST_W, 60); c.fillStyle = '#8a8680'; c.fillRect(ST_X0, 1134, ST_W, 14);   // far footpath
  c.fillStyle = lin(c, 0, 1148, 0, 1560, [[0, '#4a4c52'], [1, '#5a5c62']]); c.fillRect(ST_X0, 1148, ST_W, 412); texture(c, ST_X0, 1148, ST_W, 412, .14);  // road
  for (let x = ST_X0; x < ST_X0 + ST_W; x += 220) { c.fillStyle = '#f2f2ea'; c.fillRect(x, 1340, 120, 12); }
  c.fillStyle = '#d8d4ca'; c.fillRect(ST_X0, 1560, ST_W, 26); c.fillStyle = '#2a2a2e'; for (let x = ST_X0; x < ST_X0 + ST_W; x += 120) c.fillRect(x, 1560, 60, 26);   // black-and-white kerb
  c.fillStyle = lin(c, 0, 1586, 0, 2400, [[0, '#b8b0a2'], [1, '#d0c8ba']]); c.fillRect(ST_X0, 1586, ST_W, 820);                                         // near footpath (pavers)
  for (let y = 1586; y < 2400; y += 60) for (let x = ST_X0 + ((y / 60) % 2) * 50; x < ST_X0 + ST_W; x += 100) { c.strokeStyle = 'rgba(90,80,70,.22)'; c.lineWidth = 2; c.strokeRect(x, y, 100, 60); }
  // the shelter (left) and a lamp post (right)
  c.fillStyle = '#5a6a7a'; c.fillRect(0, 880, 18, 880); c.fillRect(640, 880, 18, 880);
  path(c, [[-60, 880], [720, 880], [690, 820], [-30, 820]]); c.fillStyle = '#2a8a6a'; c.fill(); c.fillStyle = '#1f6a52'; c.fillRect(-60, 878, 780, 16);
  rrect(c, 60, 1000, 520, 70, 6); c.fillStyle = '#f2c12e'; c.fill(); text(c, 'BUS STOP', 320, 1036, 44, '#24283a', INK, 0, 'Poppins', 700);
  c.fillStyle = 'rgba(200,230,240,.35)'; c.fillRect(10, 1090, 630, 380);
  rrect(c, 60, 1560, 520, 26, 6); c.fillStyle = '#7a8a9a'; c.fill(); c.fillStyle = '#5a6a7a'; c.fillRect(80, 1586, 14, 90); c.fillRect(550, 1586, 14, 90);
  c.fillStyle = '#3a3e48'; c.fillRect(980, 500, 22, 1260); rrect(c, 940, 470, 140, 34, 14); c.fill(); ellipse(c, 1060, 510, 40, 12); c.fillStyle = '#f6eebc'; c.fill();
}
// a city bus, side view, driving: x is its centre, y the road line under the wheels; t spins the wheels
function drawBus(ctx, x, y, s, t, col = '#c0392b') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  softShadow(ctx, () => ellipse(ctx, 0, 0, 560, 26), 12, 'rgba(0,0,0,.45)');
  rrect(ctx, -560, -420, 1120, 380, 40); ctx.fillStyle = lin(ctx, 0, -420, 0, -40, [[0, shade(col, .1)], [1, shade(col, -.2)]]); ctx.fill();
  ctx.fillStyle = '#f2ead8'; ctx.fillRect(-560, -190, 1120, 40);
  for (let k = 0; k < 7; k++) { rrect(ctx, -500 + k * 140, -380, 110, 150, 12); ctx.fillStyle = '#2a3a4a'; ctx.fill(); circle(ctx, -445 + k * 140, -300, 26); ctx.fillStyle = 'rgba(246,242,234,.65)'; ctx.fill(); }
  rrect(ctx, 470, -380, 70, 300, 10); ctx.fillStyle = '#3a4a5a'; ctx.fill();
  for (const wx of [-360, 360]) { ctx.save(); ctx.translate(wx, -40); circle(ctx, 0, 0, 72); ctx.fillStyle = '#1a1c22'; ctx.fill(); circle(ctx, 0, 0, 34); ctx.fillStyle = '#9aa0aa'; ctx.fill();
    ctx.rotate(-t * 8); for (let k = 0; k < 5; k++) { ctx.rotate(TAU / 5); line(ctx, 0, 0, 30, 0, 6, '#5a5e66'); } ctx.restore(); }
  circle(ctx, 545, -90, 16); ctx.fillStyle = '#f6eebc'; ctx.fill();
  ctx.restore();
}

// ---- a hospital waiting area: mint walls, a row of steel chairs, the reception, an OPD door ----
function paintHospital(c) {
  const R = rng(91);
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1260, [[0, '#dcefe6'], [1, '#c8e4d8']]); c.fillRect(ST_X0, ST_Y0, ST_W, 1700); texture(c, ST_X0, ST_Y0, ST_W, 1700, .06);
  c.fillStyle = '#8ac4ae'; c.fillRect(ST_X0, 1000, ST_W, 260); c.fillStyle = '#6aa48e'; c.fillRect(ST_X0, 996, ST_W, 10);
  // OPD door (left), red-cross sign, reception (right)
  rrect(c, -300, 420, 300, 840, 6); c.fillStyle = '#a8c4d4'; c.fill(); c.lineWidth = 10; c.strokeStyle = '#6a8a9a'; c.stroke(); rrect(c, -260, 470, 220, 260, 6); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
  rrect(c, -260, 330, 220, 70, 8); c.fillStyle = '#2a56b0'; c.fill(); text(c, 'OPD', -150, 366, 44, '#ffffff', INK, 0, 'Poppins', 700);
  rrect(c, 760, 300, 360, 110, 10); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 6; c.strokeStyle = '#c0392b'; c.stroke();
  c.fillStyle = '#c0392b'; c.fillRect(800, 330, 50, 16); c.fillRect(817, 313, 16, 50); text(c, 'RECEPTION', 990, 356, 40, '#c0392b', INK, 0, 'Poppins', 700);
  rrect(c, 720, 860, 640, 400, 10); c.fillStyle = lin(c, 0, 860, 0, 1260, [[0, '#f4f6f8'], [1, '#c8ced6']]); c.fill(); rrect(c, 700, 840, 680, 30, 8); c.fillStyle = '#6a8a9a'; c.fill();
  rrect(c, 820, 740, 160, 100, 8); c.fillStyle = '#2a2e36'; c.fill();
  // clock and a health poster
  circle(c, 420, 260, 64); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#2a2a30'; c.stroke(); line(c, 420, 260, 420, 220, 6, '#2a2a30'); line(c, 420, 260, 452, 270, 6, '#2a2a30');
  rrect(c, 200, 420, 180, 240, 6); c.fillStyle = '#f6f2e6'; c.fill(); c.fillStyle = '#3a9a4a'; c.fillRect(200, 420, 180, 50); for (let k = 0; k < 5; k++) { c.fillStyle = 'rgba(60,60,70,.35)'; c.fillRect(220, 500 + k * 30, 140, 10); }
  // a row of joined steel chairs against the wall
  for (let k = 0; k < 4; k++) { const cx = 100 + k * 130; rrect(c, cx - 55, 900, 110, 130, 14); c.fillStyle = lin(c, cx - 55, 0, cx + 55, 0, [[0, '#d8dce4'], [1, '#8a9098']]); c.fill(); rrect(c, cx - 58, 1030, 116, 30, 8); c.fillStyle = '#b8bcc4'; c.fill(); }
  c.fillStyle = '#6a6e76'; c.fillRect(40, 1060, 530, 14); c.fillRect(60, 1060, 12, 190); c.fillRect(540, 1060, 12, 190);
  c.fillStyle = lin(c, 0, 1260, 0, 2400, [[0, '#d8dad6'], [1, '#eceeea']]); c.fillRect(ST_X0, 1260, ST_W, 1200);
  for (let k = 0; k < 400; k++) { c.fillStyle = `rgba(90,90,90,${.1 + R() * .15})`; c.fillRect(ST_X0 + R() * ST_W, 1260 + Math.pow(R(), 1.3) * 1140, 4, 3); }
  for (let i = -16; i <= 16; i++) line(c, 540 + i * 90, 1260, 540 + i * 320, 2400, 2, 'rgba(90,90,90,.15)');
  c.fillStyle = lin(c, 0, 1260, 0, 1330, [[0, 'rgba(20,40,30,.3)'], [1, 'rgba(20,40,30,0)']]); c.fillRect(ST_X0, 1260, ST_W, 70);
}

// ---- an office meeting: a host on an office chair behind a desk, a guest on a visitor chair across it ----
// The desk front hides the host's legs; the guest sits side-on (PROFILE_SIT). This is the layout the user approved
// after the "awkward sitting" feedback: never perch people on desks or splay seated legs over a visible chair.
function officeChair(ctx, x, seatY, s, backSide) { // backSide: 0 = backrest behind (facing us), 1 = backrest on the right (facing left)
  ctx.save(); ctx.translate(x, seatY); ctx.scale(s, s);
  const dark = '#2a2e38', mid = '#3c424e';
  if (backSide === 0) { rrect(ctx, -95, -210, 190, 200, 30); ctx.fillStyle = lin(ctx, -95, 0, 95, 0, [[0, mid], [1, dark]]); ctx.fill(); rrect(ctx, -60, -258, 120, 44, 16); ctx.fill(); }
  else { ctx.save(); ctx.translate(80, 0); ctx.rotate(.12); rrect(ctx, -22, -240, 44, 240, 18); ctx.fillStyle = lin(ctx, -22, 0, 22, 0, [[0, mid], [1, dark]]); ctx.fill(); ctx.restore(); }
  rrect(ctx, -100, -12, 200, 34, 14); ctx.fillStyle = lin(ctx, 0, -12, 0, 22, [[0, mid], [1, dark]]); ctx.fill();
  ctx.fillStyle = '#9aa0aa'; ctx.fillRect(-8, 22, 16, 120); rrect(ctx, -22, 70, 44, 22, 8); ctx.fillStyle = dark; ctx.fill();
  for (const [ex, ey] of [[-110, 168], [-55, 176], [0, 180], [55, 176], [110, 168]]) { ctx.beginPath(); ctx.moveTo(0, 142); ctx.lineTo(ex, ey - 12); ctx.lineWidth = 12; ctx.strokeStyle = '#4a505a'; ctx.lineCap = 'round'; ctx.stroke(); circle(ctx, ex, ey, 11); ctx.fillStyle = '#1a1c22'; ctx.fill(); }
  ctx.restore();
}
function meetingDesk(ctx, x, y, w) {
  softShadow(ctx, () => ellipse(ctx, x, y + 240, w * .55, 26), 14, 'rgba(30,30,50,.35)');
  rrect(ctx, x - w / 2 + 20, y + 26, w - 40, 210, 6); ctx.fillStyle = lin(ctx, x - w / 2, 0, x + w / 2, 0, [[0, '#f2f4f8'], [1, '#c9ced6']]); ctx.fill();
  ctx.fillStyle = THEME.navy; ctx.fillRect(x - w / 2 + 20, y + 26, w - 40, 10);
  rrect(ctx, x - w / 2, y - 6, w, 34, 8); ctx.fillStyle = lin(ctx, 0, y - 6, 0, y + 28, [[0, '#b88a5a'], [1, '#7a5432']]); ctx.fill();
  rrect(ctx, x - w / 2 + 60, y - 170, 220, 150, 10); ctx.fillStyle = lin(ctx, 0, y - 170, 0, y - 20, [[0, '#4a4e58'], [1, '#2a2e36']]); ctx.fill(); ctx.fillStyle = '#2a2e36'; ctx.fillRect(x - w / 2 + 160, y - 24, 22, 20);
  if (hasBrand()) { rrect(ctx, x + w / 2 - 170, y - 50, 140, 46, 8); ctx.fillStyle = '#ffffff'; ctx.fill(); drawLogo(ctx, x + w / 2 - 100, y - 27, 110, false); }
  else { rrect(ctx, x + w / 2 - 150, y - 34, 110, 28, 6); ctx.fillStyle = '#e8e4da'; ctx.fill(); rrect(ctx, x + w / 2 - 140, y - 48, 90, 16, 4); ctx.fillStyle = '#f6f2e6'; ctx.fill(); }   // a stack of files
  rrect(ctx, x + 40, y - 46, 36, 42, 6); ctx.fillStyle = '#3a3e48'; ctx.fill(); for (const [px, col] of [[48, '#d0202a'], [58, '#2a56b0'], [68, '#2f9a4a']]) line(ctx, x + px, y - 46, x + px - 4, y - 80, 4, col);
}
// a plain office room (roomBG); sign: true hangs officeWall() (brand sign or a framed print)
function officeRoom(ctx, cam, t, sign = true) {
  roomBG(ctx, cam, t, { wall: '#e6ecf6', floor: '#cfd6e2', curtain: THEME.navy, photo: false, winX: 900, winY: 470, tube: [540, 235], tubeOn: true });
  if (sign) officeWall(ctx, cam);
}
// o.host / o.guest: character presets; o.hostPose / o.guestPose: extra drawStick options (arms, face, …);
// o.screen: {rowState, title, rows, fixedText} shows a wall screen above (no wall sign then); omit it for a plain room
function meetingScene(ctx, cam, t, o = {}) {
  officeRoom(ctx, cam, t, !o.screen); applyCam(ctx, cam, 1);
  if (o.screen) wallScreen(ctx, 590, 760, 700, 380, t, o.screen.rowState || 0, o.screen);
  const es = 470, eSeat = 1400;
  officeChair(ctx, 400, eSeat, 1, 0);
  drawStick(ctx, C2(o.host || EXPERT, Object.assign({ x: 400, y: eSeat + .3 * es, s: es, shadow: false, legs: SIT.legs }, o.hostPose)));
  meetingDesk(ctx, 450, 1430, 640);
  const as = 500, aSeat = 1600;
  officeChair(ctx, 880, aSeat, .85, 1);
  drawStick(ctx, C2(o.guest || HERO, Object.assign({ x: 880, y: aSeat + .3 * as, s: as, flip: -1, shadow: false, legs: PROFILE_SIT }, o.guestPose)));
}
