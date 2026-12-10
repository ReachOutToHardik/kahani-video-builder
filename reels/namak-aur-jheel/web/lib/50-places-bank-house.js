// ---------- "माँ का घर": the bank, the report, the dashboard, the new house, the end card ----------
// Same painted hand as env3/env4 (texture, softShadow, lin, rad, shade). Big static places are painted
// once into cached canvases; everything that moves is drawn per frame.

const PLACES = {};
function placeCanvas(key, paint) {
  if (PLACES[key]) return PLACES[key];
  const cv = document.createElement('canvas'); cv.width = ST_W * ST_SC; cv.height = ST_H * ST_SC; const c = cv.getContext('2d');
  c.scale(ST_SC, ST_SC); c.translate(-ST_X0, -ST_Y0); paint(c); return (PLACES[key] = cv);
}
function drawPlace(ctx, cam, key, paint, depth = 1) { applyCam(ctx, cam, depth); ctx.drawImage(placeCanvas(key, paint), ST_X0, ST_Y0, ST_W, ST_H); applyCam(ctx, cam, 1); }

// ---- the people ----
const HERO = { cols: ['#1f8a86', '#1f8a86'], hat: 'none', belt: false, hair: hairCap('#1d1a1f', true) };
const OFFICER = { cols: ['#f4f4f0', '#f4f4f0'], hat: 'none', belt: false, hair: hairCap('#2a2324'),
  headExtra: (ctx, hx, hy) => { for (const s of [-1, 1]) { rrect(ctx, hx + s * .072 - .05, hy - .04, .1, .07, .015); ctx.lineWidth = .011; ctx.strokeStyle = INK; ctx.stroke(); } line(ctx, hx - .02, hy - .01, hx + .02, hy - .01, .01); } };
const EXPERT = { cols: [ACCENT, ACCENT], hat: 'none', belt: false, hair: hairCap('#1d1a1f'),
  headExtra: (ctx, hx, hy, hr) => { ctx.beginPath(); ctx.arc(hx, hy - .01, hr * 1.08, Math.PI * 1.05, Math.PI * 1.95); ctx.lineWidth = .02; ctx.strokeStyle = '#2a2a30'; ctx.stroke();
    for (const s of [-1, 1]) { ellipse(ctx, hx + s * hr * 1.02, hy + .01, .035, .05); ctx.fillStyle = '#2a2a30'; ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(hx - hr * 1.02, hy + .04); ctx.quadraticCurveTo(hx - hr * .8, hy + .14, hx - .05, hy + .12); ctx.lineWidth = .01; ctx.stroke(); circle(ctx, hx - .045, hy + .12, .013); ctx.fillStyle = '#2a2a30'; ctx.fill(); } };
function tie(ctx, x, y, s) { // a tie on a standing/sitting figure whose origin is (x, y), upright
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); path(ctx, [[-.018, -.6], [.018, -.6], [.03, -.42], [0, -.37], [-.03, -.42]]); ctx.fillStyle = '#b8262e'; ctx.fill(); ctx.lineWidth = .008; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
}

// ---- the rented flat: tired walls, a damp patch, the rent receipt ----
function rentedRoom(ctx, cam, t, o = {}) {
  roomBG(ctx, cam, t, Object.assign({ wall: '#d6c8a8', floor: '#bfb09a', curtain: '#5e6e7e', photo: false, winX: 820, winY: 470, tube: [300, 235], tubeOn: true, switchboard: [120, 900] }, o));
  applyCam(ctx, cam, .85);
  ctx.save(); ctx.filter = 'blur(22px)'; ellipse(ctx, 160, 300, 160, 110); ctx.fillStyle = 'rgba(110,90,60,.22)'; ctx.fill(); ellipse(ctx, 980, 1100, 140, 90); ctx.fill(); ctx.restore();
  ctx.strokeStyle = 'rgba(70,55,40,.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(420, 120); ctx.lineTo(440, 180); ctx.lineTo(430, 230); ctx.lineTo(452, 300); ctx.stroke();
  if (!o.noReceipt) { ctx.save(); ctx.translate(560, 640); ctx.rotate(.05); softShadow(ctx, () => ctx.rect(-70 + 4, -90 + 6, 140, 180), 6, 'rgba(0,0,0,.25)');
    ctx.fillStyle = '#f6f1e2'; ctx.fillRect(-70, -90, 140, 180); text(ctx, 'किराया', 0, -60, 26, '#8a2a20', INK, 0, 'Poppins', 700);
    for (let k = 0; k < 5; k++) { ctx.fillStyle = 'rgba(60,60,80,.35)'; ctx.fillRect(-52, -30 + k * 22, 104, 5); } circle(ctx, 0, -84, 7); ctx.fillStyle = '#c0392b'; ctx.fill(); ctx.restore(); }
  applyCam(ctx, cam, 1);
}
function tableLamp(ctx, x, y, on = 1) {
  if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rad(ctx, x, y - 80, 10, 520, [[0, 'rgba(255,190,110,.5)'], [1, 'rgba(255,170,90,0)']]); ctx.fillRect(x - 600, y - 600, 1200, 1200); ctx.restore(); }
  line(ctx, x, y, x, y - 70, 6, '#3a2a22'); ellipse(ctx, x, y, 40, 10); ctx.fillStyle = '#3a2a22'; ctx.fill();
  path(ctx, [[x - 50, y - 70], [x + 50, y - 70], [x + 32, y - 140], [x - 32, y - 140]]); ctx.fillStyle = lin(ctx, 0, y - 140, 0, y - 70, [[0, '#ffe3a8'], [1, '#e0a050']]); ctx.fill();
}
function gullak(ctx, x, y, s, fill) { // a clay money pot with a slot, notes peeking out as it fills
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  softShadow(ctx, () => ellipse(ctx, 0, 6, 90, 16), 8, 'rgba(40,20,10,.4)');
  ctx.beginPath(); ctx.moveTo(-40, -150); ctx.quadraticCurveTo(-110, -120, -95, -50); ctx.quadraticCurveTo(-80, 0, 0, 2); ctx.quadraticCurveTo(80, 0, 95, -50); ctx.quadraticCurveTo(110, -120, 40, -150); ctx.closePath();
  ctx.fillStyle = lin(ctx, -100, 0, 100, 0, [[0, '#e08a4a'], [.5, '#c8642a'], [1, '#8a3e18']]); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#5a2a10'; ctx.stroke();
  ellipse(ctx, 0, -152, 42, 10); ctx.fillStyle = '#8a3e18'; ctx.fill(); rrect(ctx, -18, -156, 36, 6, 3); ctx.fillStyle = '#2a1206'; ctx.fill();
  for (let k = 0; k < Math.floor(fill * 5); k++) { ctx.save(); ctx.translate(-10 + k * 5, -158); ctx.rotate(-.2 + k * .1); ctx.fillStyle = k % 2 ? '#7fc28a' : '#e6a0c0'; ctx.fillRect(-12, -30, 24, 30); ctx.restore(); }
  ctx.fillStyle = 'rgba(255,255,255,.2)'; ellipse(ctx, -50, -90, 14, 40, -.3); ctx.fill();
  ctx.restore();
}

// ---- the bank ----
function paintBank(c) {
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1240, [[0, '#e9eef2'], [1, '#d3dde5']]); c.fillRect(ST_X0, ST_Y0, ST_W, 1260);
  c.fillStyle = lin(c, 0, 960, 0, 1240, [[0, '#9fb2c2'], [1, '#7d92a4']]); c.fillRect(ST_X0, 960, ST_W, 280);
  c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(ST_X0, 958, ST_W, 4);
  texture(c, ST_X0, ST_Y0, ST_W, 1260, .07);
  // ceiling panels with light
  for (let x = -500; x < 1700; x += 360) { rrect(c, x, 30, 220, 40, 8); c.fillStyle = '#fbfdff'; c.fill(); c.fillStyle = rad(c, x + 110, 60, 10, 320, [[0, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(x - 220, 0, 660, 400); }
  // the bank's name board
  rrect(c, 120, 150, 840, 120, 14); c.fillStyle = lin(c, 0, 150, 0, 270, [[0, '#1d5a3a'], [1, '#123a26']]); c.fill();
  text(c, 'जन सेवा बैंक', 540, 212, 70, '#f2e2a8', INK, 0, 'Poppins', 700);
  // a continuous wooden counter behind the cabins (no gaps between them)
  c.fillStyle = lin(c, 0, 810, 0, 960, [[0, '#c29a72'], [1, '#9a7450']]); c.fillRect(ST_X0, 810, ST_W, 150);
  // three teller cabins with glass
  for (let k = 0; k < 3; k++) { const x = -180 + k * 520;
    rrect(c, x, 420, 420, 560, 6); c.fillStyle = '#c7a27a'; c.fill();
    c.fillStyle = lin(c, x, 440, x + 400, 900, [[0, 'rgba(200,230,245,.75)'], [1, 'rgba(160,200,225,.6)']]); c.fillRect(x + 20, 440, 380, 380);
    c.fillStyle = 'rgba(255,255,255,.35)'; path(c, [[x + 60, 440], [x + 130, 440], [x + 40, 820], [x + 20, 820], [x + 20, 700]]); c.fill();
    c.fillStyle = '#8a6a48'; c.fillRect(x, 820, 420, 30); rrect(c, x + 150, 380, 120, 50, 8); c.fillStyle = '#2a2a30'; c.fill(); text(c, `${k + 1}`, x + 210, 406, 34, '#ffd04a', INK, 0, 'Poppins', 700); }
  // token display, a home loan poster, a clock, a plant
  rrect(c, 1080, 300, 260, 110, 10); c.fillStyle = '#121216'; c.fill(); text(c, 'TOKEN  47', 1210, 356, 44, '#ff4a3a', INK, 0, 'Poppins', 700);
  rrect(c, -460, 380, 230, 320, 8); c.fillStyle = '#fffaf0'; c.fill(); text(c, 'होम लोन', -345, 430, 40, '#1d5a3a', INK, 0, 'Poppins', 700);
  path(c, [[-400, 560], [-345, 500], [-290, 560]]); c.fillStyle = '#c0392b'; c.fill(); c.fillStyle = '#e8d8b0'; c.fillRect(-390, 560, 90, 70); c.fillStyle = '#6a4a2a'; c.fillRect(-358, 590, 26, 40);
  circle(c, 1300, 560, 60); c.fillStyle = '#fbfaf5'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#3a3a40'; c.stroke(); line(c, 1300, 560, 1300, 520, 6); line(c, 1300, 560, 1330, 570, 5);
  // floor
  c.fillStyle = lin(c, 0, 1240, 0, 2300, [[0, '#c9ccd0'], [1, '#e6e8ea']]); c.fillRect(ST_X0, 1240, ST_W, 1100);
  for (let j = 0; j < 9; j++) { const y = 1240 + Math.pow(j / 8, 1.6) * 1000; c.fillStyle = 'rgba(90,100,110,.3)'; c.fillRect(ST_X0, y, ST_W, 2); }
  for (let i = -16; i <= 16; i++) line(c, 540 + i * 70, 1240, 540 + i * 260, 2300, 2, 'rgba(90,100,110,.3)');
  c.fillStyle = lin(c, 0, 1240, 0, 1330, [[0, 'rgba(40,50,60,.35)'], [1, 'rgba(40,50,60,0)']]); c.fillRect(ST_X0, 1240, ST_W, 90);
  texture(c, ST_X0, 1240, ST_W, 1100, .07);
  // a fiddle-leaf plant in a pot
  const px = 1260; softShadow(c, () => ellipse(c, px, 1500, 80, 16), 8); rrect(c, px - 60, 1360, 120, 140, 10); c.fillStyle = lin(c, px - 60, 0, px + 60, 0, [[0, '#e9e4da'], [1, '#a8a296']]); c.fill();
  const R = rng(3); for (let k = 0; k < 12; k++) { const a = -Math.PI / 2 + (R() - .5) * 1.8, d = 80 + R() * 160; ellipse(c, px + Math.cos(a) * d * .7, 1360 + Math.sin(a) * d, 40, 22, a); c.fillStyle = mix('#3f8a3a', '#2a6a2a', R()); c.fill(); }
}
function loanDesk(ctx, x, y) { // front panel only (drawn over the officer)
  softShadow(ctx, () => ellipse(ctx, x, y + 250, 330, 30), 14, 'rgba(30,30,40,.35)');
  rrect(ctx, x - 320, y, 640, 34, 6); ctx.fillStyle = lin(ctx, 0, y, 0, y + 34, [[0, '#a87a4e'], [1, '#6a4a2a']]); ctx.fill();
  rrect(ctx, x - 300, y + 30, 600, 220, 6); ctx.fillStyle = lin(ctx, x - 300, 0, x + 300, 0, [[0, '#8a5e38'], [1, '#5e3e22']]); ctx.fill();
  texture(ctx, x - 320, y, 640, 250, .2);
  rrect(ctx, x - 90, y + 80, 180, 44, 6); ctx.fillStyle = '#f2e2a8'; ctx.fill(); text(ctx, 'लोन ऑफ़िसर', x, y + 102, 26, '#3a2a1a', INK, 0, 'Poppins', 700);
}
function monitorBack(ctx, x, y) { rrect(ctx, x - 110, y - 160, 220, 150, 10); ctx.fillStyle = lin(ctx, 0, y - 160, 0, y - 10, [[0, '#4a4e58'], [1, '#2a2e36']]); ctx.fill(); ctx.fillStyle = '#2a2e36'; ctx.fillRect(x - 12, y - 12, 24, 14); ellipse(ctx, x, y + 2, 50, 8); ctx.fill(); }
function loanFile(ctx, x, y, s, stamp) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-.06); ctx.scale(s, s);
  softShadow(ctx, () => ctx.rect(-100 + 4, -70 + 6, 200, 140), 6, 'rgba(0,0,0,.3)');
  ctx.fillStyle = '#f0d9a0'; ctx.fillRect(-100, -70, 200, 140); ctx.fillStyle = '#e2c278'; ctx.fillRect(-100, -70, 200, 20);
  text(ctx, window.LOAN_LABEL || 'HOME LOAN', 0, -30, 22, '#5a3a1a', INK, 0, 'Poppins', 700); for (let k = 0; k < 3; k++) { ctx.fillStyle = 'rgba(90,60,30,.3)'; ctx.fillRect(-70, -6 + k * 18, 140, 5); }
  if (stamp > 0) { const k = 1 + (1 - clamp(stamp)) * 1.5; ctx.save(); ctx.globalAlpha = clamp(stamp * 1.4); ctx.translate(0, 10); ctx.rotate(-.25); ctx.scale(k, k);
    rrect(ctx, -95, -26, 190, 52, 8); ctx.lineWidth = 6; ctx.strokeStyle = '#d0202a'; ctx.stroke(); text(ctx, 'REJECTED', 0, 1, 36, '#d0202a', INK, 0, 'Poppins', 700); ctx.restore(); }
  ctx.restore();
}
// a CIBIL-style meter, 300 to 900
function emiCalendar(ctx, x, y, n, a = 1) { // twelve months, each one ticked green as it lands
  if (a <= 0) return; ctx.save(); ctx.translate(x, y); const k = backOut(clamp(a)); ctx.scale(k, k);
  softShadow(ctx, () => rrect(ctx, -330 + 6, -230 + 10, 660, 460, 28), 14, 'rgba(0,0,0,.35)');
  rrect(ctx, -330, -230, 660, 460, 28); ctx.fillStyle = '#ffffff'; ctx.fill();
  rrect(ctx, -330, -230, 660, 80, [28, 28, 0, 0]); ctx.fillStyle = '#1f8a86'; ctx.fill(); text(ctx, 'EMI', 0, -190, 46, '#ffffff', INK, 0, 'Poppins', 700);
  const mon = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  mon.forEach((m, i) => { const cx = -240 + (i % 4) * 160, cy = -90 + Math.floor(i / 4) * 105, on = i < n;
    rrect(ctx, cx - 65, cy - 40, 130, 84, 12); ctx.fillStyle = on ? '#e6f6ea' : '#f2f2f2'; ctx.fill(); text(ctx, m, cx, cy - 14, 24, '#5a5a66', INK, 0, 'Poppins', 700);
    if (on) { ctx.beginPath(); ctx.moveTo(cx - 18, cy + 14); ctx.lineTo(cx - 4, cy + 26); ctx.lineTo(cx + 22, cy + 2); ctx.lineWidth = 8; ctx.strokeStyle = '#2f9a4a'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); } });
  ctx.restore();
}


// ---- the credit report: rows, a magnifier, the card he never took ----
const REPORT_ROWS = [['Savings Account', 'Active', 0], ['Bike Loan', 'Closed', 0], ['Personal Loan', 'Closed', 0], ['Credit Card ••4471', '₹48,000 Overdue', 1], ['Mobile Postpaid', 'Paid', 0]];
function creditReport(ctx, x, y, s, flag, fixed = 0, mag = -1, t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-.02);
  softShadow(ctx, () => ctx.rect(-400 + 10, -560 + 16, 800, 1120), 20, 'rgba(0,0,0,.35)');
  ctx.fillStyle = '#fdfbf6'; ctx.fillRect(-400, -560, 800, 1120);
  ctx.fillStyle = ACCENT_DEEP; ctx.fillRect(-400, -560, 800, 120); text(ctx, 'CREDIT REPORT', -360, -520, 44, '#ffffff', INK, 0, 'Poppins', 700, 'left'); text(ctx, 'AMAN', -360, -470, 30, ACCENT_GOLD, INK, 0, 'Poppins', 700, 'left');
  REPORT_ROWS.forEach(([name, st, bad], i) => {
    const ry = -360 + i * 150, hot = bad && flag > 0, ok = bad && fixed > 0;
    if (hot && !ok) { ctx.fillStyle = `rgba(224,57,47,${.15 + .12 * Math.abs(Math.sin(t * 8)) * clamp(flag)})`; ctx.fillRect(-380, ry - 55, 760, 120); ctx.lineWidth = 6; ctx.strokeStyle = '#e0392f'; ctx.strokeRect(-380, ry - 55, 760, 120); }
    if (ok) { ctx.fillStyle = 'rgba(63,163,91,.16)'; ctx.fillRect(-380, ry - 55, 760, 120); }
    text(ctx, name, -350, ry - 8, 36, '#24283a', INK, 0, 'Poppins', 700, 'left');
    const label = ok ? 'Removed ✓' : st, col = ok ? '#2f8a4a' : bad && hot ? '#d0202a' : '#2f8a4a';
    text(ctx, label, 350, ry - 8, 32, col, INK, 0, 'Poppins', 700, 'right');
    if (ok) { ctx.save(); ctx.globalAlpha = .7; line(ctx, -350, ry - 8, -350 + 340 * clamp(fixed * 2), ry - 8, 5, '#2f8a4a'); ctx.restore(); }
    ctx.fillStyle = 'rgba(40,40,60,.12)'; ctx.fillRect(-380, ry + 66, 760, 3);
    if (hot && !ok && flag > .3) { circle(ctx, 300, ry - 70, 34); ctx.fillStyle = '#e0392f'; ctx.fill(); text(ctx, '?', 300, ry - 68, 46, '#ffffff', INK, 0, 'Poppins', 700); }
  });
  if (mag >= 0) { const my = -360 + mag * 150 * 4; ctx.save(); ctx.translate(-80, my); ctx.rotate(-.5);
    line(ctx, 90, 90, 220, 220, 26, '#3a2a22'); circle(ctx, 0, 0, 120); ctx.fillStyle = 'rgba(200,230,255,.25)'; ctx.fill(); ctx.lineWidth = 16; ctx.strokeStyle = '#2a2a30'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ellipse(ctx, -40, -50, 40, 18, -.6); ctx.fill(); ctx.restore(); }
  ctx.restore();
}
function rubberStamp(ctx, x, y, s, label, col, a) {
  if (a <= 0) return; const k = 1 + (1 - clamp(a)) * 1.6; ctx.save(); ctx.translate(x, y); ctx.rotate(-.18); ctx.scale(s * k, s * k); ctx.globalAlpha = clamp(a * 1.4);
  ctx.font = '700 54px Poppins'; const w = ctx.measureText(label).width + 50;
  rrect(ctx, -w / 2, -42, w, 84, 12); ctx.lineWidth = 9; ctx.strokeStyle = col; ctx.stroke(); text(ctx, label, 0, 2, 54, col, INK, 0, 'Poppins', 700); ctx.restore();
}
function deskMonitor(ctx, x, y, t, row) { // a monitor facing us on the expert's desk, the report on it
  rrect(ctx, x - 170, y - 260, 340, 220, 12); ctx.fillStyle = '#1e2026'; ctx.fill();
  ctx.save(); rrect(ctx, x - 155, y - 245, 310, 190, 6); ctx.clip(); ctx.fillStyle = '#f3f6fc'; ctx.fillRect(x - 155, y - 245, 310, 190); ctx.fillStyle = ACCENT; ctx.fillRect(x - 155, y - 245, 310, 30);
  for (let k = 0; k < 5; k++) { const yy = y - 195 + k * 30; ctx.fillStyle = k === 3 ? (row > 0 ? '#3fa35b' : '#e0392f') : 'rgba(40,50,80,.35)'; ctx.fillRect(x - 135, yy, k === 3 ? 260 : 200, 12); }
  ctx.restore(); ctx.fillStyle = '#2a2e36'; ctx.fillRect(x - 14, y - 40, 28, 40); ellipse(ctx, x, y, 70, 10); ctx.fill();
}

// ---- the new house ----
function paintHouse(c) {
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1300, [[0, '#3a4a8a'], [.45, '#e8866a'], [1, '#ffd39a']]); c.fillRect(ST_X0, ST_Y0, ST_W, ST_H);
  c.fillStyle = rad(c, 900, 760, 20, 700, [[0, 'rgba(255,230,170,.9)'], [.1, 'rgba(255,210,140,.5)'], [1, 'rgba(255,200,130,0)']]); c.fillRect(ST_X0, ST_Y0, ST_W, ST_H);
  const R = rng(8); let x = ST_X0; while (x < ST_X0 + ST_W) { const w = 120 + R() * 160, h = 280 + R() * 300; c.fillStyle = `rgba(90,70,110,${.5 + R() * .2})`; c.fillRect(x, 1250 - h, w, h); x += w + 10; }
  // the house: two floors, a parapet, a balcony, warm windows
  const hx0 = 80, hx1 = 1000, top = 330, base = 1290;
  softShadow(c, () => c.rect(hx0 + 30, top + 40, hx1 - hx0, base - top), 30, 'rgba(40,20,30,.4)');
  c.fillStyle = lin(c, hx0, 0, hx1, 0, [[0, '#f6e6c8'], [.6, '#efd9b2'], [1, '#d9bd92']]); c.fillRect(hx0, top, hx1 - hx0, base - top);
  c.fillStyle = '#c97a4a'; c.fillRect(hx0 - 20, top - 30, hx1 - hx0 + 40, 40); c.fillRect(hx0 - 10, 760, hx1 - hx0 + 20, 26);
  texture(c, hx0, top, hx1 - hx0, base - top, .12);
  for (const wx of [200, 760]) { rrect(c, wx - 90, 450, 180, 220, 8); c.fillStyle = '#7a4a2a'; c.fill(); c.fillStyle = lin(c, 0, 460, 0, 660, [[0, '#ffe8a8'], [1, '#f2b05a']]); c.fillRect(wx - 78, 462, 156, 196); c.fillStyle = '#7a4a2a'; c.fillRect(wx - 4, 462, 8, 196); c.fillRect(wx - 78, 556, 156, 8); }
  c.fillStyle = '#5a3a22'; c.fillRect(380, 690, 320, 16); for (let k = 0; k < 9; k++) c.fillRect(392 + k * 36, 620, 8, 70); c.fillRect(380, 616, 320, 10);
  // door with a frame, a toran of marigolds and mango leaves
  rrect(c, 410, 830, 260, 430, 8); c.fillStyle = '#8a5428'; c.fill();
  for (const dx of [430, 545]) { rrect(c, dx, 850, 105, 400, 6); c.fillStyle = lin(c, dx, 0, dx + 105, 0, [[0, '#a8683a'], [1, '#6a3e1e']]); c.fill(); for (const py of [880, 1060]) { rrect(c, dx + 15, py, 75, 150, 6); c.fillStyle = 'rgba(0,0,0,.15)'; c.fill(); } }
  circle(c, 525, 1060, 8); c.fillStyle = '#e8c04a'; c.fill(); circle(c, 555, 1060, 8); c.fill();
  for (let k = 0; k < 13; k++) { const tx = 410 + k * 21.6, ty = 838 + Math.sin(k / 12 * Math.PI) * 26; circle(c, tx, ty, 11); c.fillStyle = k % 2 ? '#ffb03a' : '#ff8a1a'; c.fill(); if (k % 2) { ellipse(c, tx, ty + 22, 7, 14); c.fillStyle = '#3f8a3a'; c.fill(); } }
  // steps, porch, tulsi pot
  for (let k = 0; k < 3; k++) { c.fillStyle = shade('#c9b89a', -k * .05); c.fillRect(370 - k * 30, 1260 + k * 30, 340 + k * 60, 30); }
  c.fillStyle = lin(c, 0, 1350, 0, 2300, [[0, '#b9a98a'], [1, '#d9c9aa']]); c.fillRect(ST_X0, 1350, ST_W, 1000); texture(c, ST_X0, 1350, ST_W, 1000, .14);
  for (let j = 0; j < 8; j++) { c.fillStyle = 'rgba(90,70,50,.25)'; c.fillRect(ST_X0, 1350 + Math.pow(j / 7, 1.6) * 900, ST_W, 2); }
  rrect(c, 860, 1180, 110, 110, 8); c.fillStyle = lin(c, 860, 0, 970, 0, [[0, '#d96a3a'], [1, '#9a3e18']]); c.fill(); text(c, 'ॐ', 915, 1232, 40, '#ffe8b0', INK, 0, 'Poppins', 700);
  for (let k = 0; k < 18; k++) { const a = -Math.PI / 2 + (R() - .5) * 1.6, d = 30 + R() * 70; circle(c, 915 + Math.cos(a) * d, 1180 + Math.sin(a) * d, 14); c.fillStyle = mix('#3f8a3a', '#2a6a2a', R()); c.fill(); }
  c.fillStyle = 'rgba(255,190,120,.16)'; c.fillRect(ST_X0, ST_Y0, ST_W, ST_H);
}
function nameplate(ctx, x, y, s, a = 1) {
  if (a <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = clamp(a);
  softShadow(ctx, () => rrect(ctx, -110 + 4, -40 + 6, 220, 80, 10), 6, 'rgba(0,0,0,.35)');
  rrect(ctx, -110, -40, 220, 80, 10); ctx.fillStyle = lin(ctx, -110, -40, 110, 40, [[0, '#f6d27a'], [.5, '#d9a23a'], [1, '#a8741c']]); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#7a5210'; ctx.stroke();
  text(ctx, 'आशा निवास', 0, 2, 36, '#4a2a06', INK, 0, 'Poppins', 700);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-100, -34, 200, 6); ctx.restore();
}
function monthsCard(ctx, t, a) { // "a few months later": calendar pages tearing off
  if (a <= 0) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = clamp(a);
  ctx.fillStyle = 'rgba(15,20,40,.55)'; ctx.fillRect(0, 0, W, H);
  const pages = ['जून', 'जुलाई', 'अगस्त', 'सितंबर'], i = Math.min(3, Math.floor(t * 3.5));
  rrect(ctx, 340, 640, 400, 460, 20); ctx.fillStyle = '#ffffff'; ctx.fill(); rrect(ctx, 340, 640, 400, 110, [20, 20, 0, 0]); ctx.fillStyle = '#d0202a'; ctx.fill();
  text(ctx, pages[i], 540, 695, 54, '#ffffff', INK, 0, 'Poppins', 700); text(ctx, `${1 + (i * 7) % 28}`, 540, 920, 160, '#2a2a30', INK, 0, 'Poppins', 700);
  ctx.restore();
}
