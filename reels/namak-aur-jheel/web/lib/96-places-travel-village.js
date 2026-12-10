// ---------- more places: railway platform, temple, village courtyard, rooftop, hostel room, sabzi mandi, ATM, train coach ----------
// Same conventions as 95-more-places.js: paintX(c) paints once (drawPlace caches it), wall meets floor at y ≈ 1250,
// people stand at y ≈ 1740 (s ≈ 620). The default camera {540, 1240, 1.15} sees x ≈ 70–1010, y ≈ 400–2075,
// so the important things in each place sit inside that window.

// ---- railway platform: a canopy on pillars, a yellow station board, the tracks behind, our platform in front ----
function paintPlatform(c, name = 'रामपुर जंक्शन', nameEn = 'RAMPUR JN.') {
  const R = rng(101);
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1000, [[0, '#8cc4e8'], [1, '#eef4f0']]); c.fillRect(ST_X0, ST_Y0, ST_W, 1500);
  for (let x = ST_X0; x < ST_X0 + ST_W;) { const w = 100 + R() * 140, h = 120 + R() * 200; c.fillStyle = mix('#c8c0b0', '#b0b8c0', R()); c.fillRect(x, 960 - h, w, h); x += w + 10; }
  for (let k = 0; k < 10; k++) { circle(c, ST_X0 + 80 + k * 260, 930, 70 + R() * 30); c.fillStyle = mix('#4f8f3a', '#6aa04a', R()); c.fill(); }
  c.fillStyle = '#c8b89a'; c.fillRect(ST_X0, 960, ST_W, 70); c.fillStyle = '#f2f2ea'; c.fillRect(ST_X0, 1022, ST_W, 8);     // the far platform
  c.fillStyle = lin(c, 0, 1030, 0, 1250, [[0, '#6a6258'], [1, '#7a7064']]); c.fillRect(ST_X0, 1030, ST_W, 220); texture(c, ST_X0, 1030, ST_W, 220, .3);
  for (let x = ST_X0; x < ST_X0 + ST_W; x += 46) { c.fillStyle = '#5a3a24'; c.fillRect(x, 1150, 30, 50); }
  for (const ry of [1150, 1192]) { c.fillStyle = '#5a5e66'; c.fillRect(ST_X0, ry, ST_W, 10); c.fillStyle = '#c8ccd4'; c.fillRect(ST_X0, ry, ST_W, 3); }
  // our platform: concrete with a yellow edge strip
  c.fillStyle = '#e8c430'; c.fillRect(ST_X0, 1250, ST_W, 22); c.fillStyle = '#d8d4cc'; c.fillRect(ST_X0, 1238, ST_W, 12);
  c.fillStyle = lin(c, 0, 1272, 0, 2400, [[0, '#a8a49c'], [1, '#c4c0b8']]); c.fillRect(ST_X0, 1272, ST_W, 1140); texture(c, ST_X0, 1272, ST_W, 1140, .14);
  for (let i = -16; i <= 16; i++) line(c, 540 + i * 110, 1272, 540 + i * 380, 2400, 2, 'rgba(80,80,80,.14)');
  // the canopy and its pillars
  c.fillStyle = lin(c, 0, 280, 0, 380, [[0, '#2a6a8a'], [1, '#1f5068']]); c.fillRect(ST_X0, 280, ST_W, 100);
  for (let x = ST_X0; x < ST_X0 + ST_W; x += 30) line(c, x, 284, x, 376, 2, 'rgba(0,0,0,.18)');
  c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(ST_X0, 380, ST_W, 18);
  for (const px of [-260, 260, 1340]) { c.fillStyle = lin(c, px, 0, px + 40, 0, [[0, '#3a7a5a'], [1, '#2a5a42']]); c.fillRect(px, 380, 40, 960); c.fillStyle = '#2a4a3a'; c.fillRect(px - 14, 1320, 68, 24); }
  // station board hanging from the canopy, and a clock
  line(c, 420, 398, 420, 440, 5, '#3a3a40'); line(c, 840, 398, 840, 440, 5, '#3a3a40');
  rrect(c, 360, 440, 540, 170, 8); c.fillStyle = '#f4d21e'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#1a1a1e'; c.stroke();
  text(c, name, 630, 505, 64, '#1a1a1e', INK, 0, 'Poppins', 700); text(c, nameEn, 630, 572, 40, '#1a1a1e', INK, 0, 'Poppins', 700);
  line(c, 1060, 398, 1060, 450, 5, '#3a3a40'); circle(c, 1060, 500, 50); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#1a1a1e'; c.stroke();
  line(c, 1060, 500, 1060, 468, 5, '#1a1a1e'); line(c, 1060, 500, 1084, 508, 5, '#1a1a1e');
}
// a passenger train (blue coaches) on the tracks behind the platform: x = left end, y = rail line (≈ 1200), t moves nothing (slide x yourself)
function drawTrain(ctx, x, y, s, n = 3, col = '#1f4f8a') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (let k = 0; k < n; k++) { const cx = k * 940;
    rrect(ctx, cx, -400, 920, 350, 26); ctx.fillStyle = lin(ctx, 0, -400, 0, -50, [[0, shade(col, .15)], [1, shade(col, -.2)]]); ctx.fill();
    ctx.fillStyle = '#f2ead8'; ctx.fillRect(cx, -150, 920, 26);
    for (let w = 0; w < 6; w++) { rrect(ctx, cx + 130 + w * 120, -330, 90, 110, 8); ctx.fillStyle = '#20303e'; ctx.fill(); for (let b = 1; b < 4; b++) line(ctx, cx + 130 + w * 120, -330 + b * 27, cx + 220 + w * 120, -330 + b * 27, 3, '#8a9098'); }
    rrect(ctx, cx + 30, -340, 70, 270, 6); ctx.fillStyle = shade(col, -.3); ctx.fill(); rrect(ctx, cx + 820, -340, 70, 270, 6); ctx.fill();
    for (const bx of [170, 750]) { ctx.fillStyle = '#2a2a2e'; ctx.fillRect(cx + bx - 90, -60, 180, 30); for (const wx of [-50, 50]) { circle(ctx, cx + bx + wx, -18, 30); ctx.fillStyle = '#1a1a1e'; ctx.fill(); circle(ctx, cx + bx + wx, -18, 12); ctx.fillStyle = '#7a7e86'; ctx.fill(); } }
    if (k < n - 1) { ctx.fillStyle = '#2a2a2e'; ctx.fillRect(cx + 920, -300, 20, 200); } }
  ctx.restore();
}

// ---- a small temple: steps, a saffron shikhara with a flag, a lit doorway, marigold torans, a bell, a peepal tree ----
function paintTemple(c) {
  const R = rng(111);
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1100, [[0, '#f6c88a'], [1, '#fbe8cc']]); c.fillRect(ST_X0, ST_Y0, ST_W, 1700);
  // peepal tree, left
  c.fillStyle = '#6a4a2a'; c.fillRect(-140, 500, 90, 760);
  for (let k = 0; k < 14; k++) { circle(c, -260 + R() * 420, 250 + R() * 360, 90 + R() * 50); c.fillStyle = mix('#3f7a3a', '#5a9a4a', R()); c.fill(); }
  // the shikhara (spire) with ridges, a kalash and a flag
  path(c, [[290, 600], [360, 380], [450, 190], [540, 110], [630, 190], [720, 380], [790, 600]]); c.fillStyle = lin(c, 290, 0, 790, 0, [[0, '#e89a4a'], [.5, '#f6b866'], [1, '#c87a2a']]); c.fill();
  for (let k = 1; k < 8; k++) { const y = 600 - k * 62, half = 250 * (1 - k / 8.5); line(c, 540 - half, y, 540 + half, y, 4, 'rgba(120,60,20,.35)'); }
  circle(c, 540, 96, 22); c.fillStyle = '#e8b030'; c.fill(); line(c, 540, 74, 540, -60, 5, '#5a3a20');
  path(c, [[540, -60], [660, -30], [540, 0]]); c.fillStyle = '#f2781e'; c.fill();
  // the body, doorway and the lamp inside
  c.fillStyle = lin(c, 0, 600, 0, 1100, [[0, '#f6dcae'], [1, '#e6c48e']]); c.fillRect(250, 600, 580, 500); texture(c, 250, 600, 580, 500, .14);
  c.fillStyle = '#c87a2a'; c.fillRect(240, 590, 600, 24); c.fillRect(250, 1060, 580, 20);
  c.beginPath(); c.moveTo(440, 1100); c.lineTo(440, 780); c.quadraticCurveTo(540, 670, 640, 780); c.lineTo(640, 1100); c.closePath(); c.fillStyle = '#3a2414'; c.fill();
  c.fillStyle = rad(c, 540, 980, 10, 160, [[0, 'rgba(255,190,90,.9)'], [1, 'rgba(255,150,60,0)']]); c.fillRect(440, 760, 200, 340);
  ellipse(c, 540, 1010, 26, 9); c.fillStyle = '#c89030'; c.fill(); ellipse(c, 540, 990, 7, 14); c.fillStyle = '#ffe28a'; c.fill();
  // marigold toran across the doorway, a bell
  for (let k = 0; k <= 14; k++) { const p = k / 14, x = 400 + p * 280, y = 690 + Math.sin(p * Math.PI) * 50; circle(c, x, y, 13); c.fillStyle = k % 2 ? '#f6a21e' : '#f2c62e'; c.fill(); }
  line(c, 700, 640, 700, 720, 4, '#5a3a20'); path(c, [[680, 720], [720, 720], [728, 770], [672, 770]]); c.fillStyle = '#c8962e'; c.fill(); circle(c, 700, 778, 7); c.fill();
  // steps and a stone floor
  for (let k = 0; k < 3; k++) { c.fillStyle = shade('#d8cdb8', -k * .05); c.fillRect(220 - k * 40, 1100 + k * 50, 640 + k * 80, 50); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(220 - k * 40, 1146 + k * 50, 640 + k * 80, 4); }
  c.fillStyle = lin(c, 0, 1250, 0, 2400, [[0, '#cfc6b4'], [1, '#e2dacb']]); c.fillRect(ST_X0, 1250, ST_W, 1160);
  for (let y = 1250; y < 2400; y += 110) for (let x = ST_X0; x < ST_X0 + ST_W; x += 160) { c.strokeStyle = 'rgba(90,80,60,.18)'; c.lineWidth = 3; c.strokeRect(x + (y / 110 % 2) * 80, y, 160, 110); }
  // a row of diyas on the bottom step
  for (let k = 0; k < 6; k++) { const x = 300 + k * 96; ellipse(c, x, 1196, 18, 7); c.fillStyle = '#b8602a'; c.fill(); ellipse(c, x, 1182, 5, 10); c.fillStyle = '#ffd25a'; c.fill(); }
}

// ---- a village courtyard (aangan): mud walls with white mandana patterns, a tiled roof edge, a charpai, a tulsi chaura, a hand pump ----
function paintVillage(c) {
  const R = rng(121);
  c.fillStyle = lin(c, 0, ST_Y0, 0, 600, [[0, '#7fbde8'], [1, '#dcecf0']]); c.fillRect(ST_X0, ST_Y0, ST_W, 1000);
  for (let k = 0; k < 8; k++) { circle(c, ST_X0 + 200 + k * 330, 420, 110 + R() * 40); c.fillStyle = mix('#4f8f3a', '#6aaa4a', R()); c.fill(); }
  c.fillStyle = lin(c, 0, 480, 0, 1250, [[0, '#d6a878'], [1, '#c4925e']]); c.fillRect(ST_X0, 480, ST_W, 780); texture(c, ST_X0, 480, ST_W, 780, .3);
  c.fillStyle = '#a8784a'; c.fillRect(ST_X0, 1060, ST_W, 190);
  for (let x = ST_X0; x < ST_X0 + ST_W; x += 50) { path(c, [[x, 1060], [x + 25, 1030], [x + 50, 1060]]); c.fillStyle = '#f6f2e6'; c.fill(); circle(c, x + 25, 1010, 5); c.fill(); }
  // roof edge of clay tiles
  c.fillStyle = '#7a3a1e'; c.fillRect(ST_X0, 430, ST_W, 70);
  for (let x = ST_X0; x < ST_X0 + ST_W; x += 44) { c.beginPath(); c.arc(x + 22, 500, 22, 0, Math.PI); c.fillStyle = '#9a4a2a'; c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; c.stroke(); }
  // a wooden door (left), a small window
  rrect(c, -330, 680, 240, 570, 6); c.fillStyle = '#6a4228'; c.fill(); line(c, -210, 690, -210, 1250, 4, '#3a2414');
  for (let r = 0; r < 5; r++) for (let q = 0; q < 2; q++) { circle(c, -280 + q * 140, 740 + r * 110, 8); c.fillStyle = '#c8a24a'; c.fill(); }
  rrect(c, 120, 640, 160, 130, 6); c.fillStyle = '#2a1e16'; c.fill(); for (let k = 1; k < 4; k++) line(c, 120 + k * 40, 640, 120 + k * 40, 770, 6, '#6a4228');
  c.strokeStyle = '#6a4228'; c.lineWidth = 10; c.strokeRect(120, 640, 160, 130);
  // the charpai (string cot) against the wall
  c.fillStyle = '#6a4228'; c.fillRect(160, 1150, 16, 140); c.fillRect(640, 1150, 16, 140);
  rrect(c, 150, 1120, 520, 40, 6); c.fillStyle = '#8a5a32'; c.fill();
  c.save(); rrect(c, 160, 1124, 500, 32, 4); c.clip(); for (let x = 160; x < 700; x += 18) { line(c, x, 1124, x + 30, 1156, 3, '#e8d6a8'); line(c, x + 30, 1124, x, 1156, 3, '#d8c08a'); } c.restore();
  // tulsi chaura
  rrect(c, 760, 1100, 150, 160, 6); c.fillStyle = '#f2ece0'; c.fill(); c.fillStyle = '#e8762a'; c.fillRect(760, 1100, 150, 20); c.fillRect(760, 1240, 150, 20);
  for (let k = 0; k < 16; k++) { const a = -Math.PI / 2 + (R() - .5) * 2, d = 40 + R() * 70; circle(c, 835 + Math.cos(a) * d * .7, 1090 + Math.sin(a) * d, 16); c.fillStyle = mix('#2f7a3a', '#4f9a4a', R()); c.fill(); }
  // hand pump
  c.fillStyle = '#3a5a7a'; c.fillRect(1000, 1000, 40, 260); rrect(c, 985, 960, 70, 60, 10); c.fill(); line(c, 1040, 980, 1150, 940, 12, '#3a5a7a'); line(c, 990, 1010, 940, 1040, 12, '#3a5a7a');
  // packed-earth floor
  c.fillStyle = lin(c, 0, 1250, 0, 2400, [[0, '#c4a070'], [1, '#d8b888']]); c.fillRect(ST_X0, 1250, ST_W, 1160); texture(c, ST_X0, 1250, ST_W, 1160, .22);
  for (let k = 0; k < 30; k++) { const y = 1300 + R() * 1000; line(c, ST_X0 + R() * ST_W, y, ST_X0 + R() * ST_W, y + 30, 2, 'rgba(120,80,40,.15)'); }
  c.fillStyle = lin(c, 0, 1250, 0, 1320, [[0, 'rgba(60,30,10,.35)'], [1, 'rgba(60,30,10,0)']]); c.fillRect(ST_X0, 1250, ST_W, 70);
}

// ---- a rooftop (chhat): parapet, black water tanks, a clothes line, the city behind; night = 1 for stars and lit windows ----
function paintRooftop(c, night = 1) {
  const R = rng(131), D = v => (night ? mix(v, '#141a36', .45) : v);
  c.fillStyle = night ? lin(c, 0, ST_Y0, 0, 1000, [[0, '#0b1030'], [1, '#2a2a58']]) : lin(c, 0, ST_Y0, 0, 1000, [[0, '#7fbde8'], [1, '#f2e8d8']]); c.fillRect(ST_X0, ST_Y0, ST_W, 1500);
  if (night) { for (let k = 0; k < 90; k++) { circle(c, ST_X0 + R() * ST_W, ST_Y0 + R() * 1100, 1.5 + R() * 2.5); c.fillStyle = `rgba(255,255,240,${.4 + R() * .6})`; c.fill(); }
    c.fillStyle = rad(c, 820, 420, 30, 160, [[0, 'rgba(255,246,214,.35)'], [1, 'rgba(255,246,214,0)']]); c.fillRect(620, 220, 400, 400); circle(c, 820, 420, 46); c.fillStyle = '#fff6d6'; c.fill(); }
  for (let x = ST_X0; x < ST_X0 + ST_W;) { const w = 110 + R() * 160, h = 200 + R() * 380; c.fillStyle = night ? mix('#1c2040', '#2a2a50', R()) : mix('#c8b8a0', '#b8c0c8', R()); c.fillRect(x, 1060 - h, w, h);
    for (let r = 0; r < h / 70 - 1; r++) for (let q = 0; q < Math.floor(w / 50); q++) if (R() > .45) { c.fillStyle = night ? (R() > .5 ? '#ffd27a' : '#f2a85a') : 'rgba(70,90,110,.45)'; c.fillRect(x + 12 + q * 50, 1060 - h + 24 + r * 70, 22, 30); }
    if (R() > .55) { rrect(c, x + w * .3, 1060 - h - 90, 70, 90, 14); c.fillStyle = '#14161c'; c.fill(); }
    x += w + 8; }
  // the near water tank
  rrect(c, 760, 760, 200, 260, 40); c.fillStyle = lin(c, 760, 0, 960, 0, [[0, '#2a2c34'], [.4, '#3a3e48'], [1, '#14161c']]); c.fill();
  for (let k = 1; k < 6; k++) line(c, 764, 760 + k * 43, 956, 760 + k * 43, 3, 'rgba(255,255,255,.07)'); rrect(c, 820, 730, 80, 36, 10); c.fillStyle = '#1a1c22'; c.fill();
  // clothes line with laundry
  c.beginPath(); c.moveTo(-200, 720); c.quadraticCurveTo(250, 800, 700, 730); c.lineWidth = 3; c.strokeStyle = D('#d8d8d8'); c.stroke();
  [[-60, '#d8262e', 0], [120, '#f2c12e', 1], [300, '#2a9ad8', 0], [480, '#f4f0e6', 1]].forEach(([x, col, towel]) => { const y = 720 + Math.sin((x + 200) / 900 * Math.PI) * 60 + 8;
    if (towel) { rrect(c, x - 50, y, 100, 150, 6); c.fillStyle = D(col); c.fill(); }
    else { path(c, [[x - 60, y], [x + 60, y], [x + 80, y + 50], [x + 50, y + 60], [x + 50, y + 170], [x - 50, y + 170], [x - 50, y + 60], [x - 80, y + 50]]); c.fillStyle = D(col); c.fill(); } });
  // parapet and the terrace floor
  c.fillStyle = D('#a49c8c'); c.fillRect(ST_X0, 1040, ST_W, 210); texture(c, ST_X0, 1040, ST_W, 210, .25); c.fillStyle = D('#c4bcac'); c.fillRect(ST_X0, 1020, ST_W, 30);
  c.fillStyle = lin(c, 0, 1250, 0, 2400, [[0, D('#8a8478')], [1, D('#a8a294')]]); c.fillRect(ST_X0, 1250, ST_W, 1160); texture(c, ST_X0, 1250, ST_W, 1160, .2);
  for (let k = 0; k < 6; k++) { let x = ST_X0 + R() * ST_W, y = 1300 + R() * 900; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += 30 + R() * 50; y += (R() - .5) * 40; c.lineTo(x, y); } c.lineWidth = 2; c.strokeStyle = 'rgba(0,0,0,.25)'; c.stroke(); }
  if (night) { line(c, 120, 1020, 120, 860, 4, '#2a2a30'); c.fillStyle = rad(c, 120, 850, 4, 260, [[0, 'rgba(255,210,130,.6)'], [1, 'rgba(255,210,130,0)']]); c.fillRect(-140, 590, 520, 520); circle(c, 120, 850, 14); c.fillStyle = '#ffe8a8'; c.fill(); }
}

// ---- a hostel room: a bunk bed, posters, a study table with a lamp, peeling paint, a barred window ----
function paintHostel(c) {
  const R = rng(141);
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1250, [[0, '#c4d8d0'], [1, '#aec8be']]); c.fillRect(ST_X0, ST_Y0, ST_W, 1700); texture(c, ST_X0, ST_Y0, ST_W, 1700, .14);
  for (let k = 0; k < 7; k++) { c.save(); c.filter = 'blur(6px)'; ellipse(c, ST_X0 + 300 + R() * 2000, 300 + R() * 800, 40 + R() * 60, 20 + R() * 40); c.fillStyle = 'rgba(240,236,224,.7)'; c.fill(); c.restore(); }
  // window with bars and a tree outside
  c.fillStyle = lin(c, 0, 440, 0, 760, [[0, '#8fc8ee'], [1, '#dff0f6']]); c.fillRect(400, 440, 300, 320);
  for (let k = 0; k < 6; k++) { circle(c, 440 + k * 50, 600 + (k % 2) * 50, 70); c.fillStyle = mix('#4f8f3a', '#6aaa4a', R()); c.fill(); }
  c.strokeStyle = '#3a3a40'; c.lineWidth = 12; c.strokeRect(400, 440, 300, 320); for (let k = 1; k < 6; k++) line(c, 400 + k * 50, 440, 400 + k * 50, 760, 5, '#3a3a40');
  // posters
  rrect(c, 130, 430, 150, 200, 4); c.fillStyle = '#1a1a2a'; c.fill(); circle(c, 205, 500, 44); c.fillStyle = '#e8762a'; c.fill(); text(c, 'ROCK', 205, 590, 34, '#f2f2ea', INK, 0, 'Poppins', 700);
  rrect(c, 800, 460, 200, 140, 4); c.fillStyle = '#f2c12e'; c.fill(); text(c, 'DREAM', 900, 510, 40, '#24283a', INK, 0, 'Poppins', 700); text(c, 'BIG', 900, 560, 40, '#24283a', INK, 0, 'Poppins', 700);
  // bunk bed (left)
  c.fillStyle = '#4a5a6a'; c.fillRect(0, 640, 20, 620); c.fillRect(380, 640, 20, 620);
  for (const by of [760, 1080]) { rrect(c, 0, by, 400, 30, 4); c.fillStyle = '#4a5a6a'; c.fill(); rrect(c, 10, by - 40, 380, 44, 14); c.fillStyle = lin(c, 0, by - 40, 0, by, [[0, '#4a6ab8'], [1, '#2a4a8a']]); c.fill(); rrect(c, 20, by - 62, 110, 30, 12); c.fillStyle = '#f2f0ea'; c.fill(); }
  for (let k = 0; k < 6; k++) line(c, 380, 800 + k * 50, 400, 800 + k * 50, 6, '#4a5a6a');
  rrect(c, 100, 1150, 220, 90, 6); c.fillStyle = '#5a6a7a'; c.fill(); rrect(c, 190, 1180, 40, 14, 4); c.fillStyle = '#c8ccd4'; c.fill();   // trunk
  // study table (right) with a lamp and books
  rrect(c, 760, 990, 420, 30, 4); c.fillStyle = '#8a5a32'; c.fill(); c.fillStyle = '#6a4228'; c.fillRect(780, 1020, 20, 230); c.fillRect(1140, 1020, 20, 230);
  for (let k = 0; k < 4; k++) { rrect(c, 1020, 960 - k * 26, 120, 24, 3); c.fillStyle = ['#c0392b', '#2a56b0', '#3a9a4a', '#e8a03a'][k]; c.fill(); }
  line(c, 850, 990, 850, 880, 6, '#2a2a30'); line(c, 850, 880, 910, 840, 6, '#2a2a30'); path(c, [[890, 830], [950, 830], [940, 870], [900, 870]]); c.fillStyle = '#2a2a30'; c.fill();
  rrect(c, 880, 960, 120, 24, 4); c.fillStyle = '#3a3e48'; c.fill();   // a closed laptop
  // mosaic floor
  c.fillStyle = lin(c, 0, 1250, 0, 2400, [[0, '#a8a8a0'], [1, '#c4c4bc']]); c.fillRect(ST_X0, 1250, ST_W, 1160);
  for (let k = 0; k < 600; k++) { c.fillStyle = `rgba(${R() > .5 ? '255,255,255' : '60,60,60'},${.1 + R() * .15})`; c.fillRect(ST_X0 + R() * ST_W, 1250 + Math.pow(R(), 1.3) * 1150, 5, 4); }
  c.fillStyle = lin(c, 0, 1250, 0, 1320, [[0, 'rgba(20,30,30,.35)'], [1, 'rgba(20,30,30,0)']]); c.fillRect(ST_X0, 1250, ST_W, 70);
}

// ---- a sabzi mandi street: two stalls under tarps, heaps of vegetables, shop fronts behind ----
function vegHeap(c, x, y, w, kind) {
  const R = rng(Math.round(x + y)); const col = { tomato: ['#d8262e', '#b81a20'], chilli: ['#3a9a3a', '#2a7a2a'], onion: ['#b85a7a', '#9a4060'], potato: ['#b8905a', '#9a7440'], gobhi: ['#f2eedc', '#dcd6bc'] }[kind];
  const rr = kind === 'chilli' ? 10 : kind === 'gobhi' ? 34 : 22;
  for (let row = 0; row < 4; row++) { const n = Math.floor((w - row * rr * 2) / (rr * 1.8)); for (let k = 0; k < n; k++) { circle(c, x - (n - 1) * rr * .9 + k * rr * 1.8 + (R() - .5) * 4, y - row * rr * 1.5, rr); c.fillStyle = mix(col[0], col[1], R()); c.fill(); if (kind === 'gobhi') { c.lineWidth = 6; c.strokeStyle = '#4a8a3a'; c.stroke(); } } }
}
function paintMandi(c) {
  const R = rng(151);
  c.fillStyle = lin(c, 0, ST_Y0, 0, 600, [[0, '#9ccbe8'], [1, '#f2e8d8']]); c.fillRect(ST_X0, ST_Y0, ST_W, 1000);
  for (let x = ST_X0; x < ST_X0 + ST_W;) { const w = 220 + R() * 160, col = mix('#d8b888', '#c8a8a0', R());
    c.fillStyle = col; c.fillRect(x, 200, w, 1050); texture(c, x, 200, w, 1050, .2);
    rrect(c, x + 20, 260, w - 40, 80, 6); c.fillStyle = ['#2a56b0', '#c0392b', '#3a8a3a', '#e8a03a'][Math.floor(R() * 4)]; c.fill();
    c.fillStyle = '#3a2e26'; c.fillRect(x + 30, 400, w - 60, 420); for (let r = 0; r < 4; r++) line(c, x + 30, 430 + r * 100, x + w - 30, 430 + r * 100, 4, 'rgba(255,255,255,.12)');
    x += w + 6; }
  // two stalls with tarps
  for (const [sx, tarp] of [[260, '#2a6ac8'], [860, '#e8762a']]) {
    line(c, sx - 280, 660, sx - 280, 1250, 10, '#6a4a2a'); line(c, sx + 280, 660, sx + 280, 1250, 10, '#6a4a2a');
    path(c, [[sx - 320, 640], [sx + 320, 640], [sx + 340, 720], [sx - 340, 720]]); c.fillStyle = tarp; c.fill();
    for (let k = 0; k < 10; k++) { c.beginPath(); c.arc(sx - 306 + k * 68, 720, 34, 0, Math.PI); c.fillStyle = shade(tarp, -.15); c.fill(); }
    line(c, sx, 740, sx, 790, 3, '#2a2a30'); c.fillStyle = rad(c, sx, 800, 4, 160, [[0, 'rgba(255,220,140,.55)'], [1, 'rgba(255,220,140,0)']]); c.fillRect(sx - 160, 640, 320, 320); circle(c, sx, 800, 12); c.fillStyle = '#fff2c4'; c.fill();
    rrect(c, sx - 290, 1080, 580, 170, 6); c.fillStyle = '#8a5a32'; c.fill(); for (let k = 0; k < 4; k++) line(c, sx - 290, 1110 + k * 36, sx + 290, 1110 + k * 36, 3, 'rgba(60,30,10,.35)');
  }
  vegHeap(c, 120, 1060, 220, 'tomato'); vegHeap(c, 360, 1060, 200, 'chilli'); vegHeap(c, 740, 1060, 220, 'onion'); vegHeap(c, 980, 1060, 220, 'potato'); vegHeap(c, -120, 1060, 160, 'gobhi');
  c.fillStyle = lin(c, 0, 1250, 0, 2400, [[0, '#b0a088'], [1, '#c8b8a0']]); c.fillRect(ST_X0, 1250, ST_W, 1160); texture(c, ST_X0, 1250, ST_W, 1160, .24);
  for (let k = 0; k < 18; k++) { ellipse(c, ST_X0 + R() * ST_W, 1300 + R() * 1000, 14, 6, R() * 3); c.fillStyle = 'rgba(70,130,50,.5)'; c.fill(); }
  c.fillStyle = lin(c, 0, 1250, 0, 1320, [[0, 'rgba(60,40,20,.35)'], [1, 'rgba(60,40,20,0)']]); c.fillRect(ST_X0, 1250, ST_W, 70);
}
// a vegetable cart (thela), drawn per frame in front of the seller; x centre, y the ground
function sabziCart(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  softShadow(ctx, () => ellipse(ctx, 0, 0, 300, 20), 10, 'rgba(0,0,0,.4)');
  line(ctx, -260, -60, -260, 0, 10, '#4a3420'); line(ctx, 260, -60, 260, 0, 10, '#4a3420');
  rrect(ctx, -300, -250, 600, 50, 6); ctx.fillStyle = '#8a5a32'; ctx.fill(); rrect(ctx, -300, -205, 600, 20, 4); ctx.fillStyle = '#6a4228'; ctx.fill();
  vegHeap(ctx, -150, -268, 230, 'tomato'); vegHeap(ctx, 140, -268, 230, 'onion');
  line(ctx, 300, -225, 420, -260, 12, '#6a4228');
  for (const wx of [-160, 160]) { circle(ctx, wx, -90, 86); ctx.lineWidth = 12; ctx.strokeStyle = '#2a2a2e'; ctx.stroke(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; line(ctx, wx, -90, wx + Math.cos(a) * 80, -90 + Math.sin(a) * 80, 4, '#4a4a50'); } circle(ctx, wx, -90, 12); ctx.fillStyle = '#2a2a2e'; ctx.fill(); }
  ctx.restore();
}

// ---- an ATM booth: the machine (screen at x 420–660, y 600–760), a glass door, a tube light ----
function paintATM(c) {
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1250, [[0, '#eef2f6'], [1, '#dce2ea']]); c.fillRect(ST_X0, ST_Y0, ST_W, 1700); texture(c, ST_X0, ST_Y0, ST_W, 1700, .06);
  c.fillStyle = '#2a4a8a'; c.fillRect(ST_X0, 330, ST_W, 60); text(c, 'ATM', 140, 360, 40, '#ffffff', INK, 0, 'Poppins', 700);
  c.fillStyle = rad(c, 540, 420, 20, 700, [[0, 'rgba(230,245,255,.5)'], [1, 'rgba(230,245,255,0)']]); c.fillRect(-160, 400, 1400, 700);
  rrect(c, 400, 404, 280, 18, 8); c.fillStyle = '#ffffff'; c.fill();
  // the machine
  softShadow(c, () => rrect(c, 390, 520, 320, 740, 16), 16, 'rgba(0,0,0,.35)');
  rrect(c, 380, 500, 320, 760, 16); c.fillStyle = lin(c, 380, 0, 700, 0, [[0, '#b8bec8'], [.5, '#dde2ea'], [1, '#9aa2ae']]); c.fill();
  rrect(c, 410, 590, 260, 180, 8); c.fillStyle = '#1a1c22'; c.fill(); rrect(c, 420, 600, 240, 160, 4); c.fillStyle = lin(c, 0, 600, 0, 760, [[0, '#2a5ab0'], [1, '#1a3a80']]); c.fill();
  rrect(c, 450, 800, 180, 120, 6); c.fillStyle = '#5a606a'; c.fill();
  for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) { rrect(c, 462 + q * 58, 810 + r * 27, 46, 20, 4); c.fillStyle = r === 3 && q === 2 ? '#3a9a4a' : r === 3 && q === 0 ? '#c0392b' : '#e8eaee'; c.fill(); }
  rrect(c, 640, 810, 40, 10, 3); c.fillStyle = '#2a2a2e'; c.fill(); c.fillStyle = '#3a9a4a'; c.fillRect(646, 824, 28, 4);   // card slot
  rrect(c, 450, 960, 180, 20, 4); c.fillStyle = '#2a2a2e'; c.fill();   // cash slot
  // glass door (right), a dustbin full of slips (left)
  rrect(c, 860, 260, 380, 1000, 8); c.fillStyle = 'rgba(40,60,80,.85)'; c.fill(); c.lineWidth = 14; c.strokeStyle = '#8a9098'; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.12)'; path(c, [[900, 280], [980, 280], [880, 900], [870, 900]]); c.fill(); rrect(c, 880, 700, 22, 120, 8); c.fillStyle = '#c8ccd4'; c.fill();
  rrect(c, 960, 600, 140, 50, 6); c.fillStyle = '#f2f2ea'; c.fill(); text(c, 'PUSH', 1030, 626, 30, '#2a2a30', INK, 0, 'Poppins', 700);
  path(c, [[120, 1100], [260, 1100], [245, 1250], [135, 1250]]); c.fillStyle = '#5a606a'; c.fill();
  for (let k = 0; k < 6; k++) { rrect(c, 130 + k * 20, 1080 - (k % 3) * 10, 22, 32, 2); c.fillStyle = '#f6f6f0'; c.fill(); }
  c.fillStyle = lin(c, 0, 1250, 0, 2400, [[0, '#d8dce2'], [1, '#eceff3']]); c.fillRect(ST_X0, 1250, ST_W, 1160);
  for (let i = -16; i <= 16; i++) line(c, 540 + i * 100, 1250, 540 + i * 360, 2400, 2, 'rgba(90,90,110,.14)');
  for (let j = 1; j < 8; j++) { const yy = 1250 + Math.pow(j / 8, 1.6) * 1150; line(c, ST_X0, yy, ST_X0 + ST_W, yy, 2, 'rgba(90,90,110,.14)'); }
  c.fillStyle = lin(c, 0, 1250, 0, 1320, [[0, 'rgba(20,30,50,.25)'], [1, 'rgba(20,30,50,0)']]); c.fillRect(ST_X0, 1250, ST_W, 70);
}
// text on the ATM screen, e.g. atmScreen(ctx, ['Insufficient', 'Balance'], a) ; col for the first line
function atmScreen(ctx, lines, a = 1, col = '#ffffff') {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a;
  lines.forEach((ln, i) => text(ctx, ln, 540, 680 + (i - (lines.length - 1) / 2) * 44, i === 0 ? 34 : 28, i === 0 ? col : '#d8e4ff', INK, 0, 'Poppins', 700));
  ctx.restore();
}

// ---- inside a sleeper train coach, the countryside rushing past the windows ----
// Use trainCoach(ctx, cam, t): it draws the moving view first, then the coach (whose windows are cut out).
function paintCoach(c) {
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1250, [[0, '#cfd8cc'], [1, '#b8c4b6']]); c.fillRect(ST_X0, ST_Y0, ST_W, 1700); texture(c, ST_X0, ST_Y0, ST_W, 1700, .1);
  // upper berth with chains
  rrect(c, ST_X0, 380, ST_W, 70, 6); c.fillStyle = lin(c, 0, 380, 0, 450, [[0, '#3a5a9a'], [1, '#2a4a7a']]); c.fill();
  for (const cx of [-100, 560, 1220]) line(c, cx, 450, cx, 560, 4, '#8a8e96');
  // windows with bars: cut out so the moving view shows through
  for (const wx of [80, 640]) { c.clearRect(wx, 560, 380, 260); }
  for (const wx of [80, 640]) { c.strokeStyle = '#6a7a6a'; c.lineWidth = 16; c.strokeRect(wx, 560, 380, 260); for (let k = 1; k < 6; k++) { c.fillStyle = '#8a9098'; c.fillRect(wx, 560 + k * 43, 380, 6); } }
  // the lower berth (blue rexine) and backrest
  rrect(c, ST_X0, 860, ST_W, 230, 10); c.fillStyle = lin(c, 0, 860, 0, 1090, [[0, '#4a6ab0'], [1, '#2a4a8a']]); c.fill();
  for (let x = ST_X0; x < ST_X0 + ST_W; x += 300) line(c, x, 870, x, 1080, 3, 'rgba(0,0,0,.2)');
  rrect(c, ST_X0, 1080, ST_W, 90, 10); c.fillStyle = lin(c, 0, 1080, 0, 1170, [[0, '#5a7ac0'], [1, '#3a5a9a']]); c.fill();
  c.fillStyle = '#5a6a5a'; c.fillRect(ST_X0, 1170, ST_W, 80);
  c.fillStyle = lin(c, 0, 1250, 0, 2400, [[0, '#7a7e78'], [1, '#9a9e98']]); c.fillRect(ST_X0, 1250, ST_W, 1160); texture(c, ST_X0, 1250, ST_W, 1160, .2);
  c.fillStyle = lin(c, 0, 1250, 0, 1320, [[0, 'rgba(20,20,20,.35)'], [1, 'rgba(20,20,20,0)']]); c.fillRect(ST_X0, 1250, ST_W, 70);
}
function trainCoach(ctx, cam, t, night = 0) {
  applyCam(ctx, cam, 1);
  ctx.fillStyle = night ? lin(ctx, 0, 540, 0, 840, [[0, '#0b1030'], [1, '#2a2a58']]) : lin(ctx, 0, 540, 0, 840, [[0, '#8cc4e8'], [1, '#f2ecd8']]); ctx.fillRect(40, 540, 1060, 300);
  const R = rng(7);
  for (let k = 0; k < 14; k++) { const x = ((k * 160 - t * 60) % 2240 + 2240) % 2240 - 200; circle(ctx, x, 760, 90 + (k % 3) * 20); ctx.fillStyle = night ? '#1a2040' : mix('#8ab07a', '#a8c494', (k % 4) / 4); ctx.fill(); }   // far hills, slow
  ctx.fillStyle = night ? '#14182a' : '#c8b46a'; ctx.fillRect(40, 790, 1060, 50);                                                                                                   // fields
  for (let k = 0; k < 8; k++) { const x = ((k * 300 - t * 900) % 2400 + 2400) % 2400 - 300; ctx.fillStyle = night ? '#0a0c16' : '#5a4a3a'; ctx.fillRect(x, 600, 12, 240); line(ctx, x - 300, 620, x, 610, 2, night ? '#2a2a40' : '#3a3a3a'); }   // poles, fast
  drawPlace(ctx, cam, 'coach', paintCoach);
}

// ---- an auto-rickshaw, side view, facing left; x centre, y the ground; t spins the wheels ----
function autoRickshaw(ctx, x, y, s, t = 0, flip = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * flip, s);
  softShadow(ctx, () => ellipse(ctx, 0, 0, 300, 22), 10, 'rgba(0,0,0,.45)');
  c2: {
    ctx.beginPath(); ctx.moveTo(-280, -90); ctx.quadraticCurveTo(-300, -260, -200, -300); ctx.lineTo(-60, -300); ctx.lineTo(-40, -120); ctx.lineTo(240, -120); ctx.lineTo(270, -60); ctx.lineTo(260, -40); ctx.lineTo(-270, -40); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, -300, 0, -40, [[0, '#4aa84a'], [1, '#2a8a3a']]); ctx.fill();
    ctx.fillStyle = '#f2c62e'; ctx.fillRect(-60, -130, 320, 80); ctx.fillRect(-275, -110, 230, 60);
  }
  path(ctx, [[-230, -470], [250, -470], [270, -300], [-200, -300]]); ctx.fillStyle = lin(ctx, 0, -470, 0, -300, [[0, '#2a2a2e'], [1, '#141416']]); ctx.fill();
  line(ctx, -200, -300, -230, -470, 8, '#2a2a2e'); line(ctx, 250, -300, 250, -130, 10, '#2a2a2e');
  path(ctx, [[-220, -440], [-150, -440], [-170, -310], [-205, -310]]); ctx.fillStyle = 'rgba(180,210,230,.6)'; ctx.fill();   // windscreen
  rrect(ctx, 20, -280, 200, 140, 10); ctx.fillStyle = '#1a1a1e'; ctx.fill();                                                    // the cabin opening
  circle(ctx, -270, -150, 16); ctx.fillStyle = '#fff2c4'; ctx.fill();
  for (const wx of [-200, 180]) { ctx.save(); ctx.translate(wx, -45); circle(ctx, 0, 0, 52); ctx.fillStyle = '#1a1a1e'; ctx.fill(); circle(ctx, 0, 0, 22); ctx.fillStyle = '#9aa0aa'; ctx.fill(); ctx.rotate(-t * 9); line(ctx, -18, 0, 18, 0, 5, '#5a5e66'); ctx.restore(); }
  ctx.restore();
}
