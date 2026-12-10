// ---------- score meter, report dashboard, thought-bubble fix, the lit house (these replace earlier versions of the same name) ----------

// the thought bubble: each cloud bump is its own subpath (no stray lines joining them)
function thoughtBubble(ctx, x, y, w, h, from, a = 1) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a;
  [[.16, .06], [.38, .1], [.62, .15]].forEach(([k, r]) => { circle(ctx, lerp(from[0], x, k), lerp(from[1], y + h * .45, k), w * r * .35); fillStroke(ctx, '#ffffff', 6); });
  const bumps = () => { ctx.beginPath(); const n = 11; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, bx = x + Math.cos(a0) * w * .42, by = y + Math.sin(a0) * h * .42; ctx.moveTo(bx + w * .17, by); ctx.ellipse(bx, by, w * .17, h * .17, 0, 0, TAU); } };
  bumps(); ctx.lineWidth = 14; ctx.strokeStyle = INK; ctx.stroke();       // outline pass (fat), the fill then hides the inner half
  bumps(); ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(x, y, w * .44, h * .44, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

// the score meter: three thick segments with gaps, a navy needle
function scoreGauge(ctx, x, y, r, score, a = 1, label = 'CREDIT SCORE') {
  if (a <= 0) return; ctx.save(); ctx.translate(x, y); const k = backOut(clamp(a)); ctx.scale(k, k);
  const top = -r - 80, hgt = r * 2 + 120;
  softShadow(ctx, () => rrect(ctx, -r - 60 + 8, top + 14, 2 * r + 120, hgt, 34), 16, 'rgba(0,0,0,.35)');
  rrect(ctx, -r - 60, top, 2 * r + 120, hgt, 34); ctx.fillStyle = '#ffffff'; ctx.fill();
  text(ctx, label, 0, top + 40, r * .15, '#4a4a66', INK, 0, 'Poppins', 700);
  const gap = .07, segs = [[THEME.red, 0, 1 / 3], [THEME.yellow, 1 / 3, 2 / 3], [THEME.green, 2 / 3, 1]];
  segs.forEach(([col, a0, a1]) => { ctx.beginPath(); ctx.arc(0, 0, r, Math.PI + a0 * Math.PI + (a0 ? gap / 2 : 0), Math.PI + a1 * Math.PI - (a1 < 1 ? gap / 2 : 0)); ctx.lineWidth = r * .26; ctx.strokeStyle = col; ctx.lineCap = 'butt'; ctx.stroke(); });
  const ang = Math.PI + clamp((score - 300) / 600) * Math.PI;
  ctx.save(); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(-r * .1, -r * .06); ctx.lineTo(r * .68, -r * .015); ctx.lineTo(r * .7, r * .015); ctx.lineTo(-r * .1, r * .06); ctx.closePath(); ctx.fillStyle = THEME.navy; ctx.fill(); ctx.restore();
  circle(ctx, 0, 0, r * .11); ctx.fillStyle = THEME.navy; ctx.fill();
  text(ctx, `${Math.round(score)}`, 0, r * .5, r * .36, score < 550 ? THEME.red : score < 750 ? '#c9a800' : '#3f9a2a', INK, 0, 'Poppins', 700);
  text(ctx, '300', -r, r * .2, r * .11, '#8a8aa0', INK, 0, 'Poppins', 700); text(ctx, '900', r, r * .2, r * .11, '#8a8aa0', INK, 0, 'Poppins', 700);
  ctx.restore();
}

// the dashboard: a white header (the brand logo if one is set), navy accents
function laptopDashboard(ctx, t, scan) {
  const x0 = 90, y0 = 470, w = 900, h = 600;
  softShadow(ctx, () => rrect(ctx, x0 - 30 + 10, y0 - 30 + 20, w + 60, h + 60 + 120, 30), 30, 'rgba(0,0,0,.45)');
  path(ctx, [[x0 - 80, y0 + h + 40], [x0 + w + 80, y0 + h + 40], [x0 + w + 140, y0 + h + 150], [x0 - 140, y0 + h + 150]]); ctx.fillStyle = lin(ctx, 0, y0 + h + 40, 0, y0 + h + 150, [[0, '#c9ccd2'], [1, '#8a8e96']]); ctx.fill();
  rrect(ctx, x0 - 30, y0 - 30, w + 60, h + 70, 28); ctx.fillStyle = '#1e2026'; ctx.fill();
  ctx.save(); rrect(ctx, x0, y0, w, h, 8); ctx.clip();
  ctx.fillStyle = lin(ctx, 0, y0, 0, y0 + h, [[0, '#f4f5fb'], [1, '#e7e9f5']]); ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x0, y0, w, 96); ctx.fillStyle = THEME.navy; ctx.fillRect(x0, y0 + 92, w, 4);
  if (hasBrand()) drawLogo(ctx, x0 + 30, y0 + 48, 200, false, 'left'); else text(ctx, 'Report', x0 + 30, y0 + 48, 34, THEME.navy, INK, 0, 'Poppins', 700, 'left');
  text(ctx, 'Credit Audit', x0 + w - 130, y0 + 48, 26, THEME.navy, INK, 0, 'Poppins', 700);
  ['CIBIL', 'Experian', 'Equifax', 'CRIF'].forEach((b, i) => {
    const cx = x0 + 40 + (i % 2) * 430, cy = y0 + 125 + Math.floor(i / 2) * 230, p = clamp(scan * 1.3 - i * .1), done = p >= 1;
    rrect(ctx, cx, cy, 390, 200, 18); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = done ? THEME.green : '#d6d9ee'; ctx.stroke();
    text(ctx, b, cx + 30, cy + 48, 38, THEME.navy, INK, 0, 'Poppins', 700, 'left');
    rrect(ctx, cx + 30, cy + 110, 330, 22, 11); ctx.fillStyle = '#e7e9f5'; ctx.fill();
    if (p > 0) { rrect(ctx, cx + 30, cy + 110, 330 * p, 22, 11); ctx.fillStyle = done ? THEME.green : THEME.navy; ctx.fill(); }
    text(ctx, done ? 'Audited ✓' : p > 0 ? 'Scanning…' : 'Waiting', cx + 30, cy + 164, 26, done ? '#3f8a2a' : '#6a6e90', INK, 0, 'Poppins', 700, 'left');
  });
  ctx.fillStyle = `rgba(255,255,255,${.1 + .05 * Math.sin(t * 3)})`; path(ctx, [[x0 + 80, y0], [x0 + 260, y0], [x0 + 60, y0 + h], [x0 - 120, y0 + h]]); ctx.fill();
  ctx.restore();
}

// ---- the new house: a proper griha pravesh evening ----
const HOUSE_LIGHTS = (() => { const pts = []; for (let i = 0; i <= 26; i++) { const u = i / 26; pts.push([90 + u * 900, 318 + Math.sin(u * Math.PI * 6) * 14 + 10]); } for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push([360 + u * 360, 712 + Math.sin(u * Math.PI * 4) * 10]); } return pts; })();
function paintHouse(c) {
  // sky at sunset, the sun low behind the houses, a few lit clouds
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1350, [[0, '#2c3470'], [.4, '#9a5a8a'], [.75, '#f08a5a'], [1, '#ffd29a']]); c.fillRect(ST_X0, ST_Y0, ST_W, ST_H);
  c.fillStyle = rad(c, 1120, 980, 20, 900, [[0, 'rgba(255,236,180,1)'], [.08, 'rgba(255,214,140,.7)'], [.4, 'rgba(255,180,120,.2)'], [1, 'rgba(255,170,110,0)']]); c.fillRect(ST_X0, ST_Y0, ST_W, ST_H);
  for (const [cx, cy, s] of [[-250, 160, 1.3], [620, 90, 1], [1350, 250, 1.1]]) { for (let k = 0; k < 6; k++) { ellipse(c, cx + (k - 2.5) * 55 * s, cy + Math.sin(k * 1.3) * 12, 70 * s, 26 * s); c.fillStyle = 'rgba(255,190,170,.55)'; c.fill(); } }
  // neighbours: rooftops with water tanks, lit windows, coconut palms
  const R = rng(14); let x = ST_X0;
  while (x < ST_X0 + ST_W) { const w = 150 + R() * 180, h = 300 + R() * 320, top = 1260 - h; c.fillStyle = mix('#5a4a7a', '#3a3058', R()); c.fillRect(x, top, w, h + 200);
    for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (R() > .45) { c.fillStyle = R() > .5 ? '#ffd27a' : '#f2a85a'; c.fillRect(x + 20 + q * (w - 40) / 3, top + 30 + r * 60, 22, 30); }
    if (R() > .5) { c.fillStyle = '#1e1a2a'; c.fillRect(x + w * .6, top - 40, 36, 40); } x += w + 8; }
  const palm = (px, py, s) => { c.strokeStyle = '#2a2038'; c.lineWidth = 10 * s; c.beginPath(); c.moveTo(px, 1300); c.quadraticCurveTo(px + 30 * s, py + 200 * s, px + 10 * s, py); c.stroke();
    for (let k = 0; k < 8; k++) { const a = -Math.PI / 2 + (k - 3.5) * .45; c.beginPath(); c.moveTo(px + 10 * s, py); c.quadraticCurveTo(px + 10 * s + Math.cos(a) * 80 * s, py + Math.sin(a) * 60 * s - 30 * s, px + 10 * s + Math.cos(a) * 160 * s, py + Math.sin(a) * 90 * s + 40 * s); c.lineWidth = 9 * s; c.stroke(); } };
  palm(-200, 600, 1.2); palm(1250, 640, 1.1);
  // the house
  const hx0 = 90, hx1 = 990, top = 330, base = 1290, D = v => v;
  softShadow(c, () => c.rect(hx0 + 26, top + 40, hx1 - hx0, base - top), 34, 'rgba(30,10,30,.45)');
  c.fillStyle = lin(c, hx0, 0, hx1, 0, [[0, '#f6e2bd'], [.55, '#f0d6a8'], [1, '#d6b583']]); c.fillRect(hx0, top, hx1 - hx0, base - top);
  c.fillStyle = 'rgba(255,200,140,.22)'; c.fillRect(hx0 + (hx1 - hx0) * .6, top, (hx1 - hx0) * .4, base - top);     // the setting sun on the right side
  texture(c, hx0, top, hx1 - hx0, base - top, .1);
  // stone cladding along the base
  for (let row = 0; row < 4; row++) for (let k = 0; k < 16; k++) { const sx = hx0 + k * 58 + (row % 2) * 29, sy = 1150 + row * 35; if (sx > hx1 - 10 || (sx > 400 && sx < 680)) continue; rrect(c, sx, sy, 54, 31, 4); c.fillStyle = mix('#a89a88', '#7a6e62', R()); c.fill(); }
  // parapet, a black water tank, the floor band, a drain pipe, an AC unit
  c.fillStyle = lin(c, 0, top - 40, 0, top + 12, [[0, '#d9875a'], [1, '#a8562e']]); c.fillRect(hx0 - 24, top - 40, hx1 - hx0 + 48, 52);
  c.fillStyle = '#1c1c22'; rrect(c, 760, top - 160, 130, 120, 12); c.fill(); ellipse(c, 825, top - 160, 65, 16); c.fill(); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(775, top - 150, 12, 100);
  c.fillStyle = '#5a5a62'; c.fillRect(838, top - 40, 10, 40);
  c.fillStyle = lin(c, 0, 760, 0, 792, [[0, '#d9875a'], [1, '#a8562e']]); c.fillRect(hx0 - 14, 760, hx1 - hx0 + 28, 30);
  c.fillStyle = lin(c, hx1 - 40, 0, hx1 - 22, 0, [[0, '#9a9aa2'], [1, '#5a5a62']]); c.fillRect(hx1 - 40, top + 10, 16, base - top - 10);
  rrect(c, hx0 + 30, 560, 130, 90, 8); c.fillStyle = lin(c, 0, 560, 0, 650, [[0, '#f2f2f2'], [1, '#c2c4c8']]); c.fill(); for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(hx0 + 42, 572 + k * 12, 70, 4); } circle(c, hx0 + 135, 605, 24); c.fillStyle = '#9a9ca2'; c.fill();
  // first floor: two lit windows with grills and curtains, a balcony with plants
  const win = (wx, wy, ww, wh) => { softShadow(c, () => c.rect(wx - 6, wy - 6, ww + 12, wh + 12), 8, 'rgba(60,30,10,.35)'); c.fillStyle = '#6a3e1e'; c.fillRect(wx - 10, wy - 10, ww + 20, wh + 20);
    c.fillStyle = lin(c, 0, wy, 0, wy + wh, [[0, '#fff0b8'], [1, '#f4b25a']]); c.fillRect(wx, wy, ww, wh);
    c.fillStyle = '#c8564a'; path(c, [[wx, wy], [wx + ww * .3, wy], [wx + ww * .18, wy + wh], [wx, wy + wh]]); c.fill(); path(c, [[wx + ww, wy], [wx + ww * .7, wy], [wx + ww * .82, wy + wh], [wx + ww, wy + wh]]); c.fill();
    for (let k = 1; k < 4; k++) { c.fillStyle = '#3a2a22'; c.fillRect(wx + k * ww / 4 - 2, wy, 4, wh); } c.fillRect(wx, wy + wh / 2 - 2, ww, 4);
    c.fillStyle = '#b07a4a'; c.fillRect(wx - 20, wy + wh + 10, ww + 40, 14); };
  win(160, 440, 190, 220); win(730, 440, 190, 220);
  c.fillStyle = 'rgba(60,40,30,.18)'; c.fillRect(380, 600, 320, 160);
  rrect(c, 370, 690, 340, 18, 4); c.fillStyle = '#6a6e78'; c.fill(); c.fillStyle = 'rgba(200,230,240,.35)'; c.fillRect(380, 610, 320, 80); c.strokeStyle = '#4a4e58'; c.lineWidth = 6; c.strokeRect(380, 610, 320, 80);
  for (const bx of [400, 540, 670]) { rrect(c, bx - 22, 650, 44, 40, 6); c.fillStyle = '#c0582a'; c.fill(); for (let k = 0; k < 6; k++) { circle(c, bx + (R() - .5) * 50, 640 - R() * 30, 12); c.fillStyle = mix('#3f8a3a', '#2a6a2a', R()); c.fill(); } }
  // the front door: granite frame, carved double door, toran, a glowing wall lamp, house number
  c.fillStyle = lin(c, 0, 0, 0, 1, [[0, '#4a4440'], [1, '#2a2622']]); rrect(c, 392, 812, 296, 460, 6); c.fillStyle = '#3a3430'; c.fill();
  for (const dx of [415, 545]) { rrect(c, dx, 835, 120, 425, 6); c.fillStyle = lin(c, dx, 0, dx + 120, 0, [[0, '#b06e3a'], [.5, '#8a4e24'], [1, '#5e3216']]); c.fill();
    for (const py of [860, 1050]) { rrect(c, dx + 16, py, 88, 170, 8); c.lineWidth = 5; c.strokeStyle = 'rgba(40,20,5,.45)'; c.stroke(); circle(c, dx + 60, py + 85, 22); c.stroke(); } }
  for (const hxp of [528, 552]) { rrect(c, hxp - 4, 1010, 8, 70, 4); c.fillStyle = '#e8c04a'; c.fill(); }
  for (let k = 0; k < 15; k++) { const tx = 400 + k * 20, ty = 822 + Math.sin(k / 14 * Math.PI) * 30; circle(c, tx, ty, 11); c.fillStyle = k % 2 ? '#ffb43a' : '#ff8a1a'; c.fill(); if (k % 2) { ellipse(c, tx, ty + 24, 7, 15); c.fillStyle = '#3f8a3a'; c.fill(); } }
  c.fillStyle = rad(c, 330, 930, 5, 200, [[0, 'rgba(255,220,140,.75)'], [1, 'rgba(255,220,140,0)']]); c.fillRect(130, 730, 400, 400);
  rrect(c, 312, 900, 36, 56, 8); c.fillStyle = '#2a2a30'; c.fill(); rrect(c, 318, 908, 24, 40, 6); c.fillStyle = '#ffe6a0'; c.fill();
  rrect(c, 230, 1000, 60, 46, 6); c.fillStyle = '#2a4a8a'; c.fill(); text(c, '12', 260, 1024, 30, '#ffffff', INK, 0, 'Poppins', 700);
  // bougainvillea spilling over the left corner
  for (let k = 0; k < 120; k++) { const a = R() * Math.PI, d = Math.sqrt(R()) * 150; circle(c, hx0 + 20 + Math.cos(a) * d * .8, top + 60 + Math.sin(a) * d * 1.6, 6 + R() * 9); c.fillStyle = R() > .3 ? mix('#e0408a', '#c02a70', R()) : mix('#3f8a3a', '#2a6a2a', R()); c.fill(); }
  // steps with diyas, the porch, a rangoli
  for (let k = 0; k < 3; k++) { rrect(c, 360 - k * 30, 1270 + k * 30, 360 + k * 60, 32, 4); c.fillStyle = lin(c, 0, 1270 + k * 30, 0, 1302 + k * 30, [[0, '#d8ccb8'], [1, '#a89a86']]); c.fill(); }
  c.fillStyle = lin(c, 0, 1355, 0, 2400, [[0, '#cbbfa8'], [1, '#e6dccb']]); c.fillRect(ST_X0, 1355, ST_W, 1100);
  for (let j = 0; j < 9; j++) { const y = 1355 + Math.pow(j / 8, 1.6) * 950; c.fillStyle = 'rgba(110,90,70,.25)'; c.fillRect(ST_X0, y, ST_W, 2); }
  for (let i = -14; i <= 14; i++) line(c, 540 + i * 80, 1355, 540 + i * 300, 2400, 2, 'rgba(110,90,70,.25)');
  texture(c, ST_X0, 1355, ST_W, 1100, .12);
  c.fillStyle = lin(c, 0, 1355, 0, 1420, [[0, 'rgba(60,30,20,.35)'], [1, 'rgba(60,30,20,0)']]); c.fillRect(ST_X0, 1355, ST_W, 65);
  c.save(); c.translate(540, 1470); c.scale(1, .32); const rc = ['#ed1c24', '#f2b632', '#72be44', '#2a6ad8', '#ffffff'];
  for (let ring = 5; ring >= 1; ring--) { for (let p = 0; p < 12; p++) { const a = p / 12 * TAU + ring * .3; ellipse(c, Math.cos(a) * ring * 34, Math.sin(a) * ring * 34, 26, 14, a); c.fillStyle = rc[(ring + p) % 5]; c.fill(); } }
  circle(c, 0, 0, 30); c.fillStyle = '#f2b632'; c.fill(); c.restore();
  // pots on either side of the steps
  for (const px of [300, 780]) { rrect(c, px - 34, 1300, 68, 62, 8); c.fillStyle = lin(c, px - 34, 0, px + 34, 0, [[0, '#d96a3a'], [1, '#9a3e18']]); c.fill(); for (let k = 0; k < 12; k++) { circle(c, px + (R() - .5) * 70, 1290 - R() * 60, 13); c.fillStyle = mix('#3f8a3a', '#2a6a2a', R()); c.fill(); } }
  c.fillStyle = 'rgba(255,170,110,.12)'; c.fillRect(ST_X0, ST_Y0, ST_W, ST_H);
}
function houseLights(ctx, t) { // fairy lights along the parapet and the balcony, twinkling; diyas flickering on the steps
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  HOUSE_LIGHTS.forEach(([x, y], i) => { const tw = .55 + .45 * Math.sin(t * 5 + i * 1.7); const col = ['255,210,90', '255,120,80', '140,220,120', '255,240,200'][i % 4];
    ctx.fillStyle = rad(ctx, x, y, 1, 22, [[0, `rgba(${col},${.9 * tw})`], [1, `rgba(${col},0)`]]); ctx.fillRect(x - 24, y - 24, 48, 48); circle(ctx, x, y, 4); ctx.fillStyle = `rgba(${col},${.6 + .4 * tw})`; ctx.fill(); });
  for (const [x, y] of [[395, 1268], [685, 1268], [370, 1300], [710, 1300]]) { const f = .8 + .2 * Math.sin(t * 17 + x); ctx.fillStyle = rad(ctx, x, y - 12, 2, 50, [[0, `rgba(255,200,90,${.8 * f})`], [1, 'rgba(255,160,60,0)']]); ctx.fillRect(x - 50, y - 62, 100, 100); }
  ctx.restore();
  for (const [x, y] of [[395, 1268], [685, 1268], [370, 1300], [710, 1300]]) { ellipse(ctx, x, y, 14, 6); ctx.fillStyle = '#b8642a'; ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 4, y - 3); ctx.quadraticCurveTo(x, y - 22 - Math.sin(t * 15 + x) * 3, x + 4, y - 3); ctx.fillStyle = '#ffcf4a'; ctx.fill(); }
}
