// ---------- "बंद कार्ड, ज़िंदा बकाया": new places (apartment, bedroom, office, showroom, park) and the props for a grounded story ----------

// ---- people ----
const ANKIT = { cols: ['#e8762a', '#e8762a'], hat: 'none', belt: false, hair: hairCap('#2a1e1a', true) };
const SALES = { cols: ['#2a3550', '#2a3550'], hat: 'none', belt: false, hair: hairCap('#1d1a1f') };

// ---- a modern apartment: glass balcony door onto the city, a wood-slat TV wall, a grey sofa, a pendant lamp ----
function paintApartment(c, night) {
  const D = v => (night ? mix(v, '#141a36', .62) : v);
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1260, [[0, D('#e4dfd6')], [1, D('#cfc8bc')]]); c.fillRect(ST_X0, ST_Y0, ST_W, 1300);
  texture(c, ST_X0, ST_Y0, ST_W, 1300, .07);
  // the balcony door: sky, a skyline, a railing, sliding frames
  const gx0 = -220, gx1 = 520, gy0 = 150, gy1 = 1250;
  c.save(); c.beginPath(); c.rect(gx0, gy0, gx1 - gx0, gy1 - gy0); c.clip();
  c.fillStyle = night ? lin(c, 0, gy0, 0, gy1, [[0, '#0b1030'], [1, '#2a2050']]) : lin(c, 0, gy0, 0, gy1, [[0, '#7fbde8'], [1, '#e8f0f2']]); c.fillRect(gx0, gy0, gx1 - gx0, gy1 - gy0);
  const R = rng(41); let x = gx0;
  while (x < gx1) { const w = 60 + R() * 90, h = 250 + R() * 450; c.fillStyle = night ? mix('#1c2040', '#2a2a50', R()) : mix('#a8b8c8', '#c8d2dc', R()); c.fillRect(x, gy1 - 260 - h, w, h + 260);
    for (let r = 0; r < 12; r++) for (let q = 0; q < 3; q++) if (R() > .5) { c.fillStyle = night ? (R() > .4 ? '#ffd27a' : '#f2a85a') : 'rgba(255,255,255,.5)'; c.fillRect(x + 8 + q * (w - 16) / 3, gy1 - 240 - h + 20 + r * 34, 10, 16); }
    x += w + 6; }
  if (night) { circle(c, 380, 300, 34); c.fillStyle = '#fff6d6'; c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.12)'; path(c, [[gx0 + 120, gy0], [gx0 + 260, gy0], [gx0 + 60, gy1], [gx0 - 80, gy1]]); c.fill();
  c.restore();
  c.strokeStyle = D('#2a2a30'); c.lineWidth = 14; c.strokeRect(gx0, gy0, gx1 - gx0, gy1 - gy0); c.lineWidth = 10; c.beginPath(); c.moveTo((gx0 + gx1) / 2, gy0); c.lineTo((gx0 + gx1) / 2, gy1); c.stroke();
  for (let k = 0; k < 14; k++) { c.fillStyle = D('#3a3a42'); c.fillRect(gx0 + k * 54, 1000, 6, 250); } c.fillRect(gx0, 1000, gx1 - gx0, 10);
  // wood-slat feature wall with a TV and a low console
  for (let k = 0; k < 28; k++) { const sx = 600 + k * 34; c.fillStyle = D(k % 2 ? '#a8764a' : '#9a6a40'); c.fillRect(sx, ST_Y0, 30, 1300); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(sx + 28, ST_Y0, 4, 1300); }
  softShadow(c, () => c.rect(790, 640, 420, 250), 14, 'rgba(0,0,0,.45)');
  rrect(c, 780, 620, 430, 250, 8); c.fillStyle = '#121216'; c.fill(); c.fillStyle = 'rgba(255,255,255,.06)'; path(c, [[800, 630], [900, 630], [820, 860], [790, 860]]); c.fill();
  rrect(c, 700, 1080, 600, 110, 10); c.fillStyle = lin(c, 0, 1080, 0, 1190, [[0, D('#efe9df')], [1, D('#c9c2b6')]]); c.fill();
  // pendant lamp
  line(c, 760, ST_Y0, 760, 300, 4, D('#2a2a30')); path(c, [[700, 360], [820, 360], [790, 300], [730, 300]]); c.fillStyle = D('#2a2a30'); c.fill();
  if (night) { c.fillStyle = rad(c, 760, 380, 10, 600, [[0, 'rgba(255,200,120,.55)'], [1, 'rgba(255,200,120,0)']]); c.fillRect(160, 0, 1200, 1000); }
  // floor: oak planks in perspective, a rug
  c.fillStyle = lin(c, 0, 1250, 0, 2400, [[0, D('#c9a27a')], [1, D('#e2c29a')]]); c.fillRect(ST_X0, 1250, ST_W, 1200);
  for (let i = -16; i <= 16; i++) line(c, 540 + i * 60, 1250, 540 + i * 240, 2400, 2, D('rgba(110,70,40,.35)'));
  for (let j = 0; j < 30; j++) { c.fillStyle = D('rgba(110,70,40,.2)'); const yy = 1250 + Math.pow(R(), 1.4) * 1100; c.fillRect(ST_X0 + R() * ST_W, yy, 160, 2); }
  texture(c, ST_X0, 1250, ST_W, 1200, .1);
  c.fillStyle = lin(c, 0, 1250, 0, 1320, [[0, 'rgba(40,20,10,.35)'], [1, 'rgba(40,20,10,0)']]); c.fillRect(ST_X0, 1250, ST_W, 70);
  path(c, [[180, 1420], [900, 1420], [1080, 1780], [0, 1780]]); c.fillStyle = D('#7a8aa0'); c.fill(); path(c, [[210, 1440], [870, 1440], [1030, 1760], [50, 1760]]); c.strokeStyle = D('rgba(255,255,255,.35)'); c.lineWidth = 4; c.stroke();
  // a grey sofa against the glass, a monstera
  softShadow(c, () => c.rect(-160, 1300, 620, 40), 14, 'rgba(0,0,0,.35)');
  rrect(c, -180, 1060, 640, 170, 30); c.fillStyle = lin(c, 0, 1060, 0, 1230, [[0, D('#8a8e96')], [1, D('#6a6e76')]]); c.fill();
  rrect(c, -180, 1200, 640, 120, 24); c.fillStyle = lin(c, 0, 1200, 0, 1320, [[0, D('#9aa0a8')], [1, D('#6a6e76')]]); c.fill();
  rrect(c, 60, 1110, 130, 110, 24); c.fillStyle = D('#e8a03a'); c.fill();
  rrect(c, 560, 1180, 100, 130, 12); c.fillStyle = D('#e9e4da'); c.fill();
  for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * .38, d = 130 + R() * 60; c.save(); c.translate(610 + Math.cos(a) * d * .6, 1180 + Math.sin(a) * d); c.rotate(a + Math.PI / 2); ellipse(c, 0, 0, 34, 56); c.fillStyle = D(mix('#2f7a3a', '#3f9a4a', R())); c.fill(); c.restore(); }
}
function dustbin(ctx, x, y, s, lid = 0, glow = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (glow > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, 0, -180, 10, 320, [[0, `rgba(140,255,170,${.55 * glow})`], [1, 'rgba(120,80,255,0)']]); ctx.fillRect(-340, -500, 680, 600); ctx.restore(); }
  softShadow(ctx, () => ellipse(ctx, 0, 4, 90, 16), 8, 'rgba(0,0,0,.4)');
  path(ctx, [[-70, -160], [70, -160], [60, 0], [-60, 0]]); ctx.fillStyle = lin(ctx, -70, 0, 70, 0, [[0, '#c9ced6'], [.4, '#f2f4f8'], [1, '#8a9098']]); ctx.fill();
  rrect(ctx, -20, -20, 40, 14, 4); ctx.fillStyle = '#5a5e66'; ctx.fill();
  ctx.save(); ctx.translate(-74, -164); ctx.rotate(-lid * 1.1); ellipse(ctx, 74, 0, 76, 14); ctx.fillStyle = lin(ctx, 0, -14, 0, 14, [[0, '#f2f4f8'], [1, '#9aa0a8']]); ctx.fill(); ctx.restore();
  ctx.restore();
}
// ---- the bedroom at night: moonlight through blinds ----
function paintBedroom(c) {
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1300, [[0, '#1c2048'], [1, '#2a2a58']]); c.fillRect(ST_X0, ST_Y0, ST_W, 1320); texture(c, ST_X0, ST_Y0, ST_W, 1320, .12);
  const wx0 = 620, wx1 = 1000, wy0 = 330, wy1 = 900;
  c.fillStyle = '#0a0e28'; c.fillRect(wx0, wy0, wx1 - wx0, wy1 - wy0); circle(c, 880, 430, 34); c.fillStyle = '#fff6d6'; c.fill();
  for (let k = 0; k < 16; k++) { c.fillStyle = '#c8cce0'; c.fillRect(wx0, wy0 + k * 36, wx1 - wx0, 20); }
  c.strokeStyle = '#3a3a58'; c.lineWidth = 12; c.strokeRect(wx0, wy0, wx1 - wx0, wy1 - wy0);
  c.save(); c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 9; k++) { path(c, [[wx0 - 10, wy0 + k * 64], [wx1, wy0 + k * 64 + 20], [wx1 - 420, 1250 + k * 70], [wx0 - 560, 1250 + k * 56]]); c.fillStyle = 'rgba(150,170,255,.05)'; c.fill(); } c.restore();
  // posters
  for (const [px, py, col] of [[180, 460, '#e8762a'], [380, 520, '#2a9ad8']]) { rrect(c, px - 70, py - 100, 140, 200, 6); c.fillStyle = col; c.globalAlpha = .55; c.fill(); c.globalAlpha = 1; }
  // floor, the bed (side on), a bedside table
  c.fillStyle = lin(c, 0, 1300, 0, 2400, [[0, '#2a2440'], [1, '#3a3050']]); c.fillRect(ST_X0, 1300, ST_W, 1100); texture(c, ST_X0, 1300, ST_W, 1100, .12);
  rrect(c, -120, 1080, 60, 420, 10); c.fillStyle = '#3a2a3a'; c.fill();
  rrect(c, -100, 1300, 900, 150, 16); c.fillStyle = '#2a2030'; c.fill();
  rrect(c, -90, 1240, 880, 90, 30); c.fillStyle = lin(c, 0, 1240, 0, 1330, [[0, '#4a5aa8'], [1, '#2a3a78']]); c.fill();
  rrect(c, -60, 1190, 220, 70, 30); c.fillStyle = '#d8d8f0'; c.fill();
  rrect(c, 860, 1250, 160, 200, 10); c.fillStyle = '#3a2a3a'; c.fill();
}
// ---- an open office ----
function paintOffice(c) {
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1260, [[0, '#e9edf2'], [1, '#d5dbe2']]); c.fillRect(ST_X0, ST_Y0, ST_W, 1300);
  for (let k = 0; k < 8; k++) { const x = -500 + k * 300; c.fillStyle = lin(c, 0, 220, 0, 980, [[0, '#9ccbea'], [1, '#e6f0f4']]); c.fillRect(x, 220, 270, 760); c.fillStyle = 'rgba(170,190,210,.8)'; c.fillRect(x + 20, 640, 60, 340); c.fillRect(x + 150, 560, 90, 420); c.strokeStyle = '#6a7480'; c.lineWidth = 10; c.strokeRect(x, 220, 270, 760); }
  for (let x = -500; x < 1700; x += 340) { rrect(c, x, 60, 240, 30, 6); c.fillStyle = '#ffffff'; c.fill(); c.fillStyle = rad(c, x + 120, 75, 10, 300, [[0, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(x - 200, 0, 640, 400); }
  // rows of desks and coworkers in the back, soft
  for (let k = 0; k < 7; k++) { const x = -400 + k * 300; rrect(c, x, 1040, 250, 26, 4); c.fillStyle = '#c9b49a'; c.fill(); rrect(c, x + 70, 930, 110, 80, 6); c.fillStyle = '#2a2e36'; c.fill(); circle(c, x + 125, 900, 34); c.fillStyle = 'rgba(150,160,175,.9)'; c.fill(); rrect(c, x + 90, 930, 70, 90, 20); c.fill(); }
  c.fillStyle = 'rgba(200,214,226,.65)'; c.fillRect(ST_X0, 1080, ST_W, 180); c.fillStyle = '#9aa8b6'; c.fillRect(ST_X0, 1076, ST_W, 8);
  c.fillStyle = lin(c, 0, 1260, 0, 2400, [[0, '#8a96a6'], [1, '#a8b4c2']]); c.fillRect(ST_X0, 1260, ST_W, 1200); texture(c, ST_X0, 1260, ST_W, 1200, .12);
  c.fillStyle = lin(c, 0, 1260, 0, 1320, [[0, 'rgba(30,40,60,.3)'], [1, 'rgba(30,40,60,0)']]); c.fillRect(ST_X0, 1260, ST_W, 60);
}
function officeDesk(ctx, x, y) { // Ankit's desk, front panel and a monitor seen from the side
  rrect(ctx, x - 300, y, 600, 30, 6); ctx.fillStyle = lin(ctx, 0, y, 0, y + 30, [[0, '#d9c2a2'], [1, '#a8906e']]); ctx.fill();
  rrect(ctx, x - 280, y + 26, 560, 200, 6); ctx.fillStyle = lin(ctx, x - 280, 0, x + 280, 0, [[0, '#e9edf2'], [1, '#bcc4ce']]); ctx.fill();
  rrect(ctx, x + 60, y - 230, 300, 200, 10); ctx.fillStyle = '#1e2026'; ctx.fill(); rrect(ctx, x + 72, y - 218, 276, 176, 6); ctx.fillStyle = lin(ctx, 0, y - 218, 0, y - 42, [[0, '#3a6ad8'], [1, '#1a3a8a']]); ctx.fill();
  for (let k = 0; k < 5; k++) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(x + 90, y - 196 + k * 28, 120 + (k * 37) % 100, 8); }
  ctx.fillStyle = '#2a2e36'; ctx.fillRect(x + 196, y - 30, 28, 30);
}
// ---- a car showroom with a red hatchback ----
const CAR = { x: 600, y: 1440, s: 1.25 };
function drawCar(c, x, y, s, col = '#d8262e', dark = '#8a1018') {
  c.save(); c.translate(x, y); c.scale(s, s);
  softShadow(c, () => ellipse(c, 0, 8, 330, 34), 14, 'rgba(0,0,0,.45)');
  c.beginPath(); c.moveTo(-320, -40); c.quadraticCurveTo(-330, -120, -250, -130); c.lineTo(-150, -140); c.quadraticCurveTo(-80, -250, 40, -250); c.lineTo(150, -250); c.quadraticCurveTo(230, -240, 270, -140); c.quadraticCurveTo(330, -130, 330, -60); c.lineTo(330, -30); c.lineTo(-320, -30); c.closePath();
  c.fillStyle = lin(c, 0, -250, 0, -30, [[0, col], [.6, col], [1, dark]]); c.fill();
  c.beginPath(); c.moveTo(-120, -145); c.quadraticCurveTo(-60, -230, 40, -232); c.lineTo(140, -232); c.quadraticCurveTo(210, -222, 245, -145); c.closePath(); c.fillStyle = lin(c, 0, -232, 0, -145, [[0, '#cfe6f6'], [1, '#6a8aa8']]); c.fill();
  c.fillStyle = col; c.fillRect(48, -232, 14, 88);
  c.fillStyle = 'rgba(255,255,255,.35)'; path(c, [[-80, -150], [-30, -215], [0, -215], [-50, -150]]); c.fill();
  c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-300, -110, 600, 8);
  for (const wx of [-190, 200]) { circle(c, wx, -30, 62); c.fillStyle = '#1a1a1e'; c.fill(); circle(c, wx, -30, 30); c.fillStyle = lin(c, wx - 30, 0, wx + 30, 0, [[0, '#e9ecf0'], [1, '#8a9098']]); c.fill(); }
  ellipse(c, 318, -90, 14, 20); c.fillStyle = '#fff6c0'; c.fill(); ellipse(c, -312, -90, 10, 18); c.fillStyle = '#e84a3a'; c.fill();
  c.restore();
}
function paintShowroom(c) {
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1260, [[0, '#f4f6f8'], [1, '#e2e6ea']]); c.fillRect(ST_X0, ST_Y0, ST_W, 1300);
  for (let k = 0; k < 6; k++) { const x = -420 + k * 380; c.fillStyle = lin(c, 0, 160, 0, 1240, [[0, '#a8d4ee'], [1, '#e8f4f6']]); c.fillRect(x, 160, 350, 1080); c.fillStyle = 'rgba(90,150,90,.5)'; circle(c, x + 120, 980, 120); c.fill(); circle(c, x + 250, 1020, 90); c.fill(); c.strokeStyle = '#c9ced6'; c.lineWidth = 14; c.strokeRect(x, 160, 350, 1080); }
  for (const [bx, label] of [[150, 'NEW'], [930, 'ऑफ़र']]) { rrect(c, bx - 90, 220, 180, 420, 10); c.fillStyle = '#d8262e'; c.fill(); text(c, label, bx, 420, 54, '#ffffff', INK, 0, 'Poppins', 700); }
  for (let x = -400; x < 1600; x += 320) { c.fillStyle = rad(c, x, 60, 10, 380, [[0, 'rgba(255,250,230,.5)'], [1, 'rgba(255,250,230,0)']]); c.fillRect(x - 380, 0, 760, 600); circle(c, x, 50, 18); c.fillStyle = '#ffffff'; c.fill(); }
  c.fillStyle = lin(c, 0, 1240, 0, 2400, [[0, '#cfd4da'], [1, '#eef0f2']]); c.fillRect(ST_X0, 1240, ST_W, 1200);
  for (let j = 0; j < 8; j++) { const y = 1240 + Math.pow(j / 7, 1.6) * 1000; c.fillStyle = 'rgba(120,130,140,.25)'; c.fillRect(ST_X0, y, ST_W, 2); }
  c.save(); c.globalAlpha = .25; c.translate(0, 2 * CAR.y + 30); c.scale(1, -1); drawCar(c, CAR.x, CAR.y, CAR.s); c.restore();       // its reflection on the polished floor
  drawCar(c, CAR.x, CAR.y, CAR.s);
  ellipse(c, CAR.x, CAR.y + 60, 520, 60); c.fillStyle = 'rgba(255,255,255,.18)'; c.fill();
}
const WINDSCREEN = [CAR.x + CAR.s * 90, CAR.y - CAR.s * 190];
// ---- a sunny park ----
function paintPark(c) {
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1200, [[0, '#5aa8e6'], [1, '#d8eef8']]); c.fillRect(ST_X0, ST_Y0, ST_W, ST_H);
  for (const [cx, cy, s] of [[-100, 200, 1.2], [700, 140, 1]]) for (let k = 0; k < 6; k++) { ellipse(c, cx + (k - 2.5) * 55 * s, cy + Math.sin(k) * 14, 70 * s, 28 * s); c.fillStyle = 'rgba(255,255,255,.92)'; c.fill(); }
  const R = rng(55);
  for (let i = 0; i < 6; i++) { const tx = -500 + i * 380 + R() * 80, ty = 760 + R() * 120; c.fillStyle = '#6a4a2a'; c.fillRect(tx - 14, ty, 28, 500); for (let k = 0; k < 40; k++) { const a = R() * TAU, d = Math.sqrt(R()) * 170; circle(c, tx + Math.cos(a) * d * 1.2, ty - 80 + Math.sin(a) * d * .7, 30 + R() * 22); c.fillStyle = mix('#3f8a3a', '#5aa84a', R()); c.fill(); } }
  c.fillStyle = lin(c, 0, 1150, 0, 2400, [[0, '#7cc05a'], [1, '#5aa840']]); c.fillRect(ST_X0, 1150, ST_W, 1300); texture(c, ST_X0, 1150, ST_W, 1300, .15);
  for (let i = 0; i < 400; i++) { const gx = ST_X0 + R() * ST_W, gy = 1170 + R() * 1200; line(c, gx, gy, gx + (R() - .5) * 6, gy - 10 - R() * 10, 2, 'rgba(40,90,30,.45)'); }
  path(c, [[440, 1150], [640, 1150], [1000, 2400], [80, 2400]]); c.fillStyle = '#d9c8a0'; c.fill();
  drawCar(c, 780, 1520, 1.0, '#2f6fd0', '#1a3a8a');
}
function gravestone(ctx, x, y, s, a = 1) {
  if (a <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(s * backOut(clamp(a)), s * backOut(clamp(a)));
  softShadow(ctx, () => ellipse(ctx, 0, 4, 110, 18), 8, 'rgba(0,0,0,.35)');
  ctx.beginPath(); ctx.moveTo(-80, 0); ctx.lineTo(-80, -150); ctx.arc(0, -150, 80, Math.PI, 0); ctx.lineTo(80, 0); ctx.closePath(); ctx.fillStyle = lin(ctx, -80, 0, 80, 0, [[0, '#b8bcc4'], [1, '#7a808a']]); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#4a4e58'; ctx.stroke();
  text(ctx, 'RIP', 0, -170, 44, '#3a3e48', INK, 0, 'Poppins', 700);
  rrect(ctx, -42, -120, 84, 54, 8); ctx.fillStyle = '#5a5ec8'; ctx.fill(); ctx.fillStyle = '#e8c04a'; ctx.fillRect(-30, -106, 18, 14);
  text(ctx, 'Credit Card', 0, -40, 22, '#3a3e48', INK, 0, 'Poppins', 700);
  for (let k = 0; k < 7; k++) { circle(ctx, -70 + k * 22, -2, 12); ctx.fillStyle = k % 2 ? '#ffb43a' : '#ff8a1a'; ctx.fill(); }
  ctx.restore();
}

// ---- the ghost card ----
function ghostCard(ctx, x, y, s, t, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0) return;
  const bob = Math.sin(t * 2.6) * 14, tilt = Math.sin(t * 1.7) * .08, dis = clamp(o.dissolve || 0);
  ctx.save(); ctx.translate(x, y + bob); ctx.rotate(tilt); ctx.scale(s * (1 - dis * .6), s * (1 - dis * .6)); ctx.globalAlpha = a * (1 - dis);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, 0, 0, 20, 330, [[0, 'rgba(120,255,170,.45)'], [.5, 'rgba(140,90,255,.18)'], [1, 'rgba(140,90,255,0)']]); ctx.fillRect(-360, -360, 720, 720); ctx.restore();
  // a sheet-ghost tail waving under the card
  ctx.beginPath(); ctx.moveTo(-170, 60); for (let i = 0; i <= 8; i++) { const u = i / 8, xx = -170 + u * 340, yy = 170 + Math.sin(t * 6 + u * 8) * 18 + (i % 2 ? -24 : 0); ctx.lineTo(xx, yy); } ctx.lineTo(170, 60); ctx.closePath();
  ctx.fillStyle = 'rgba(210,230,255,.75)'; ctx.fill();
  // the card itself, a gradient body with a chip, a stitched scar where the scissors went through
  rrect(ctx, -180, -112, 360, 224, 26); ctx.fillStyle = lin(ctx, -180, -112, 180, 112, [[0, '#5a4ad8'], [1, '#2a1a78']]); ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
  rrect(ctx, -140, -70, 64, 48, 8); ctx.fillStyle = lin(ctx, -140, -70, -76, -22, [[0, '#f6d27a'], [1, '#b8841c']]); ctx.fill();
  text(ctx, '••••  4471', 40, 70, 30, 'rgba(255,255,255,.85)', INK, 0, 'Poppins', 700);
  ctx.beginPath(); for (let i = 0; i <= 10; i++) { const xx = -180 + i * 36, yy = -10 + (i % 2 ? 14 : -14); i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.lineWidth = 6; ctx.strokeStyle = '#121216'; ctx.stroke();
  for (let i = 0; i < 10; i++) { const xx = -162 + i * 36; line(ctx, xx, -24, xx + 4, 6, 4, '#f2f2f2'); }
  // eyes and a cheeky grin
  for (const ex of [-36, 64]) { ellipse(ctx, ex, -40, 26, 32); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); const lk = o.look || [0, 0]; circle(ctx, ex + lk[0] * 10, -36 + lk[1] * 10, 11); ctx.fillStyle = '#121216'; ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(-30, 30); ctx.quadraticCurveTo(14, 70, 70, 26); ctx.quadraticCurveTo(14, 48, -30, 30); ctx.fillStyle = '#121216'; ctx.fill();
  if (o.amount) { rrect(ctx, -120, 120, 240, 64, 32); ctx.fillStyle = '#e0302a'; ctx.fill(); text(ctx, o.amount, 0, 153, 38, '#ffffff', INK, 0, 'Poppins', 700); }
  if (o.open) { ctx.save(); ctx.globalAlpha = clamp(o.open); ctx.rotate(-.15); rrect(ctx, -190, -40, 380, 80, 12); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = '#d0202a'; ctx.stroke(); text(ctx, 'ACCOUNT: OPEN', 0, 2, 40, '#d0202a', INK, 0, 'Poppins', 700); ctx.restore(); }
  ctx.restore();
  if (dis > 0) { const R = rng(9); for (let i = 0; i < 40; i++) { const ang = R() * TAU, d = dis * (150 + R() * 300) * s; circle(ctx, x + Math.cos(ang) * d, y + Math.sin(ang) * d - dis * 120, 4 + R() * 6); ctx.fillStyle = `rgba(170,190,255,${(1 - dis) * .8})`; ctx.fill(); } }
}
function scissors(ctx, x, y, s, open) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (const sg of [-1, 1]) { ctx.save(); ctx.rotate(sg * open * .35); path(ctx, [[0, -4], [150, -12 * sg], [150, -2 * sg], [0, 6]]); ctx.fillStyle = lin(ctx, 0, -10, 0, 10, [[0, '#f2f4f8'], [1, '#9aa0a8']]); ctx.fill(); ctx.beginPath(); ctx.ellipse(-50, 22 * sg, 34, 22, 0, 0, TAU); ctx.lineWidth = 12; ctx.strokeStyle = '#e8762a'; ctx.stroke(); ctx.restore(); }
  circle(ctx, 0, 0, 7); ctx.fillStyle = '#5a5e66'; ctx.fill(); ctx.restore();
}
function cardHalf(ctx, x, y, s, rot, side) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.beginPath(); if (side < 0) { ctx.moveTo(-90, -56); ctx.lineTo(0, -56); for (let i = 0; i <= 4; i++) ctx.lineTo(i % 2 ? 10 : -6, -56 + i * 28); ctx.lineTo(-90, 56); } else { ctx.moveTo(90, -56); ctx.lineTo(4, -56); for (let i = 0; i <= 4; i++) ctx.lineTo(i % 2 ? 14 : -2, -56 + i * 28); ctx.lineTo(90, 56); }
  ctx.closePath(); ctx.fillStyle = lin(ctx, -90, -56, 90, 56, [[0, '#5a4ad8'], [1, '#2a1a78']]); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  if (side < 0) { rrect(ctx, -72, -36, 34, 26, 4); ctx.fillStyle = '#e8c04a'; ctx.fill(); }
  ctx.restore();
}
function phoneScreen(ctx, x, y, s, a, t, msg) { // a big phone with an SMS
  if (a <= 0) return; ctx.save(); ctx.translate(x, y); const k = backOut(clamp(a)); ctx.scale(s * k, s * k);
  softShadow(ctx, () => rrect(ctx, -190 + 8, -360 + 14, 380, 720, 44), 20, 'rgba(0,0,0,.5)');
  rrect(ctx, -190, -360, 380, 720, 44); ctx.fillStyle = '#121216'; ctx.fill(); rrect(ctx, -172, -340, 344, 680, 30); ctx.fillStyle = lin(ctx, 0, -340, 0, 340, [[0, '#1c2a4a'], [1, '#0e1428']]); ctx.fill();
  text(ctx, '2:47 AM', 0, -280, 34, 'rgba(255,255,255,.8)', INK, 0, 'Poppins', 700);
  rrect(ctx, -150, -150, 300, 190, 24); ctx.fillStyle = '#f2f4f8'; ctx.fill(); text(ctx, 'BANK', -120, -112, 24, '#5a5e66', INK, 0, 'Poppins', 700, 'left');
  text(ctx, msg[0], -120, -60, 30, '#d0202a', INK, 0, 'Poppins', 700, 'left'); text(ctx, msg[1], -120, -14, 30, '#121216', INK, 0, 'Poppins', 700, 'left');
  ctx.restore();
}
function darkMask(ctx, alpha, holes) { // darkness with torch beams cut out of it
  if (alpha <= 0) return; const L = darkMask.L || (darkMask.L = (() => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return cv; })()), c = L.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); c.fillStyle = `rgba(4,6,20,${alpha})`; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'destination-out';
  holes.forEach(h => { if (h.cone) { const [x0, y0] = h.from, [x1, y1] = h.to, ang = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0); c.save(); c.translate(x0, y0); c.rotate(ang);
      const g = c.createLinearGradient(0, 0, len, 0); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(1, 'rgba(0,0,0,.7)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, -12); c.lineTo(len, -h.w); c.lineTo(len, h.w); c.lineTo(0, 12); c.closePath(); c.fill(); c.restore();
      c.fillStyle = (() => { const g2 = c.createRadialGradient(x1, y1, 10, x1, y1, h.w * 1.3); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); return g2; })(); c.fillRect(x1 - h.w * 1.4, y1 - h.w * 1.4, h.w * 2.8, h.w * 2.8); }
    else { const g = c.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(h.x - h.r, h.y - h.r, h.r * 2, h.r * 2); } });
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(L, 0, 0); ctx.restore();
}
function torchProp(c, k, h) { if (k === 'R') { c.save(); c.translate(h[0], h[1]); c.rotate(-.6); rrect(c, -.02, -.12, .04, .14, .01); c.fillStyle = '#2a2a30'; c.fill(); rrect(c, -.03, -.15, .06, .04, .01); c.fillStyle = '#c9ced6'; c.fill(); c.restore(); } }
function closureLetter(ctx, x, y, s, a, t, stamped) {
  if (a <= 0) return; ctx.save(); ctx.translate(x, y + Math.sin(t * 2) * 8); const k = backOut(clamp(a)); ctx.scale(s * k, s * k); ctx.rotate(-.05);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, 0, 0, 20, 380, [[0, 'rgba(255,230,140,.6)'], [1, 'rgba(255,230,140,0)']]); ctx.fillRect(-400, -400, 800, 800); ctx.restore();
  softShadow(ctx, () => ctx.rect(-170 + 6, -230 + 10, 340, 460), 12, 'rgba(0,0,0,.35)');
  ctx.fillStyle = '#fffdf6'; ctx.fillRect(-170, -230, 340, 460); ctx.fillStyle = THEME.navy; ctx.fillRect(-170, -230, 340, 70);
  text(ctx, 'CARD CLOSURE', 0, -195, 32, '#ffffff', INK, 0, 'Poppins', 700);
  for (let k2 = 0; k2 < 7; k2++) { ctx.fillStyle = 'rgba(40,40,60,.3)'; ctx.fillRect(-130, -120 + k2 * 34, 260 - (k2 % 3) * 40, 8); }
  if (stamped) rubberStamp(ctx, 0, 140, .8, 'CONFIRMED', '#2f9a4a', stamped);
  ctx.restore();
}

// ---- grounded props ----
function notifStack(ctx, x, y, n, amount, a, t) { // bank notifications piling up over the phone, the due growing
  if (a <= 0) return; ctx.save(); ctx.translate(x, y);
  for (let i = 0; i < n; i++) { const k = backOut(clamp(a * n - i)); if (k <= 0) continue; ctx.save(); ctx.translate((i % 2 ? 8 : -8), -i * 92); ctx.scale(k, k);
    softShadow(ctx, () => rrect(ctx, -230 + 4, -38 + 6, 460, 76, 18), 6, 'rgba(0,0,0,.3)'); rrect(ctx, -230, -38, 460, 76, 18); ctx.fillStyle = '#ffffff'; ctx.fill();
    circle(ctx, -190, 0, 20); ctx.fillStyle = '#d0202a'; ctx.fill(); text(ctx, '!', -190, 2, 26, '#ffffff', INK, 0, 'Poppins', 700);
    text(ctx, ['Annual fee due', 'Interest charged', 'Late fee added', 'Payment overdue'][i % 4], -158, 0, 28, '#24283a', INK, 0, 'Poppins', 700, 'left'); ctx.restore(); }
  if (amount) { rrect(ctx, -120, 60, 240, 72, 36); ctx.fillStyle = '#d0202a'; ctx.fill(); text(ctx, amount, 0, 97, 42, '#ffffff', INK, 0, 'Poppins', 700); }
  ctx.restore();
}
function deskPhone(ctx, x, y, s, buzz, t) { ctx.save(); ctx.translate(x + (buzz ? Math.sin(t * 60) * 3 : 0), y); ctx.scale(s, s); rrect(ctx, -40, -76, 80, 152, 14); ctx.fillStyle = '#121216'; ctx.fill(); rrect(ctx, -34, -68, 68, 136, 10); ctx.fillStyle = buzz ? '#2a5ad8' : '#1c2030'; ctx.fill(); ctx.restore(); }
// a big wall screen showing a report: o.title (top right), o.rows [[name, status, hot]], rowState 0 plain, 1 the hot row flashes red, 2 it turns green with o.fixedText
function wallScreen(ctx, x, y, w, h, t, rowState, o = {}) {
  const rows = o.rows || [['Savings Account', 'Active', 0], ['Bike Loan', 'Closed', 0], ['Credit Card ••4471', '₹6,200 Overdue', 1]];
  softShadow(ctx, () => rrect(ctx, x - w / 2 + 10, y - h / 2 + 16, w, h, 18), 18, 'rgba(0,0,0,.4)');
  rrect(ctx, x - w / 2 - 14, y - h / 2 - 14, w + 28, h + 28, 22); ctx.fillStyle = '#1e2026'; ctx.fill();
  ctx.save(); rrect(ctx, x - w / 2, y - h / 2, w, h, 10); ctx.clip(); ctx.fillStyle = '#f4f5fb'; ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - w / 2, y - h / 2, w, 80); ctx.fillStyle = THEME.navy; ctx.fillRect(x - w / 2, y - h / 2 + 78, w, 4);
  if (hasBrand()) drawLogo(ctx, x - w / 2 + 24, y - h / 2 + 40, 170, false, 'left'); else text(ctx, o.header || 'Credit Report', x - w / 2 + 30, y - h / 2 + 40, 30, THEME.navy, INK, 0, 'Poppins', 700, 'left');
  if (o.title) text(ctx, o.title, x + w / 2 - 24, y - h / 2 + 40, 24, THEME.navy, INK, 0, 'Poppins', 700, 'right');
  rows.forEach(([nm, st, hot], i) => { const ry = y - h / 2 + 140 + i * 90;
    if (hot && rowState === 1) { ctx.fillStyle = `rgba(224,57,47,${.15 + .1 * Math.abs(Math.sin(t * 6))})`; ctx.fillRect(x - w / 2 + 16, ry - 36, w - 32, 72); ctx.lineWidth = 5; ctx.strokeStyle = '#e0392f'; ctx.strokeRect(x - w / 2 + 16, ry - 36, w - 32, 72); }
    if (hot && rowState > 1) { ctx.fillStyle = 'rgba(114,190,68,.18)'; ctx.fillRect(x - w / 2 + 16, ry - 36, w - 32, 72); }
    const label = hot && rowState > 1 ? (o.fixedText || 'Closed ✓') : st;
    text(ctx, nm, x - w / 2 + 40, ry, 30, '#24283a', INK, 0, 'Poppins', 700, 'left'); text(ctx, label, x + w / 2 - 40, ry, 28, hot ? (rowState > 1 ? '#3f8a2a' : '#d0202a') : '#3f8a2a', INK, 0, 'Poppins', 700, 'right'); });
  ctx.restore();
}
function cutVsOpen(ctx, x, y, s, a, t, openStamp) { // what Ankit saw vs what the bank saw
  if (a <= 0) return; ctx.save(); ctx.translate(x, y); const k = backOut(clamp(a)); ctx.scale(s * k, s * k);
  for (const [sx, title, col] of [[-230, 'अंकित की नज़र में', '#e8762a'], [230, 'बैंक की नज़र में', THEME.navy]]) { softShadow(ctx, () => rrect(ctx, sx - 200 + 6, -260 + 12, 400, 520, 30), 14, 'rgba(0,0,0,.35)');
    rrect(ctx, sx - 200, -260, 400, 520, 30); ctx.fillStyle = '#ffffff'; ctx.fill(); rrect(ctx, sx - 200, -260, 400, 90, [30, 30, 0, 0]); ctx.fillStyle = col; ctx.fill(); text(ctx, title, sx, -215, 34, '#ffffff', INK, 0, 'Poppins', 700); }
  cardHalf(ctx, -270, 0, 1.3, -.2, -1); cardHalf(ctx, -190, 20, 1.3, .2, 1); scissors(ctx, -230, -110, .6, .5);
  text(ctx, 'कार्ड कट ✂', -230, 170, 40, '#e8762a', INK, 0, 'Poppins', 700);
  rrect(ctx, 100, -80, 260, 164, 18); ctx.fillStyle = lin(ctx, 100, -80, 360, 84, [[0, '#5a4ad8'], [1, '#2a1a78']]); ctx.fill(); rrect(ctx, 124, -56, 50, 38, 6); ctx.fillStyle = '#e8c04a'; ctx.fill(); text(ctx, '••4471', 290, 50, 28, '#ffffff', INK, 0, 'Poppins', 700);
  text(ctx, 'अकाउंट चालू', 230, 170, 40, THEME.navy, INK, 0, 'Poppins', 700);
  if (openStamp > 0) rubberStamp(ctx, 230, 0, .8, 'OPEN', '#d0202a', openStamp);
  text(ctx, '≠', 0, 0, 120, '#d0202a', INK, 0, 'Poppins', 700);
  ctx.restore();
}
function paperPlane(ctx, x, y, s, rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); path(ctx, [[-60, 0], [60, -20], [-20, 30]]); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); path(ctx, [[-20, 30], [60, -20], [-10, 10]]); ctx.fillStyle = '#d8dde6'; ctx.fill(); ctx.stroke(); ctx.restore(); }
function confetti(ctx, t, a = 1) { const R = rng(7); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a; for (let i = 0; i < 50; i++) { const x = R() * W, y = (R() * H + t * (220 + R() * 200)) % H; ctx.save(); ctx.translate(x, y); ctx.rotate(t * 4 + i); ctx.fillStyle = [THEME.red, THEME.yellow, THEME.green, '#2a9ad8', '#e8762a'][i % 5]; ctx.fillRect(-7, -4, 14, 8); ctx.restore(); } ctx.restore(); }
