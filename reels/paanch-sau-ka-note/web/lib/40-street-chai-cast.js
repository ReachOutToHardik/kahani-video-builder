// ---------- outside the college: a painted street with two chai stalls ----------
// Three cached layers with parallax: FAR (sky, city haze) at depth .45, MID (college, trees, poles) at
// .8, NEAR (footpath, road, both stalls) at 1. Steam, prices, flames and people are drawn per frame.

const ST_X0 = -700, ST_Y0 = -400, ST_W = 2500, ST_H = 2700, ST_SC = .7;
const GROUND = 1250, CURB = 1760;                     // back of the footpath, kerb line
const STALL = { gupta: { x: 270, roof: '#e2b23a', sign: 'गुप्ता टी स्टॉल' }, sharma: { x: 820, roof: '#2f6fb8', sign: 'शर्मा चाय' } };
const STREET = {};
function layerCanvas(paint) {
  const cv = document.createElement('canvas'); cv.width = ST_W * ST_SC; cv.height = ST_H * ST_SC; const c = cv.getContext('2d');
  c.scale(ST_SC, ST_SC); c.translate(-ST_X0, -ST_Y0); paint(c); return cv;
}
function paintFar(c, dusk) {
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1300, dusk ? [[0, '#2a3a78'], [.6, '#e0866a'], [1, '#f6c08a']] : [[0, '#5aa6e6'], [.6, '#a9d4f2'], [1, '#f2ead8']]); c.fillRect(ST_X0, ST_Y0, ST_W, ST_H);
  c.fillStyle = rad(c, 1150, 260, 30, 900, [[0, dusk ? 'rgba(255,190,120,.7)' : 'rgba(255,248,220,.85)'], [.2, 'rgba(255,236,190,.3)'], [1, 'rgba(255,236,190,0)']]); c.fillRect(ST_X0, ST_Y0, ST_W, ST_H);
  const R = rng(4);
  c.fillStyle = 'rgba(255,255,255,.85)'; for (const [cx, cy, s] of [[-200, 160, 1.2], [420, 90, .9], [980, 210, 1.1], [1450, 120, .8]]) for (let k = 0; k < 7; k++) { ellipse(c, cx + (k - 3) * 40 * s, cy + Math.sin(k * 1.7) * 10 * s, 52 * s, 24 * s); c.fill(); }
  // hazy city far away
  let x = ST_X0; while (x < ST_X0 + ST_W) { const w = 70 + R() * 120, h = 120 + R() * 260; c.fillStyle = dusk ? `rgba(70,60,110,${.5 + R() * .2})` : `rgba(150,170,190,${.45 + R() * .2})`; c.fillRect(x, 1000 - h, w, h + 300); x += w + 6; }
  c.fillStyle = dusk ? 'rgba(240,150,110,.25)' : 'rgba(240,236,225,.4)'; c.fillRect(ST_X0, 700, ST_W, 600);
}
function paintMid(c, dusk) {
  const R = rng(9), D = v => (dusk ? mix(v, '#2a2448', .45) : v);
  // the college: a long two-storey facade in cream with red brick bands and arched windows
  const cx0 = -650, cx1 = 1650, top = 420, bot = GROUND + 10;
  softShadow(c, () => c.rect(cx0 + 20, top + 30, cx1 - cx0, bot - top), 30, 'rgba(60,30,10,.25)');
  c.fillStyle = lin(c, 0, top, 0, bot, [[0, D('#efd9b0')], [1, D('#d9bb8c')]]); c.fillRect(cx0, top, cx1 - cx0, bot - top);
  c.fillStyle = D('#b4523a'); c.fillRect(cx0, top, cx1 - cx0, 34); c.fillRect(cx0, 760, cx1 - cx0, 24); c.fillRect(cx0, bot - 60, cx1 - cx0, 60);
  for (let wx = cx0 + 60; wx < cx1 - 80; wx += 150) for (const wy of [520, 860]) {
    c.fillStyle = D('#7a3a2a'); c.beginPath(); c.moveTo(wx, wy + 170); c.lineTo(wx, wy + 50); c.arc(wx + 45, wy + 50, 45, Math.PI, 0); c.lineTo(wx + 90, wy + 170); c.closePath(); c.fill();
    c.fillStyle = lin(c, 0, wy, 0, wy + 170, [[0, dusk ? '#ffcf7a' : '#2a3a4a'], [1, dusk ? '#e0904a' : '#4a5a6a']]); c.beginPath(); c.moveTo(wx + 8, wy + 165); c.lineTo(wx + 8, wy + 52); c.arc(wx + 45, wy + 52, 37, Math.PI, 0); c.lineTo(wx + 82, wy + 165); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(wx + 14, wy + 20, 10, 140);
  }
  texture(c, cx0, top, cx1 - cx0, bot - top, .12);
  // the gate: two pillars, an arch board, an iron gate half open
  const gx = 120, gw = 360;
  for (const px of [gx - 40, gx + gw]) { c.fillStyle = lin(c, px, 0, px + 60, 0, [[0, D('#d9a87a')], [1, D('#9a6a4a')]]); c.fillRect(px, 560, 60, bot - 560); c.fillStyle = D('#b4523a'); c.fillRect(px - 8, 540, 76, 30); }
  c.fillStyle = lin(c, 0, 560, 0, 650, [[0, D('#2a5a3a')], [1, D('#1a3a26')]]); rrect(c, gx - 40, 570, gw + 100, 90, 10); c.fill();
  text(c, 'राजकीय महाविद्यालय', gx + gw / 2 + 10, 615, 48, dusk ? '#ffe8a8' : '#f6e7b8', INK, 0, 'Poppins', 700);
  c.fillStyle = dusk ? '#1a1830' : '#3a4a5a'; c.fillRect(gx + 20, 700, gw - 40, bot - 700);
  c.strokeStyle = D('#2a2a30'); c.lineWidth = 6; for (let k = 0; k <= 10; k++) { c.beginPath(); c.moveTo(gx + 20 + k * (gw - 40) / 10, 760); c.lineTo(gx + 20 + k * (gw - 40) / 10, bot); c.stroke(); }
  c.beginPath(); c.moveTo(gx + 20, 800); c.lineTo(gx + gw - 20, 800); c.moveTo(gx + 20, 1150); c.lineTo(gx + gw - 20, 1150); c.stroke();
  // a gulmohar tree in flower, an electric pole with sagging wires
  const tree = (tx, ty, s) => {
    c.fillStyle = lin(c, tx - 20, 0, tx + 20, 0, [[0, D('#7a5236')], [1, D('#3e2818')]]); path(c, [[tx - 22 * s, GROUND + 20], [tx - 12 * s, ty], [tx + 12 * s, ty], [tx + 24 * s, GROUND + 20]]); c.fill();
    for (let i = 0; i < 70; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 260 * s; circle(c, tx + Math.cos(a) * d * 1.3, ty - 60 * s + Math.sin(a) * d * .55, (26 + R() * 26) * s); c.fillStyle = D(mix('#3f7a32', '#2a5a26', R())); c.fill(); }
    for (let i = 0; i < 90; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 250 * s; circle(c, tx + Math.cos(a) * d * 1.3, ty - 80 * s + Math.sin(a) * d * .5, (6 + R() * 10) * s); c.fillStyle = D(mix('#f0552a', '#ff8a2a', R())); c.fill(); }
    c.fillStyle = 'rgba(255,240,200,.12)'; ellipse(c, tx - 80 * s, ty - 160 * s, 200 * s, 70 * s); c.fill();
  };
  tree(1180, 640, 1.1); tree(-420, 680, 1);
  c.fillStyle = lin(c, 560, 0, 590, 0, [[0, D('#9a9a9a')], [1, D('#5a5a5a')]]); c.fillRect(556, 240, 26, GROUND - 230);
  c.fillStyle = D('#4a4a4a'); c.fillRect(520, 290, 100, 12);
  c.strokeStyle = 'rgba(30,30,35,.8)'; c.lineWidth = 3; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(-700, 250 + k * 18); c.quadraticCurveTo(-60, 360 + k * 24, 560, 294 + k * 3); c.quadraticCurveTo(1100, 380 + k * 20, 1800, 260 + k * 16); c.stroke(); }
  if (dusk) { c.fillStyle = 'rgba(40,20,70,.25)'; c.fillRect(ST_X0, ST_Y0, ST_W, ST_H); }
}
function paintStall(c, s, dusk) {
  const x = s.x, D = v => (dusk ? mix(v, '#2a2448', .4) : v);
  softShadow(c, () => ellipse(c, x, 1478, 230, 34), 16, 'rgba(30,15,5,.45)');
  // bamboo poles and the tarp roof with a scalloped edge
  for (const px of [x - 170, x + 160]) { c.fillStyle = lin(c, px, 0, px + 14, 0, [[0, D('#d9b46a')], [1, D('#8a6a32')]]); c.fillRect(px, 880, 14, 590); for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(80,50,10,.4)'; c.fillRect(px, 900 + k * 100, 14, 4); } }
  c.beginPath(); c.moveTo(x - 220, 900); c.lineTo(x - 150, 820); c.lineTo(x + 150, 820); c.lineTo(x + 220, 900); c.closePath(); c.fillStyle = lin(c, 0, 820, 0, 900, [[0, shade(D(s.roof), .15)], [1, shade(D(s.roof), -.2)]]); c.fill();
  for (let k = 0; k < 11; k++) { c.beginPath(); c.arc(x - 200 + k * 40, 900, 20, 0, Math.PI); c.fillStyle = shade(D(s.roof), -.1); c.fill(); }
  texture(c, x - 220, 820, 440, 100, .2);
  // signboard
  rrect(c, x - 170, 925, 340, 70, 8); c.fillStyle = lin(c, 0, 925, 0, 995, [[0, D('#fff4dc')], [1, D('#e9d2a8')]]); c.fill(); c.lineWidth = 4; c.strokeStyle = D('#7a4a26'); c.stroke();
  text(c, s.sign, x, 962, 40, D('#b8261e'), INK, 0, 'Poppins', 700);
  // the counter: a wooden box with planks, a steel top
  rrect(c, x - 180, 1250, 360, 220, 8); c.fillStyle = lin(c, x - 180, 0, x + 180, 0, [[0, D('#a8703e')], [1, D('#6a4220')]]); c.fill();
  for (let k = 1; k < 5; k++) { c.fillStyle = 'rgba(40,20,5,.35)'; c.fillRect(x - 180, 1250 + k * 44, 360, 3); }
  texture(c, x - 180, 1250, 360, 220, .22);
  rrect(c, x - 195, 1236, 390, 22, 4); c.fillStyle = lin(c, 0, 1236, 0, 1258, [[0, '#e9ecf0'], [1, '#9aa0aa']]); c.fill();
  // jars of rusk and biscuits, a stack of glasses
  for (let k = 0; k < 2; k++) { const jx = x - 196 + k * 56; rrect(c, jx, 1150, 48, 86, 10); c.fillStyle = 'rgba(220,235,245,.55)'; c.fill(); c.fillStyle = D(['#d9963a', '#e8c06a', '#b86a2a'][k]); c.fillRect(jx + 5, 1180, 38, 52); rrect(c, jx - 2, 1140, 52, 14, 4); c.fillStyle = D('#c0392b'); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(jx + 6, 1156, 6, 70); }
  for (let k = 0; k < 4; k++) { path(c, [[x + 70 + k * 22, 1236], [x + 88 + k * 22, 1236], [x + 91 + k * 22, 1200], [x + 67 + k * 22, 1200]]); c.fillStyle = 'rgba(230,240,250,.6)'; c.fill(); }
  // the stove
  rrect(c, x - 20, 1196, 90, 40, 6); c.fillStyle = '#3a3a40'; c.fill();
}
function paintNear(c, dusk) {
  const D = v => (dusk ? mix(v, '#2a2448', .45) : v);
  // footpath of worn tiles, the kerb, the road
  c.fillStyle = lin(c, 0, GROUND, 0, CURB, [[0, D('#b8a690')], [1, D('#cdbba2')]]); c.fillRect(ST_X0, GROUND, ST_W, CURB - GROUND);
  const R = rng(31);
  for (let y = GROUND, j = 0; y < CURB; j++) { const h = 30 + j * 9; for (let x = ST_X0 + (j % 2) * 60; x < ST_X0 + ST_W; x += 120) { c.fillStyle = `rgba(${R() > .5 ? '255,255,255' : '60,40,20'},${.04 + R() * .06})`; c.fillRect(x, y, 118, h - 2); } c.fillStyle = 'rgba(70,50,30,.25)'; c.fillRect(ST_X0, y + h - 2, ST_W, 2); y += h; }
  c.fillStyle = lin(c, 0, GROUND, 0, GROUND + 70, [[0, 'rgba(50,25,10,.4)'], [1, 'rgba(50,25,10,0)']]); c.fillRect(ST_X0, GROUND, ST_W, 70);
  c.fillStyle = lin(c, 0, CURB, 0, CURB + 40, [[0, D('#e8e2d6')], [1, D('#9a948a')]]); c.fillRect(ST_X0, CURB, ST_W, 40);
  for (let x = ST_X0; x < ST_X0 + ST_W; x += 160) { c.fillStyle = D('#2a2a2a'); c.fillRect(x, CURB, 80, 40); }
  c.fillStyle = lin(c, 0, CURB + 40, 0, ST_Y0 + ST_H, [[0, D('#4a4a50')], [1, D('#5e5e64')]]); c.fillRect(ST_X0, CURB + 40, ST_W, ST_Y0 + ST_H - CURB - 40);
  texture(c, ST_X0, GROUND, ST_W, ST_Y0 + ST_H - GROUND, .16);
  for (let i = 0; i < 300; i++) { circle(c, ST_X0 + R() * ST_W, CURB + 50 + R() * 600, R() * 2 + .5); c.fillStyle = `rgba(255,255,255,${R() * .12})`; c.fill(); }
  for (let x = ST_X0 + 40; x < ST_X0 + ST_W; x += 260) { c.fillStyle = 'rgba(240,240,230,.7)'; c.fillRect(x, CURB + 300, 150, 14); }
  paintStall(c, STALL.gupta, dusk); paintStall(c, STALL.sharma, dusk);
  // benches in front of Sharma ji's stall
  for (const bx of [640, 1020]) { softShadow(c, () => ellipse(c, bx, 1560, 110, 16), 8, 'rgba(30,15,5,.4)'); rrect(c, bx - 100, 1500, 200, 20, 4); c.fillStyle = lin(c, 0, 1500, 0, 1520, [[0, D('#9a6a3a')], [1, D('#5a3a1e')]]); c.fill(); for (const lx of [bx - 85, bx + 75]) { c.fillStyle = D('#4a2e16'); c.fillRect(lx, 1520, 10, 40); } }
  // a parked scooter by the kerb
  const sx = -260, sy = 1700; softShadow(c, () => ellipse(c, sx, sy + 10, 150, 20), 8, 'rgba(0,0,0,.4)');
  for (const wx of [sx - 95, sx + 95]) { circle(c, wx, sy - 30, 36); c.fillStyle = '#1e1e22'; c.fill(); circle(c, wx, sy - 30, 14); c.fillStyle = '#9a9aa0'; c.fill(); }
  c.beginPath(); c.moveTo(sx - 140, sy - 60); c.quadraticCurveTo(sx - 120, sy - 150, sx - 20, sy - 140); c.lineTo(sx + 60, sy - 120); c.quadraticCurveTo(sx + 140, sy - 110, sx + 140, sy - 50); c.lineTo(sx - 140, sy - 50); c.closePath(); c.fillStyle = lin(c, 0, sy - 150, 0, sy - 50, [[0, D('#e8483a')], [1, D('#9a2a20')]]); c.fill();
  c.fillStyle = '#2a2a2a'; rrect(c, sx - 50, sy - 165, 110, 22, 10); c.fill(); c.fillRect(sx + 80, sy - 230, 8, 100); c.fillRect(sx + 55, sy - 235, 60, 10);
}
function streetBG(ctx, cam, t, o = {}) {
  const dusk = o.dusk || 0, key = dusk ? 'dusk' : 'day';
  const L = STREET[key] || (STREET[key] = { far: layerCanvas(c => paintFar(c, dusk)), mid: layerCanvas(c => paintMid(c, dusk)), near: layerCanvas(c => paintNear(c, dusk)) });
  applyCam(ctx, cam, .45); ctx.drawImage(L.far, ST_X0, ST_Y0, ST_W, ST_H);
  applyCam(ctx, cam, .8); ctx.drawImage(L.mid, ST_X0, ST_Y0, ST_W, ST_H);
  applyCam(ctx, cam, 1); ctx.drawImage(L.near, ST_X0, ST_Y0, ST_W, ST_H);
  // live: the stove flames and the kettles steaming on both stalls
  for (const s of [STALL.gupta, STALL.sharma]) { stoveFlame(ctx, s.x + 25, 1196, t); if (!(o.noKettle && o.noKettle === s)) kettle(ctx, s.x + 25, 1192, 1, t); }
}
function stoveFlame(ctx, x, y, t) { for (let k = 0; k < 5; k++) { const fx = x - 24 + k * 12, h = 14 + Math.sin(t * 20 + k * 2) * 4; ctx.beginPath(); ctx.moveTo(fx - 5, y); ctx.quadraticCurveTo(fx, y - h * 1.6, fx + 5, y); ctx.fillStyle = k % 2 ? '#3aa0ff' : '#ff9a2a'; ctx.fill(); } }
function steam(ctx, x, y, t, n = 3, s = 1, a = .6) {
  for (let i = 0; i < n; i++) { const p = (t * .45 + i / n) % 1; ctx.save(); ctx.globalAlpha = (1 - p) * a; ctx.beginPath(); const yy = y - p * 160 * s;
    ctx.moveTo(x + Math.sin(p * 8 + i) * 14 * s, yy); ctx.bezierCurveTo(x + 24 * s, yy - 20 * s, x - 20 * s, yy - 40 * s, x + Math.sin(p * 8 + i + 1) * 12 * s, yy - 60 * s); ctx.lineWidth = 9 * s; ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore(); }
}
function kettle(ctx, x, y, s, t, steamOn = true, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-34, 0); ctx.quadraticCurveTo(-40, -50, -24, -62); ctx.lineTo(24, -62); ctx.quadraticCurveTo(40, -50, 34, 0); ctx.closePath();
  ctx.fillStyle = lin(ctx, -40, 0, 40, 0, [[0, '#e9edf2'], [.4, '#c4cad3'], [1, '#7a808a']]); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#4a4e56'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(30, -20); ctx.quadraticCurveTo(58, -30, 66, -54); ctx.lineWidth = 9; ctx.strokeStyle = '#a8aeb8'; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -70, 26, Math.PI, 0); ctx.lineWidth = 5; ctx.strokeStyle = '#3a3a40'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(-22, -54, 6, 44);
  ctx.restore();
  if (steamOn && !rot) steam(ctx, x + 64 * s, y - 56 * s, t, 3, .7 * s, .5);
}
function chaiGlass(ctx, x, y, s, fill = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  path(ctx, [[-16, -42], [16, -42], [12, 0], [-12, 0]]); ctx.fillStyle = 'rgba(225,238,248,.55)'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(80,90,100,.7)'; ctx.stroke();
  if (fill > 0) { const top = -40 * fill; path(ctx, [[-15 * (1 - (1 - fill) * .25), top], [15 * (1 - (1 - fill) * .25), top], [12, -1], [-12, -1]]); ctx.fillStyle = '#c98a4a'; ctx.fill(); ctx.fillStyle = '#e8c08a'; ctx.fillRect(-14, top, 28, 4); }
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-10, -38, 4, 34);
  ctx.restore();
}
function chalkBoard(ctx, x, y, price, prev, t, strike = 1, write = 1) {
  // an A-frame blackboard: "चाय ₹<price>", the old prices crossed out above
  ctx.save(); ctx.translate(x, y);
  softShadow(ctx, () => ellipse(ctx, 0, 6, 120, 16), 8, 'rgba(30,15,5,.45)');
  for (const lx of [-95, 85]) { ctx.fillStyle = lin(ctx, lx, 0, lx + 12, 0, [[0, '#9a6a3a'], [1, '#5a3a1e']]); path(ctx, [[lx, -330], [lx + 12, -330], [lx + 22 + (lx > 0 ? 8 : -8), 0], [lx + 10 + (lx > 0 ? 8 : -8), 0]]); ctx.fill(); }
  rrect(ctx, -110, -330, 220, 250, 8); ctx.fillStyle = '#7a4a26'; ctx.fill();
  rrect(ctx, -98, -318, 196, 226, 4); ctx.fillStyle = lin(ctx, 0, -318, 0, -92, [[0, '#2f3a34'], [1, '#232b27']]); ctx.fill();
  texture(ctx, -98, -318, 196, 226, .25, 'screen', 1);
  text(ctx, 'चाय', 0, -280, 42, 'rgba(245,245,240,.95)', INK, 0, 'Poppins', 700);
  prev.forEach((p, i) => { const yy = -232 + i * 0; });
  // the crossed-out old price, then the new one written in
  if (prev.length) { const p = prev[prev.length - 1]; ctx.save(); ctx.globalAlpha = .55; text(ctx, `₹${p}`, -40, -200, 50, 'rgba(240,240,235,.9)', INK, 0, 'Poppins', 700); ctx.restore();
    if (strike > 0) { ctx.beginPath(); ctx.moveTo(-82, -186); ctx.lineTo(-82 + 90 * clamp(strike), -214); ctx.lineWidth = 6; ctx.strokeStyle = '#ff6a5a'; ctx.lineCap = 'round'; ctx.stroke(); } }
  if (write > 0) { ctx.save(); ctx.beginPath(); ctx.rect(-98, -170, 196 * clamp(write), 90); ctx.clip(); text(ctx, `₹${price}`, 10, -128, 86, '#fff6c8', INK, 0, 'Poppins', 700); ctx.restore(); }
  ctx.restore();
}

// ---- the people ----
const GUPTA = {
  cols: ['#e8862a', '#e8862a'], hat: 'none', belt: false,
  hair: (ctx, hx, hy, hr, lw) => { for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx + s * hr * .93, hy - hr * .2, hr * .16, hr * .3, s * .3, 0, TAU); fillStroke(ctx, '#1d1a1f', lw * .8); } ellipse(ctx, hx - hr * .3, hy - hr * .72, hr * .22, hr * .09, -.4); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill(); },
  headExtra: (ctx, hx, hy, hr, lw, o) => {
    ctx.beginPath(); ctx.moveTo(hx, hy + .058); ctx.bezierCurveTo(hx - .06, hy + .03, hx - .12, hy + .04, hx - .14, hy + .02); ctx.bezierCurveTo(hx - .12, hy + .08, hx - .05, hy + .085, hx, hy + .075);
    ctx.bezierCurveTo(hx + .05, hy + .085, hx + .12, hy + .08, hx + .14, hy + .02); ctx.bezierCurveTo(hx + .12, hy + .04, hx + .06, hy + .03, hx, hy + .058); fillStroke(ctx, '#1d1a1f', .01);
    if (o.shades) { for (const s of [-1, 1]) { rrect(ctx, hx + s * .072 - .052, hy - .04, .104, .07, .02); ctx.fillStyle = '#121216'; ctx.fill(); } line(ctx, hx - .02, hy - .02, hx + .02, hy - .02, .012); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(hx - .11, hy - .03, .02, .03); }
  },
};
const SHARMA = {
  cols: ['#f3f0e6', '#f3f0e6'], hat: 'none', belt: false,
  hair: (ctx, hx, hy, hr, lw) => { // a white Gandhi cap and grey temples
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx + s * hr * .92, hy - hr * .05, hr * .14, hr * .26, s * .3, 0, TAU); fillStroke(ctx, '#b9b6b0', lw * .8); }
    ctx.beginPath(); ctx.moveTo(hx - hr * .95, hy - hr * .5); ctx.lineTo(hx - hr * .75, hy - hr * 1.18); ctx.quadraticCurveTo(hx, hy - hr * 1.32, hx + hr * .75, hy - hr * 1.18); ctx.lineTo(hx + hr * .95, hy - hr * .5); ctx.quadraticCurveTo(hx, hy - hr * .62, hx - hr * .95, hy - hr * .5); fillStroke(ctx, '#fbfaf5', lw);
    line(ctx, hx - hr * .2, hy - hr * 1.25, hx + hr * .1, hy - hr * .58, lw * .7, 'rgba(0,0,0,.25)');
  },
  headExtra: (ctx, hx, hy) => { ctx.beginPath(); ctx.moveTo(hx - .075, hy + .075); ctx.quadraticCurveTo(hx, hy + .03, hx + .075, hy + .075); ctx.quadraticCurveTo(hx, hy + .06, hx - .075, hy + .075); fillStroke(ctx, '#b9b6b0', .01); },
};
const RAVI = { cols: ['#2f6fd0', '#2f6fd0'], hat: 'none', belt: false, hair: hairCap('#1d1a1f', true) };
const PRIYA = { cols: ['#e05a9a', '#e05a9a'], hat: 'none', belt: false, hair: hairCap('#1d1a1f'), behindHead: PINKY.behindHead };
const AMAN = { cols: ['#3fa35b', '#f6f1e8'], hat: 'none', belt: false, hair: hairCap('#2a2324') };
const SANA = { cols: ['#7a4bc4', '#7a4bc4'], hat: 'none', belt: false, hair: hairCap('#1d1a1f'), behindHead: MAA.behindHead };
const JOHNY = { cols: ['#d8312b', '#d8312b'], hat: 'none', belt: false, hair: (ctx, hx, hy, hr, lw) => { ctx.beginPath(); ctx.arc(hx, hy, hr + .004, Math.PI, 0); ctx.closePath(); fillStroke(ctx, '#1d4a8a', lw); rrect(ctx, hx - hr * .2, hy - hr * .12, hr * 1.3, hr * .2, .02); fillStroke(ctx, '#1d4a8a', lw); } };
const STUDENTS = [[RAVI, 'रवि'], [PRIYA, 'प्रिया'], [AMAN, 'अमन'], [SANA, 'सना'], [JOHNY, 'जॉनी']];
const bagProp = (c, k, h) => { if (k === 'L') { c.save(); c.translate(h[0], h[1]); rrect(c, -.07, -.02, .14, .17, .03); fillStroke(c, '#3a4a6a', .012); c.restore(); } };
const booksProp = (c, k, h) => { if (k === 'R') { c.save(); c.translate(h[0], h[1]); [['#2a56b0', 0], ['#e8b030', .035]].forEach(([col, dy]) => { rrect(c, -.08, -.03 - dy, .16, .035, .006); fillStroke(c, col, .008); }); c.restore(); } };
function nameTag(ctx, x, y, name, a = 1) {
  if (a <= 0) return; ctx.save(); ctx.translate(x, y); const k = backOut(clamp(a)); ctx.scale(k, k); ctx.rotate(Math.sin(x) * .06);
  ctx.font = '700 40px Poppins'; const w = ctx.measureText(name).width + 40;
  softShadow(ctx, () => rrect(ctx, -w / 2 + 4, -30 + 6, w, 60, 12), 6, 'rgba(0,0,0,.3)');
  rrect(ctx, -w / 2, -30, w, 60, 12); ctx.fillStyle = '#fff8dc'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#d8312b'; ctx.stroke();
  text(ctx, name, 0, 2, 40, '#c0261e', INK, 0, 'Poppins', 700); ctx.restore();
}
function newspaper(ctx, x, y, s, holes = true) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-.04);
  softShadow(ctx, () => ctx.rect(-150 + 6, -110 + 8, 300, 220), 8, 'rgba(0,0,0,.3)');
  ctx.fillStyle = lin(ctx, -150, 0, 150, 0, [[0, '#ece6d6'], [.5, '#f8f4e8'], [1, '#d9d2c0']]); ctx.fillRect(-150, -110, 300, 220);
  text(ctx, 'समाचार', -40, -80, 34, '#2a2a2a', INK, 0, 'Poppins', 700);
  for (let r = 0; r < 7; r++) for (const cx of [-130, 10]) { if (holes && r === 2) continue; ctx.fillStyle = 'rgba(60,60,60,.35)'; ctx.fillRect(cx, -46 + r * 20, 120, 7); }
  line(ctx, 0, -110, 0, 110, 2, 'rgba(0,0,0,.15)');
  if (holes) for (const hx of [-36, 36]) { circle(ctx, hx, -6, 16); ctx.fillStyle = '#121216'; ctx.fill(); circle(ctx, hx + 3, -6, 6); ctx.fillStyle = '#ffffff'; ctx.fill(); }
  ctx.restore();
}
function iconBubble(ctx, x, y, kind, dir, a, t) {
  // a little picture bubble: ginger (less) or sugar (more), with an arrow
  if (a <= 0) return; ctx.save(); ctx.translate(x, y); const k = backOut(clamp(a)); ctx.scale(k, k);
  softShadow(ctx, () => rrect(ctx, -110 + 5, -80 + 8, 220, 160, 40), 8, 'rgba(0,0,0,.3)');
  rrect(ctx, -110, -80, 220, 160, 40); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  if (kind === 'ginger') { ctx.fillStyle = lin(ctx, -70, -30, 10, 30, [[0, '#e9c27a'], [1, '#b8843a']]); ctx.beginPath(); ctx.moveTo(-70, 10); ctx.bezierCurveTo(-80, -30, -40, -40, -30, -15); ctx.bezierCurveTo(-20, -45, 10, -40, 5, -10); ctx.bezierCurveTo(30, -20, 30, 20, 0, 22); ctx.bezierCurveTo(-30, 35, -60, 30, -70, 10); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#7a5226'; ctx.stroke(); }
  else { for (const [cx, cy] of [[-55, 5], [-15, 5], [-35, -30]]) { rrect(ctx, cx - 18, cy - 18, 36, 36, 6); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#9aa0aa'; ctx.stroke(); ctx.fillStyle = 'rgba(160,170,180,.4)'; ctx.fillRect(cx - 18, cy + 6, 36, 12); } }
  ctx.save(); ctx.translate(60, 0); ctx.rotate(dir > 0 ? 0 : Math.PI); ctx.beginPath(); ctx.moveTo(-16, 22); ctx.lineTo(-16, -6); ctx.lineTo(-30, -6); ctx.lineTo(0, -40); ctx.lineTo(30, -6); ctx.lineTo(16, -6); ctx.lineTo(16, 22); ctx.closePath(); ctx.fillStyle = dir > 0 ? '#3fa35b' : '#d8312b'; ctx.fill(); ctx.restore();
  ctx.restore();
}
function lightBulb(ctx, x, y, a, t) {
  if (a <= 0) return; ctx.save(); ctx.translate(x, y); const k = backOut(clamp(a)); ctx.scale(k, k);
  ctx.fillStyle = rad(ctx, 0, 0, 10, 160, [[0, 'rgba(255,240,150,.8)'], [1, 'rgba(255,240,150,0)']]); ctx.fillRect(-170, -170, 340, 340);
  circle(ctx, 0, -10, 48); ctx.fillStyle = '#fff3a0'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  rrect(ctx, -22, 34, 44, 30, 6); ctx.fillStyle = '#9aa0aa'; ctx.fill(); ctx.stroke();
  for (let i = 0; i < 8; i++) { const an = i / 8 * TAU + t; line(ctx, Math.cos(an) * 70, Math.sin(an) * 70 - 10, Math.cos(an) * 95, Math.sin(an) * 95 - 10, 7, '#ffcf30'); }
  ctx.restore();
}
function coin(ctx, x, y, s = 1) { circle(ctx, x, y, 16 * s); ctx.fillStyle = lin(ctx, x - 16, y - 16, x + 16, y + 16, [[0, '#ffe08a'], [1, '#c8901a']]); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#8a5a10'; ctx.stroke(); }
function dustMotes(ctx, t, n = 40, a = .5) { const R = rng(77); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen'; for (let i = 0; i < n; i++) { const x = (R() * 1200 + t * (8 + R() * 18)) % 1200 - 60, y = (R() * 1900 + Math.sin(t * .6 + i) * 30), r = 1.5 + R() * 3; circle(ctx, x, y, r); ctx.fillStyle = `rgba(255,240,200,${a * (.3 + R() * .7)})`; ctx.fill(); } ctx.restore(); }
function sunWarmth(ctx, a = .35) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = rad(ctx, 1000, 150, 50, 1600, [[0, `rgba(255,210,140,${a})`], [1, 'rgba(255,190,120,0)']]); ctx.fillRect(0, 0, W, H); ctx.restore(); }
