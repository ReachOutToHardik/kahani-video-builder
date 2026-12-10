// ---------- painted 2D rooms: a more realistic background under the flat stick figures ----------
// Overrides roomBG, drawSofa, sofaFront, drawBed and drawDesk from env2.js (this file loads after it).
// Each room is painted ONCE into two cached canvases (back wall at depth .85, floor at depth 1) with
// plaster texture, window light, soft shadows and a view outside; only the fan is drawn per frame.

const ROOMS = {};
const R_X0 = -350, R_Y0 = -800, R_W = 1800, R_H = 2150, R_FY = 1236, R_FH = 1020, R_SC = .8;
let NOISE = null;
function noiseTile() {
  if (NOISE) return NOISE;
  const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'), id = g.createImageData(n, n), R = rng(91);
  const grid = (s) => { const m = Math.ceil(n / s) + 1, v = []; for (let i = 0; i < m * m; i++) v.push(R()); return (x, y) => { const gx = x / s, gy = y / s, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, w = (i, j) => v[((j % (m - 1)) * m + (i % (m - 1)))], sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return lerp(lerp(w(x0, y0), w(x0 + 1, y0), sx), lerp(w(x0, y0 + 1), w(x0 + 1, y0 + 1), sx), sy); }; };
  const oct = [grid(64), grid(32), grid(16), grid(8), grid(4)], amp = [.35, .25, .18, .12, .1];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; oct.forEach((f, k) => v += f(x, y) * amp[k]); v = 128 + (v - .5) * 150 + (R() - .5) * 28; const i = (y * n + x) * 4; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0); NOISE = cv; return cv;
}
function texture(c, x, y, w, h, alpha, mode = 'multiply', scale = 1.6) {
  c.save(); c.globalCompositeOperation = mode; c.globalAlpha = alpha; c.translate(x, y); c.scale(scale, scale);
  c.fillStyle = c.createPattern(noiseTile(), 'repeat'); c.fillRect(0, 0, w / scale, h / scale); c.restore();
}
function softShadow(c, draw, blur, col = 'rgba(25,12,6,.35)') { c.save(); c.filter = `blur(${blur}px)`; c.fillStyle = col; draw(); c.fill(); c.restore(); }
function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
function rad(c, x, y, r0, r1, stops) { const g = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
const shade = (col, k) => (k >= 0 ? mix(col, '#ffffff', k) : mix(col, '#000000', -k));

// ---- the view out of the window ----
function paintOutside(c, x, y, w, h, night, sunIn) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = night ? lin(c, 0, y, 0, y + h, [[0, '#0b1430'], [1, '#26315a']]) : lin(c, 0, y, 0, y + h, [[0, '#6fb2e6'], [.7, '#bfe0f2'], [1, '#e9eef0']]);
  c.fillRect(x, y, w, h);
  const R = rng(17);
  if (night) { for (let i = 0; i < 25; i++) { circle(c, x + R() * w, y + R() * h * .5, R() * 1.8 + .6); c.fillStyle = `rgba(255,255,255,${.4 + R() * .5})`; c.fill(); }
    circle(c, x + w * .72, y + h * .2, 26); c.fillStyle = '#fff6d6'; c.fill(); c.fillStyle = rad(c, x + w * .72, y + h * .2, 20, 110, [[0, 'rgba(255,245,210,.35)'], [1, 'rgba(255,245,210,0)']]); c.fillRect(x, y, w, h); }
  else { c.fillStyle = 'rgba(255,255,255,.9)'; for (const [cx, cy, s] of [[.25, .18, 1], [.7, .12, .7]]) { for (let k = 0; k < 5; k++) { ellipse(c, x + w * cx + (k - 2) * 26 * s, y + h * cy + Math.sin(k) * 6, 34 * s, 18 * s); c.fill(); } } }
  // neighbouring buildings: plastered blocks, small windows, a black rooftop water tank, wires
  const cols = night ? ['#2b2f48', '#353a57', '#262a40'] : ['#e8c9a0', '#d9a98a', '#c7d1c4', '#f0dcc0', '#c9b6d8'];
  let bx = x - 20, k = 0;
  while (bx < x + w) {
    const bw = 90 + R() * 90, bh = h * (.35 + R() * .3), by = y + h - bh, col = cols[k++ % cols.length];
    c.fillStyle = col; c.fillRect(bx, by, bw, bh);
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(bx + bw * .78, by, bw * .22, bh);
    c.fillStyle = shade(col, -.12); c.fillRect(bx - 2, by - 6, bw + 4, 8);
    for (let r = 0; r < 6; r++) for (let q = 0; q < 3; q++) { const wx2 = bx + 14 + q * (bw - 28) / 2.6, wy2 = by + 18 + r * 46; if (wy2 > y + h - 20) continue; const lit = night && R() > .55;
      c.fillStyle = lit ? '#ffd27a' : (night ? '#1a1d30' : shade(col, -.35)); c.fillRect(wx2, wy2, 18, 24); if (!night) { c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(wx2, wy2, 18, 4); } }
    if (R() > .45) { const tx = bx + bw * .3; c.fillStyle = night ? '#121320' : '#2b2b2e'; c.fillRect(tx, by - 46, 40, 40); ellipse(c, tx + 20, by - 46, 20, 6); c.fill(); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(tx + 6, by - 44, 5, 36); }
    bx += bw - 4;
  }
  // a neem tree on one side
  const tx = x + w * .12, ty = y + h * .62;
  c.fillStyle = night ? '#1a2a22' : '#5b3b22'; c.fillRect(tx - 8, ty, 16, h);
  for (let i = 0; i < 26; i++) { const a = R() * TAU, d = R() * 70; circle(c, tx + Math.cos(a) * d * 1.2, ty - 40 + Math.sin(a) * d * .8, 22 + R() * 18); c.fillStyle = night ? mix('#1f3a2a', '#0e1a14', R()) : mix('#4f8f3a', '#2f6a2a', R()); c.fill(); }
  for (let i = 0; i < 10; i++) { circle(c, tx - 30 + R() * 50, ty - 80 + R() * 40, 10 + R() * 8); c.fillStyle = night ? 'rgba(80,110,90,.25)' : 'rgba(170,220,120,.35)'; c.fill(); }
  // electric wires sagging across
  c.strokeStyle = night ? 'rgba(10,10,20,.8)' : 'rgba(40,40,45,.75)'; c.lineWidth = 2;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x, y + h * (.32 + i * .05)); c.quadraticCurveTo(x + w / 2, y + h * (.42 + i * .06), x + w, y + h * (.3 + i * .05)); c.stroke(); }
  // haze, and the glass catching the light
  c.fillStyle = night ? 'rgba(20,30,60,.18)' : 'rgba(255,255,255,.18)'; c.fillRect(x, y, w, h);
  if (sunIn) { c.fillStyle = rad(c, x + w * .85, y + h * .15, 10, w, [[0, 'rgba(255,248,215,.95)'], [.15, 'rgba(255,236,180,.5)'], [1, 'rgba(255,230,170,0)']]); c.fillRect(x, y, w, h); }
  c.restore();
}

// ---- one window: a recess in a thick wall, wooden frame, glass, grill, sill, curtains ----
function paintWindow(c, wx, wy, night, o) {
  const w = 350, h = 430, x = wx - w / 2, y = wy - h / 2, d = 26;
  softShadow(c, () => rrect(c, x - 18 + 12, y - 18 + 16, w + 36, h + 52, 10), 22, night ? 'rgba(0,0,10,.45)' : 'rgba(80,40,10,.28)');
  rrect(c, x - 18, y - 18, w + 36, h + 46, 8); c.fillStyle = night ? '#1e2440' : shade(o.wall, -.06); c.fill();             // the reveal
  paintOutside(c, x, y, w, h, night, o.sunIn);
  c.fillStyle = night ? 'rgba(0,0,0,.25)' : 'rgba(90,50,20,.18)'; path(c, [[x - 18, y - 18], [x + w + 18, y - 18], [x + w, y], [x, y]]); c.fill();      // top reveal in shade
  path(c, [[x - 18, y - 18], [x, y], [x, y + h], [x - 18, y + h + 28]]); c.fillStyle = night ? 'rgba(0,0,0,.18)' : 'rgba(90,50,20,.1)'; c.fill();
  // wooden frame with a bevel
  const wood = night ? '#2a2026' : '#7a4a2a';
  c.lineJoin = 'miter'; c.strokeStyle = wood; c.lineWidth = 14; c.strokeRect(x + 7, y + 7, w - 14, h - 14);
  c.strokeStyle = shade(wood, .25); c.lineWidth = 3; c.strokeRect(x + 1, y + 1, w - 2, h - 2);
  c.fillStyle = wood; c.fillRect(wx - 6, y, 12, h); c.fillRect(x, wy - 6, w, 12);
  // grill: square iron bars with a highlight
  for (let i = 1; i < 6; i++) { const gx = x + i * w / 6; c.fillStyle = night ? '#0c0d14' : '#3a3a40'; c.fillRect(gx - 3, y + 8, 6, h - 16); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(gx - 3, y + 8, 2, h - 16); }
  // glass sheen
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.globalCompositeOperation = 'screen'; c.fillStyle = 'rgba(255,255,255,.12)';
  path(c, [[x + w * .15, y], [x + w * .38, y], [x + w * .05, y + h], [x - w * .2, y + h]]); c.fill(); c.restore();
  // sill
  rrect(c, x - 34, y + h + 18, w + 68, 22, 4); c.fillStyle = night ? '#2a3050' : shade(o.wall, .12); c.fill();
  c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x - 34, y + h + 36, w + 68, 6);
  // curtain rod and two curtains with folds
  const cc = night ? mix(o.curtain, '#140a20', .6) : o.curtain;
  for (const s of [-1, 1]) {
    const cx0 = wx + s * 175, cx1 = wx + s * 275, top = y - 52, bot = y + h + 70;
    softShadow(c, () => { c.beginPath(); c.rect(Math.min(cx0, cx1) + 10, top + 10, 100, bot - top); }, 14, 'rgba(40,10,10,.3)');
    c.beginPath(); c.moveTo(cx0, top); c.quadraticCurveTo(wx + s * 150, wy + 40, cx0 + s * 16, bot); c.lineTo(cx1, bot); c.lineTo(cx1, top); c.closePath();
    const g = c.createLinearGradient(Math.min(cx0, cx1), 0, Math.max(cx0, cx1), 0);
    for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, i % 2 ? shade(cc, -.28) : shade(cc, .1));
    c.fillStyle = g; c.fill();
    c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(Math.min(cx0, cx1), bot - 16, 100, 6);
    texture(c, Math.min(cx0, cx1), top, 110, bot - top, .12);
  }
  c.fillStyle = night ? '#1a1820' : '#5a3a22'; rrect(c, wx - 300, y - 62, 600, 14, 7); c.fill();
  for (const ex of [wx - 305, wx + 293]) { circle(c, ex + 6, y - 55, 12); c.fillStyle = night ? '#2a2530' : '#c79a3a'; c.fill(); }
}
function paintPhoto(c, px, py, night) {
  softShadow(c, () => rrect(c, px - 82 + 10, py - 102 + 14, 164, 204, 6), 14, night ? 'rgba(0,0,0,.5)' : 'rgba(60,30,10,.35)');
  rrect(c, px - 82, py - 102, 164, 204, 6); c.fillStyle = lin(c, px - 82, py - 102, px + 82, py + 102, [[0, '#a8743e'], [.5, '#6a4022'], [1, '#4a2a16']]); c.fill();
  rrect(c, px - 62, py - 82, 124, 164, 3); c.fillStyle = lin(c, 0, py - 82, 0, py + 82, [[0, '#e8dcc0'], [1, '#c9b38c']]); c.fill();
  c.fillStyle = 'rgba(70,45,25,.55)'; circle(c, px, py - 22, 28); c.fill(); c.beginPath(); c.arc(px, py + 70, 46, Math.PI, 0); c.fill();
  texture(c, px - 62, py - 82, 124, 164, .2);
  for (let i = 0; i < 13; i++) { const a = Math.PI * (.02 + i * .08), gx = px + Math.cos(a) * 96, gy = py - 98 + Math.sin(a) * 66; circle(c, gx, gy, 12);
    c.fillStyle = rad(c, gx - 3, gy - 4, 1, 13, [[0, i % 2 ? '#ffd04a' : '#ffb03a'], [1, i % 2 ? '#e08a10' : '#d0600a']]); c.fill(); }
  if (night) { c.fillStyle = 'rgba(10,15,40,.55)'; c.fillRect(px - 110, py - 110, 220, 260); }
}
function paintShelf(c, x, y, night) {
  softShadow(c, () => c.rect(x - 90, y + 14, 180, 14), 8, 'rgba(60,30,10,.35)');
  c.fillStyle = lin(c, 0, y, 0, y + 16, [[0, '#9a6a3a'], [1, '#5a3a20']]); c.fillRect(x - 95, y, 190, 16);
  // a brass diya, a small idol shape, two books
  c.fillStyle = lin(c, x - 70, 0, x - 30, 0, [[0, '#f2c25a'], [1, '#a8741c']]); ellipse(c, x - 50, y - 10, 22, 10); c.fill();
  c.fillStyle = rad(c, x - 50, y - 30, 2, 26, [[0, 'rgba(255,230,140,.9)'], [1, 'rgba(255,180,60,0)']]); c.fillRect(x - 80, y - 60, 60, 50);
  ellipse(c, x - 50, y - 24, 4, 9); c.fillStyle = '#ffdb7a'; c.fill();
  c.fillStyle = lin(c, x - 15, 0, x + 15, 0, [[0, '#f0a050'], [1, '#b0601a']]); ellipse(c, x, y - 22, 14, 22); c.fill(); circle(c, x, y - 52, 11); c.fill();
  [['#7a2a2a', 0], ['#2a4a7a', 1]].forEach(([col, i]) => { c.fillStyle = lin(c, x + 40 + i * 20, 0, x + 58 + i * 20, 0, [[0, shade(col, .2)], [1, shade(col, -.2)]]); c.fillRect(x + 40 + i * 20, y - 58 + i * 6, 18, 58 - i * 6); });
  if (night) { c.fillStyle = 'rgba(10,15,40,.5)'; c.fillRect(x - 100, y - 80, 200, 100); }
}
function paintTubeLight(c, x, y, on, night) {
  if (on) { c.fillStyle = rad(c, x, y, 10, 380, [[0, 'rgba(235,245,255,.35)'], [1, 'rgba(235,245,255,0)']]); c.fillRect(x - 400, y - 300, 800, 600); }
  rrect(c, x - 150, y - 10, 300, 20, 6); c.fillStyle = night ? '#3a4058' : '#e9e6de'; c.fill();
  rrect(c, x - 135, y - 5, 270, 12, 6); c.fillStyle = on ? '#ffffff' : (night ? '#4a5070' : '#f6f4ee'); c.fill();
}
function paintSwitchboard(c, x, y, night) {
  softShadow(c, () => rrect(c, x - 40 + 4, y - 30 + 6, 80, 60, 4), 5, 'rgba(0,0,0,.25)');
  rrect(c, x - 40, y - 30, 80, 60, 4); c.fillStyle = night ? '#4a5068' : '#f4f2ec'; c.fill();
  for (let i = 0; i < 3; i++) { rrect(c, x - 28 + i * 20, y - 14, 14, 24, 2); c.fillStyle = night ? '#2a3048' : '#d9d6cc'; c.fill(); }
}

// ---- the whole room, painted once ----
function buildRoom(o) {
  const night = o.night || 0, wx = o.winX ?? 790, wy = o.winY ?? 430;
  const wallCol = night ? mix(o.wall || '#e9d0a8', '#1b2338', Math.min(1, night * 1.05)) : (o.wall || '#e9d0a8');
  const oo = Object.assign({}, o, { wall: wallCol, curtain: o.curtain || '#b8392e' });
  const wall = document.createElement('canvas'); wall.width = R_W * R_SC; wall.height = R_H * R_SC; const c = wall.getContext('2d');
  c.scale(R_SC, R_SC); c.translate(-R_X0, -R_Y0);
  // plaster: base, the light from the window falling off across it, the ceiling's shadow, blotches, grain
  c.fillStyle = wallCol; c.fillRect(R_X0, R_Y0, R_W, R_H);
  c.fillStyle = night ? rad(c, wx, wy + 100, 40, 900, [[0, 'rgba(140,170,255,.18)'], [1, 'rgba(140,170,255,0)']]) : rad(c, wx, wy + 60, 60, 1400, [[0, 'rgba(255,244,220,.55)'], [.5, 'rgba(255,236,200,.18)'], [1, 'rgba(255,236,200,0)']]);
  c.fillRect(R_X0, R_Y0, R_W, R_H);
  c.fillStyle = lin(c, 0, 40, 0, 600, [[0, 'rgba(70,40,20,.22)'], [1, 'rgba(70,40,20,0)']]); c.fillRect(R_X0, 40, R_W, 560);
  c.fillStyle = lin(c, 0, 900, 0, 1236, [[0, 'rgba(60,30,15,0)'], [1, 'rgba(60,30,15,.22)']]); c.fillRect(R_X0, 900, R_W, 340);
  c.fillStyle = lin(c, R_X0, 0, R_X0 + R_W, 0, [[0, 'rgba(40,20,10,.25)'], [.25, 'rgba(40,20,10,0)'], [.75, 'rgba(40,20,10,0)'], [1, 'rgba(40,20,10,.25)']]); c.fillRect(R_X0, R_Y0, R_W, R_H);
  const R = rng(5); c.save(); c.filter = 'blur(40px)'; for (let i = 0; i < 26; i++) { ellipse(c, R_X0 + R() * R_W, R() * 1200, 80 + R() * 160, 60 + R() * 120); c.fillStyle = R() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(90,60,30,.05)'; c.fill(); } c.restore();
  texture(c, R_X0, R_Y0, R_W, R_H, night ? .14 : .1);
  // ceiling and cornice
  c.fillStyle = night ? '#141a2c' : shade(wallCol, .1); c.fillRect(R_X0, R_Y0, R_W, 840);
  c.fillStyle = lin(c, 0, 20, 0, 40, [[0, night ? '#20283e' : shade(wallCol, .18)], [1, night ? '#161c30' : shade(wallCol, -.05)]]); c.fillRect(R_X0, 18, R_W, 24);
  c.fillStyle = lin(c, 0, 42, 0, 80, [[0, 'rgba(50,25,10,.3)'], [1, 'rgba(50,25,10,0)']]); c.fillRect(R_X0, 42, R_W, 38);
  // skirting
  c.fillStyle = lin(c, 0, 1196, 0, 1240, [[0, night ? '#2a2c3c' : '#8a6a52'], [1, night ? '#1a1c28' : '#5a4232']]); c.fillRect(R_X0, 1196, R_W, 44);
  c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(R_X0, 1196, R_W, 3);
  // fixtures
  paintWindow(c, wx, wy, night, oo);
  if (o.photo !== false) paintPhoto(c, o.photoX ?? 250, o.photoY ?? 470, night);
  if (o.shelf) paintShelf(c, o.shelf[0], o.shelf[1], night);
  if (o.tube) paintTubeLight(c, o.tube[0], o.tube[1], !!o.tubeOn, night);
  if (o.switchboard) paintSwitchboard(c, o.switchboard[0], o.switchboard[1], night);
  if (night) { c.fillStyle = `rgba(8,12,30,${.35 * night})`; c.fillRect(R_X0, R_Y0, R_W, R_H); }

  // floor: marble tiles in perspective, a soft gloss, the window's light, a rug
  const floor = document.createElement('canvas'); floor.width = R_W * R_SC; floor.height = R_FH * R_SC; const f = floor.getContext('2d');
  f.scale(R_SC, R_SC); f.translate(-R_X0, -R_FY);
  const fl = night ? mix(o.floor || '#d9c4a2', '#161827', Math.min(1, night * 1.05)) : (o.floor || '#d9c4a2');
  f.fillStyle = lin(f, 0, R_FY, 0, R_FY + R_FH, [[0, shade(fl, -.18)], [.35, fl], [1, shade(fl, .08)]]); f.fillRect(R_X0, R_FY, R_W, R_FH);
  const vx = 540, cols = 16, rows = 9, X = (i, yy) => vx + (i - cols / 2) * (60 + (yy - R_FY) * .19), Yr = j => R_FY + Math.pow(j / rows, 1.6) * 1100;
  const TR = rng(23);
  for (let j = 0; j < rows; j++) for (let i = -2; i < cols + 2; i++) {
    const y0 = Yr(j), y1 = Yr(j + 1); path(f, [[X(i, y0), y0], [X(i + 1, y0), y0], [X(i + 1, y1), y1], [X(i, y1), y1]]);
    f.fillStyle = `rgba(${TR() > .5 ? '255,255,255' : '80,50,30'},${.03 + TR() * .05})`; f.fill();
    f.strokeStyle = night ? 'rgba(0,0,0,.35)' : 'rgba(110,80,55,.35)'; f.lineWidth = 2; f.stroke();
  }
  f.save(); f.globalAlpha = night ? .06 : .1; f.strokeStyle = night ? '#9aa0c0' : '#8a7058'; f.lineWidth = 1.5;
  for (let i = 0; i < 40; i++) { let px = R_X0 + TR() * R_W, py = R_FY + TR() * R_FH; f.beginPath(); f.moveTo(px, py); for (let k = 0; k < 6; k++) { px += 30 + TR() * 50; py += (TR() - .5) * 30; f.lineTo(px, py); } f.stroke(); }
  f.restore();
  texture(f, R_X0, R_FY, R_W, R_FH, .08);
  // the wall reflected faintly in the polished floor, and contact shadow at the wall line
  f.fillStyle = lin(f, 0, R_FY, 0, R_FY + 160, [[0, night ? 'rgba(0,0,10,.5)' : 'rgba(60,30,15,.35)'], [1, 'rgba(60,30,15,0)']]); f.fillRect(R_X0, R_FY, R_W, 160);
  const wl = night ? 'rgba(140,170,255,' : 'rgba(255,240,205,', lightA = night ? .16 : (o.sunIn ? .5 : .32);
  f.save(); f.filter = 'blur(26px)'; f.globalCompositeOperation = night ? 'screen' : 'soft-light';
  path(f, [[wx - 160, R_FY + 40], [wx + 160, R_FY + 40], [wx + 330, R_FY + 520], [wx - 60, R_FY + 520]]); f.fillStyle = wl + lightA + ')'; f.fill();
  f.restore();
  f.save(); f.globalCompositeOperation = night ? 'screen' : 'overlay'; f.fillStyle = rad(f, wx, R_FY + 200, 20, 700, [[0, wl + (night ? .1 : .25) + ')'], [1, wl + '0)']]); f.fillRect(R_X0, R_FY, R_W, R_FH); f.restore();
  if (o.rug) { const [rx, rw] = o.rug, t0 = R_FY + 120, t1 = R_FY + 420;
    softShadow(f, () => path(f, [[rx - rw / 2 + 6, t0 + 8], [rx + rw / 2 + 6, t0 + 8], [rx + rw * .62 + 6, t1 + 8], [rx - rw * .62 + 6, t1 + 8]]), 6, 'rgba(40,20,10,.35)');
    path(f, [[rx - rw / 2, t0], [rx + rw / 2, t0], [rx + rw * .62, t1], [rx - rw * .62, t1]]); f.fillStyle = night ? '#2a1828' : '#9a2f2a'; f.fill();
    path(f, [[rx - rw / 2 + 26, t0 + 16], [rx + rw / 2 - 26, t0 + 16], [rx + rw * .62 - 34, t1 - 20], [rx - rw * .62 + 34, t1 - 20]]); f.fillStyle = night ? '#1a2034' : '#d8a64a'; f.fill();
    path(f, [[rx - rw / 2 + 50, t0 + 32], [rx + rw / 2 - 50, t0 + 32], [rx + rw * .62 - 64, t1 - 40], [rx - rw * .62 + 64, t1 - 40]]); f.fillStyle = night ? '#24182a' : '#7a2430'; f.fill();
    for (let k = 0; k < 7; k++) { const yy = lerp(t0 + 50, t1 - 60, k / 6), ww = lerp(rw / 2 - 70, rw * .62 - 90, k / 6); f.fillStyle = night ? 'rgba(120,120,160,.15)' : 'rgba(230,190,110,.5)'; for (let q = -3; q <= 3; q++) { path(f, [[rx + q * ww / 3.5, yy - 10], [rx + q * ww / 3.5 + 12, yy], [rx + q * ww / 3.5, yy + 10], [rx + q * ww / 3.5 - 12, yy]]); f.fill(); } }
    texture(f, rx - rw, t0, rw * 2, t1 - t0, .2); }
  if (night) { f.fillStyle = `rgba(6,8,22,${.3 * night})`; f.fillRect(R_X0, R_FY, R_W, R_FH); }
  return { wall, floor };
}
function roomBG(ctx, cam, t, o = {}) {
  const key = JSON.stringify([o.night || 0, o.winX, o.winY, o.photo, o.photoX, o.photoY, o.wall, o.floor, o.sunIn, o.shelf, o.tube, o.tubeOn, o.switchboard, o.rug, o.curtain]);
  const R = ROOMS[key] || (ROOMS[key] = buildRoom(o));
  applyCam(ctx, cam, .85); ctx.drawImage(R.wall, R_X0, R_Y0, R_W, R_H);
  if (o.fan !== false) drawFanReal(ctx, o.fanX ?? 540, o.fanY ?? 150, t, o.night || 0);
  applyCam(ctx, cam, 1); ctx.drawImage(R.floor, R_X0, R_FY, R_W, R_FH);
}
function drawFanReal(ctx, fx, fy, t, night) {
  const metal = night ? '#2a2f44' : '#cfd2d8';
  ctx.fillStyle = lin(ctx, fx - 6, 0, fx + 6, 0, [[0, shade(metal, .2)], [1, shade(metal, -.3)]]); ctx.fillRect(fx - 6, 30, 12, fy - 40);
  ctx.save(); ctx.translate(fx, fy); ctx.scale(1, .26);
  for (let i = 0; i < 3; i++) { const a = t * 9 + i * TAU / 3; ctx.save(); ctx.rotate(a); rrect(ctx, 30, -28, 310, 56, 28); ctx.fillStyle = lin(ctx, 0, -28, 0, 28, [[0, night ? '#3a405a' : '#f4f1ea'], [1, night ? '#20253a' : '#b9b4aa']]); ctx.fill(); ctx.restore(); }
  ctx.restore();
  ellipse(ctx, fx, fy, 50, 24); ctx.fillStyle = lin(ctx, 0, fy - 24, 0, fy + 24, [[0, shade(metal, .3)], [1, shade(metal, -.35)]]); ctx.fill();
}

// an open doorway: a moulded wooden frame, a dim hallway beyond, the open door leaf seen edge-on
function drawDoorway(ctx, x, y, w, h) {
  softShadow(ctx, () => ctx.rect(x + 14, y + 14, w, h), 16, 'rgba(60,30,10,.35)');
  ctx.fillStyle = lin(ctx, x, y, x + w, y + h, [[0, '#3a2a22'], [1, '#1c1410']]); ctx.fillRect(x, y, w, h);
  ctx.fillStyle = lin(ctx, 0, y + h * .7, 0, y + h, [[0, 'rgba(255,220,170,0)'], [1, 'rgba(255,220,170,.12)']]); ctx.fillRect(x, y + h * .7, w, h * .3);
  ctx.fillStyle = 'rgba(255,230,190,.08)'; path(ctx, [[x + w * .55, y], [x + w, y], [x + w, y + h], [x + w * .7, y + h]]); ctx.fill();
  for (const [fx, fw] of [[x - 26, 26], [x + w, 26]]) { ctx.fillStyle = lin(ctx, fx, 0, fx + fw, 0, [[0, '#a8743e'], [.5, '#7a4a26'], [1, '#4a2a14']]); ctx.fillRect(fx, y - 26, fw, h + 26); }
  ctx.fillStyle = lin(ctx, 0, y - 30, 0, y, [[0, '#b0804a'], [1, '#5a3418']]); ctx.fillRect(x - 34, y - 30, w + 68, 30);
  ctx.fillStyle = lin(ctx, x + w + 26, 0, x + w + 60, 0, [[0, '#6a3e1e'], [1, '#8a5a32']]); path(ctx, [[x + w + 26, y], [x + w + 62, y + 22], [x + w + 62, y + h - 18], [x + w + 26, y + h]]); ctx.fill();
  circle(ctx, x + w + 50, y + h * .52, 7); ctx.fillStyle = '#d9b04a'; ctx.fill();
  texture(ctx, x - 34, y - 30, w + 100, h + 30, .14);
}

// ---- furniture, shaded to sit in the painted room ----
function drawSofa(ctx, x, y, w, col = '#7e2634') {
  softShadow(ctx, () => ellipse(ctx, x + 10, y + 140, w * .62, 36), 16, 'rgba(30,12,6,.45)');
  const edge = shade(col, -.45);
  rrect(ctx, x - w / 2, y - 262, w, 210, 44); ctx.fillStyle = lin(ctx, 0, y - 262, 0, y - 52, [[0, shade(col, .16)], [.55, col], [1, shade(col, -.3)]]); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = edge; ctx.stroke();
  for (let i = 0; i < 3; i++) { const cx = x - w / 2 + 34 + i * (w - 68) / 3; rrect(ctx, cx + 4, y - 236, (w - 68) / 3 - 8, 168, 30); ctx.fillStyle = lin(ctx, 0, y - 236, 0, y - 68, [[0, shade(col, .22)], [1, shade(col, -.18)]]); ctx.fill(); ctx.strokeStyle = shade(col, -.35); ctx.lineWidth = 2.5; ctx.stroke(); }
  rrect(ctx, x - w / 2 + 10, y - 72, w - 20, 124, 24); ctx.fillStyle = lin(ctx, 0, y - 72, 0, y + 52, [[0, shade(col, .28)], [.4, shade(col, .08)], [1, shade(col, -.3)]]); ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 1; i < 3; i++) { const sx = x - w / 2 + i * w / 3; ctx.fillStyle = 'rgba(30,5,10,.35)'; ctx.fillRect(sx - 2, y - 66, 4, 110); }
  for (const ax of [x - w / 2 - 26, x + w / 2 - 44]) { rrect(ctx, ax, y - 156, 70, 236, 32); ctx.fillStyle = lin(ctx, ax, 0, ax + 70, 0, [[0, shade(col, .18)], [.5, shade(col, -.02)], [1, shade(col, -.38)]]); ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 3; ctx.stroke(); }
  texture(ctx, x - w / 2 - 30, y - 262, w + 60, 350, .18);
  for (const s of [-1, 1]) { rrect(ctx, x + s * (w / 2 - 40) - 10, y + 78, 20, 58, 6); ctx.fillStyle = lin(ctx, 0, y + 78, 0, y + 136, [[0, '#6a4428'], [1, '#2e1a0e']]); ctx.fill(); }
}
function sofaFront(ctx, x, y, w, col = '#7e2634') {
  rrect(ctx, x - w / 2 + 10, y + 8, w - 20, 72, 18); ctx.fillStyle = lin(ctx, 0, y + 8, 0, y + 80, [[0, shade(col, .05)], [1, shade(col, -.38)]]); ctx.fill(); ctx.strokeStyle = shade(col, -.45); ctx.lineWidth = 3; ctx.stroke();
  texture(ctx, x - w / 2 + 10, y + 8, w - 20, 72, .16);
}
function drawBed(ctx, x, y, w, night = 0) {
  const dk = v => (night ? mix(v, '#0b0f1e', night) : v);
  softShadow(ctx, () => ellipse(ctx, x, y + 108, w * .6, 26), 14, 'rgba(0,0,10,.5)');
  rrect(ctx, x - w / 2 - 24, y - 250, 44, 352, 10); ctx.fillStyle = lin(ctx, x - w / 2 - 24, 0, x - w / 2 + 20, 0, [[0, dk('#8a5a32')], [1, dk('#4a2e18')]]); ctx.fill();
  rrect(ctx, x - w / 2, y - 40, w, 140, 14); ctx.fillStyle = lin(ctx, 0, y - 40, 0, y + 100, [[0, dk('#7a4a28')], [1, dk('#3a2412')]]); ctx.fill();
  rrect(ctx, x - w / 2 + 8, y - 96, w - 16, 84, 30); ctx.fillStyle = lin(ctx, 0, y - 96, 0, y - 12, [[0, dk('#5a8fd6')], [1, dk('#2a4a8a')]]); ctx.fill();
  ctx.save(); rrect(ctx, x - w / 2 + 8, y - 96, w - 16, 84, 30); ctx.clip(); for (let i = 0; i < 14; i++) { ellipse(ctx, x - w / 2 + 40 + i * 62, y - 54 + (i % 2) * 16, 10, 7); ctx.fillStyle = dk('#ffd060'); ctx.globalAlpha = .7; ctx.fill(); } ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(0,0,20,.25)'; for (let k = 0; k < 5; k++) ctx.fillRect(x - w / 2 + 80 + k * 140, y - 96, 6, 84); ctx.restore();
  rrect(ctx, x - w / 2 + 28, y - 140, 180, 62, 28); ctx.fillStyle = lin(ctx, 0, y - 140, 0, y - 78, [[0, dk('#f6eedc')], [1, dk('#c9bea6')]]); ctx.fill();
  texture(ctx, x - w / 2 - 24, y - 250, w + 48, 360, .14);
}
function drawDesk(ctx, x, y, w, open = 1) {
  softShadow(ctx, () => ellipse(ctx, x, y + 236, w * .55, 22), 12, 'rgba(40,20,10,.4)');
  for (const s of [-1, 1]) { rrect(ctx, x + s * (w / 2 - 30) - 12, y, 24, 232, 6); ctx.fillStyle = lin(ctx, 0, y, 0, y + 232, [[0, '#6a3e1e'], [1, '#3a200e']]); ctx.fill(); }
  rrect(ctx, x - w / 2, y - 30, w, 34, 6); ctx.fillStyle = lin(ctx, 0, y - 30, 0, y + 4, [[0, '#b07a44'], [1, '#6a3e1e']]); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x - w / 2 + 6, y - 28, w - 12, 4);
  const bc = ['#b8342a', '#2a56b0', '#3a8a4a'];
  bc.forEach((c, i) => { rrect(ctx, x - w / 2 + 40 + i * 6, y - 60 - i * 26, 170 - i * 12, 26, 4); ctx.fillStyle = lin(ctx, 0, y - 60 - i * 26, 0, y - 34 - i * 26, [[0, shade(c, .2)], [1, shade(c, -.25)]]); ctx.fill(); ctx.fillStyle = '#f4ecd8'; ctx.fillRect(x - w / 2 + 40 + i * 6 + 160 - i * 12, y - 56 - i * 26, 6, 18); });
  ctx.save(); ctx.translate(x + 90, y - 34);
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 70, -18 * open, s * 140, -6 * open); ctx.lineTo(s * 140, 6); ctx.quadraticCurveTo(s * 70, -4, 0, 8); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, -18, 0, 8, [[0, '#fffaf0'], [1, '#d9cfb8']]); ctx.fill(); for (let k = 1; k < 5; k++) line(ctx, s * 30, -k * 2 * open + 4, s * 120, -k * 2 * open, 2, 'rgba(40,40,60,.3)'); }
  ctx.restore();
}
