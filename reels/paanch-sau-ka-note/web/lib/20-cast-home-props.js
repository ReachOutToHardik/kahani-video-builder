// ---------- an Indian home: rooms, props, and the family ----------
// Same hand as env.js: flat bright colours, ink outlines (INK), one cel-shade side, soft contact shadows.

// ---- the family (drawStick options) ----
function hairCap(col = '#1d1a1f', spiky = false) {
  return (ctx, hx, hy, hr, lw) => {
    if (spiky) { // tousled hair: a little volume above the head, soft tufts on top, an uneven swept fringe
      const P = (a, k) => [hx + Math.cos(a) * hr * k, hy + Math.sin(a) * hr * k];
      ctx.beginPath(); ctx.moveTo(...P(-3.0, 1.0));
      const tufts = [[-2.75, 1.1], [-2.5, 1.2], [-2.2, 1.12], [-1.9, 1.24], [-1.6, 1.15], [-1.3, 1.22], [-1.0, 1.12], [-.7, 1.1], [-.3, 1.02]];
      tufts.forEach(([a, k], i) => { const [x, y] = P(a, k), [cx, cy] = P(a - .16, i % 2 ? 1.02 : 1.08); ctx.quadraticCurveTo(cx, cy, x, y); });
      ctx.lineTo(...P(-.12, 1.0));
      ctx.quadraticCurveTo(hx + hr * .78, hy - hr * .52, hx + hr * .5, hy - hr * .4);
      ctx.quadraticCurveTo(hx + hr * .32, hy - hr * .62, hx + hr * .08, hy - hr * .44);
      ctx.quadraticCurveTo(hx - hr * .14, hy - hr * .66, hx - hr * .42, hy - hr * .46);
      ctx.quadraticCurveTo(hx - hr * .72, hy - hr * .58, hx - hr * .99, hy - hr * .16);
      ctx.closePath(); fillStroke(ctx, col, lw);
      ctx.save(); ctx.globalAlpha = .18; ctx.lineWidth = lw * .55; ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round';
      for (const [a0, a1] of [[-2.3, -2.0], [-1.75, -1.45], [-1.15, -.9]]) { const [x0, y0] = P(a0, .98), [x1, y1] = P(a1, .62); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + hr * .08, (y0 + y1) / 2, x1, y1); ctx.stroke(); }
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(hx, hy, hr + .004, Math.PI + .25, -.25);
      ctx.quadraticCurveTo(hx + hr * .3, hy - hr * .62, hx - hr * .1, hy - hr * .5); ctx.quadraticCurveTo(hx - hr * .6, hy - hr * .35, hx - hr * .97, hy - hr * .2);
      ctx.closePath(); fillStroke(ctx, col, lw);
    }
    ctx.save(); ctx.beginPath(); ctx.arc(hx, hy, hr, Math.PI + .25, -.25); ctx.closePath(); ctx.clip();
    ellipse(ctx, hx - hr * .35, hy - hr * .85, hr * .3, hr * .08, -.35); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fill(); ctx.restore();
  };
}
const DADA = {
  cols: ['#f7f4ec', '#f7f4ec'], hat: 'none', belt: false,
  hair: (ctx, hx, hy, hr, lw) => { // bald crown with a shine, white tufts over the ears
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx + s * hr * .93, hy - hr * .18, hr * .17, hr * .3, s * .3, 0, TAU); fillStroke(ctx, '#ffffff', lw * .8); }
    ellipse(ctx, hx - hr * .3, hy - hr * .72, hr * .22, hr * .09, -.4); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill();
  },
  headExtra: (ctx, hx, hy, hr, lw) => { // round specs and a thick white moustache
    for (const s of [-1, 1]) { circle(ctx, hx + s * .072, hy - .005, .055); ctx.lineWidth = .012; ctx.strokeStyle = INK; ctx.stroke(); }
    line(ctx, hx - .017, hy - .01, hx + .017, hy - .01, .01);
    ctx.beginPath(); ctx.moveTo(hx, hy + .06);
    ctx.bezierCurveTo(hx - .05, hy + .035, hx - .1, hy + .05, hx - .115, hy + .095); ctx.bezierCurveTo(hx - .08, hy + .085, hx - .04, hy + .085, hx, hy + .075);
    ctx.bezierCurveTo(hx + .04, hy + .085, hx + .08, hy + .085, hx + .115, hy + .095); ctx.bezierCurveTo(hx + .1, hy + .05, hx + .05, hy + .035, hx, hy + .06);
    fillStroke(ctx, '#ffffff', .011);
  },
};
const RAHUL = { cols: ['#2f7fe0', '#2f7fe0'], hat: 'none', belt: false, hair: hairCap('#1d1a1f', true) };
const MAA = {
  cols: ['#d6336c', '#f2b52a'], hat: 'none', belt: false, hair: hairCap('#1d1a1f'),
  behindHead: (ctx, hx, hy, hr, lw) => { circle(ctx, hx + hr * .55, hy - hr * .85, hr * .38); fillStroke(ctx, '#1d1a1f', lw); },
  headExtra: (ctx, hx, hy, hr) => { circle(ctx, hx, hy - hr * .5, .016); ctx.fillStyle = '#d0202a'; ctx.fill(); },
};
const PAPA = {
  cols: ['#3fa35b', '#3fa35b'], hat: 'none', belt: false, hair: hairCap('#2a2324'),
  headExtra: (ctx, hx, hy) => { ctx.beginPath(); ctx.moveTo(hx - .06, hy + .07); ctx.quadraticCurveTo(hx, hy + .03, hx + .06, hy + .07); ctx.quadraticCurveTo(hx, hy + .055, hx - .06, hy + .07); fillStroke(ctx, '#2a2324', .01); },
};
const PINKY = {
  cols: ['#f2b52a', '#f6f1e8'], hat: 'none', belt: false, hair: hairCap('#1d1a1f'),
  behindHead: (ctx, hx, hy, hr, lw) => { ctx.beginPath(); ctx.moveTo(hx + hr * .7, hy - hr * .6); ctx.quadraticCurveTo(hx + hr * 1.7, hy - hr * .4, hx + hr * 1.35, hy + hr * .55); ctx.quadraticCurveTo(hx + hr * 1.15, hy - hr * .1, hx + hr * .75, hy - hr * .1); ctx.closePath(); fillStroke(ctx, '#1d1a1f', lw); circle(ctx, hx + hr * .82, hy - hr * .45, .03); fillStroke(ctx, '#e0392f', lw * .7); },
};
const SIT = { legs: { L: [.9, -1.5], R: [.9, -1.5] } };
const laughArms = (t, ph = 0) => ({ L: { ik: [-.08, -.4 + Math.sin(t * 22 + ph) * .02], bend: 1 }, R: { ik: [.08, -.4 + Math.sin(t * 22 + ph + 1) * .02], bend: 1 } });

// ---- rooms ----
function roomBG(ctx, cam, t, o = {}) {
  const night = o.night || 0;
  applyCam(ctx, cam, .85);
  const wall = mix(o.wall || '#f6c86a', '#1d2a4a', night), wallLo = mix(o.wallLo || '#eab55a', '#18223d', night);
  ctx.fillStyle = wall; ctx.fillRect(-900, -900, 2900, 2200);
  ctx.fillStyle = wallLo; ctx.fillRect(-900, 980, 2900, 280); line(ctx, -900, 980, 2000, 980, 6, mix('#c9893a', '#0c1226', night));
  // window: grill, curtains, the sky outside
  const wx = o.winX ?? 790, wy = o.winY ?? 430;
  rrect(ctx, wx - 175, wy - 215, 350, 430, 10); fillStroke(ctx, mix('#8fd3f5', '#0a1330', night), 7);
  if (night) { circle(ctx, wx + 70, wy - 110, 42); ctx.fillStyle = '#fff4c8'; ctx.fill(); circle(ctx, wx + 88, wy - 124, 38); ctx.fillStyle = '#0a1330'; ctx.fill(); for (const [sx, sy] of [[-90, -150], [-40, 60], [60, 20], [-110, 120]]) sparkle(ctx, wx + sx, wy + sy, 9, .9); }
  else { drawCloud(ctx, wx - 30 + Math.sin(t * .4) * 20, wy - 80, 70, 8); if (o.sunIn) drawSun(ctx, wx + 80, wy + 60, 46, t, .8); }
  for (let i = 1; i < 4; i++) line(ctx, wx - 175 + i * 87.5, wy - 215, wx - 175 + i * 87.5, wy + 215, 6, mix('#3b3236', '#05070f', night));
  line(ctx, wx - 175, wy, wx + 175, wy, 6, mix('#3b3236', '#05070f', night));
  rrect(ctx, wx - 175, wy - 215, 350, 430, 10); fillStroke(ctx, null, 9, mix('#7a4a2c', '#0b0f1e', night));
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(wx + s * 200, wy - 250); ctx.quadraticCurveTo(wx + s * 150, wy, wx + s * 215, wy + 250); ctx.lineTo(wx + s * 265, wy + 250); ctx.lineTo(wx + s * 255, wy - 250); ctx.closePath(); fillStroke(ctx, mix(o.curtain || '#d8402f', '#3a1730', night), 6); }
  rrect(ctx, wx - 290, wy - 268, 580, 22, 10); fillStroke(ctx, mix('#8a5428', '#0b0f1e', night), 5);
  // a framed photo (the late Dadi, garlanded) and a wall calendar
  if (o.photo !== false) { const px = o.photoX ?? 250, py = o.photoY ?? 470;
    rrect(ctx, px - 80, py - 100, 160, 200, 8); fillStroke(ctx, mix('#9a5a2a', '#0b0f1e', night), 7);
    rrect(ctx, px - 60, py - 80, 120, 160, 4); fillStroke(ctx, mix('#f3ead8', '#2a3350', night), 4);
    circle(ctx, px, py - 20, 30); fillStroke(ctx, mix('#f6f2ea', '#3a4360', night), 4); ctx.beginPath(); ctx.arc(px, py + 70, 45, Math.PI, 0); fillStroke(ctx, mix('#c8506a', '#2a2040', night), 4);
    for (let i = 0; i < 9; i++) { const a = Math.PI * (.05 + i * .1125); circle(ctx, px + Math.cos(a) * 92, py - 95 + Math.sin(a) * 60, 11); fillStroke(ctx, mix(i % 2 ? '#ff9d1c' : '#ffd23a', '#2a2a30', night), 3); } }
  // ceiling fan
  if (o.fan !== false) { const fx = o.fanX ?? 540, fy = o.fanY ?? -40; line(ctx, fx, fy - 260, fx, fy - 20, 8, mix('#5a5f6a', '#0b0f1e', night));
    ctx.save(); ctx.translate(fx, fy); ctx.scale(1, .28);
    for (let i = 0; i < 3; i++) { const a = t * 9 + i * TAU / 3; ctx.save(); ctx.rotate(a); rrect(ctx, 20, -26, 300, 52, 26); fillStroke(ctx, mix('#e9e4da', '#2a3350', night), 9); ctx.restore(); }
    ctx.restore(); ellipse(ctx, fx, fy, 46, 26); fillStroke(ctx, mix('#c9ccd4', '#2a3350', night), 6); }
  // floor: terracotta tiles in perspective
  applyCam(ctx, cam, 1);
  const fy0 = 1260; ctx.fillStyle = mix(o.floor || '#d9784e', '#1a1424', night); ctx.fillRect(-900, fy0, 2900, 1600);
  for (let i = -14; i <= 14; i++) line(ctx, 540 + i * 70, fy0, 540 + i * 260, 2700, 4, mix('#b8603c', '#100c18', night));
  for (let j = 0; j < 9; j++) { const y = fy0 + Math.pow(j / 8, 1.7) * 1300; line(ctx, -900, y, 2000, y, 4, mix('#b8603c', '#100c18', night)); }
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(-900, fy0, 2900, 16);
}
function drawSofa(ctx, x, y, w, col = '#8e2a3a') {
  // y = seat line; back rises above it, front skirt hangs below
  rrect(ctx, x - w / 2, y - 260, w, 200, 40); fillStroke(ctx, col, 7);
  shadeShape(ctx, () => rrect(ctx, x - w / 2, y - 260, w, 200, 40), 1, .16, .3, [x - w / 2, y - 260, w, 200]);
  rrect(ctx, x - w / 2 + 10, y - 70, w - 20, 120, 22); fillStroke(ctx, mix(col, '#ffffff', .12), 7);
  for (let i = 1; i < 3; i++) line(ctx, x - w / 2 + i * w / 3, y - 60, x - w / 2 + i * w / 3, y + 40, 5, mix(col, '#000', .3));
  for (const ax of [x - w / 2 - 25, x + w / 2 - 45]) { rrect(ctx, ax, y - 150, 70, 230, 30); fillStroke(ctx, mix(col, '#000', .12), 7); }
  for (const s of [-1, 1]) { rrect(ctx, x + s * (w / 2 - 40) - 10, y + 80, 20, 60, 6); fillStroke(ctx, '#5a3420', 5); }
}
function sofaFront(ctx, x, y, w, col = '#8e2a3a') { rrect(ctx, x - w / 2 + 10, y + 10, w - 20, 70, 18); fillStroke(ctx, mix(col, '#000', .08), 7); }
function drawBed(ctx, x, y, w, night = 0) {
  rrect(ctx, x - w / 2 - 20, y - 240, 40, 340, 10); fillStroke(ctx, mix('#8a5428', '#0b0f1e', night), 6);
  rrect(ctx, x - w / 2, y - 40, w, 140, 16); fillStroke(ctx, mix('#6a3d22', '#0b0f1e', night), 6);
  rrect(ctx, x - w / 2 + 10, y - 90, w - 20, 80, 30); fillStroke(ctx, mix('#4f8ad6', '#1a2c55', night), 6);
  ctx.save(); rrect(ctx, x - w / 2 + 10, y - 90, w - 20, 80, 30); ctx.clip(); for (let i = 0; i < 12; i++) { circle(ctx, x - w / 2 + 40 + i * 70, y - 50 + (i % 2) * 18, 9); ctx.fillStyle = mix('#ffd23a', '#2a3a60', night); ctx.fill(); } ctx.restore();
  rrect(ctx, x - w / 2 + 30, y - 135, 170, 60, 26); fillStroke(ctx, mix('#f3ead8', '#3a4360', night), 6);
}
function drawDesk(ctx, x, y, w, open = 1) {
  rrect(ctx, x - w / 2, y - 30, w, 34, 8); fillStroke(ctx, '#9a5a2a', 6);
  for (const s of [-1, 1]) { rrect(ctx, x + s * (w / 2 - 30) - 12, y, 24, 230, 6); fillStroke(ctx, '#7a4520', 5); }
  // a stack of books and one open book
  const bc = ['#e0392f', '#2f63c9', '#3fa35b'];
  bc.forEach((c, i) => { rrect(ctx, x - w / 2 + 40 + i * 6, y - 60 - i * 26, 170 - i * 12, 26, 5); fillStroke(ctx, c, 5); });
  ctx.save(); ctx.translate(x + 90, y - 34);
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 70, -18 * open, s * 140, -6 * open); ctx.lineTo(s * 140, 6); ctx.quadraticCurveTo(s * 70, -4, 0, 8); ctx.closePath(); fillStroke(ctx, '#fbf6ea', 5); for (let k = 1; k < 5; k++) line(ctx, s * 30, -8 + k * 0 - k * 2 * open + 4, s * 120, -6 - k * 2 * open + 6, 3, 'rgba(40,40,60,.35)'); }
  ctx.restore();
}
function drawCalendar(ctx, x, y, s, flip = 0, night = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rrect(ctx, -70, -90, 140, 180, 8); fillStroke(ctx, mix('#ffffff', '#3a4360', night), 5);
  rrect(ctx, -70, -90, 140, 46, 8); fillStroke(ctx, mix('#e0392f', '#4a1a28', night), 5);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { rrect(ctx, -56 + c * 24, -30 + r * 26, 16, 16, 3); ctx.fillStyle = mix('#c9c3b6', '#2a3350', night); ctx.fill(); }
  if (flip > 0 && flip < 1) { ctx.save(); ctx.translate(0, -90); ctx.scale(1, Math.cos(flip * Math.PI)); rrect(ctx, -70, 0, 140, 180, 8); fillStroke(ctx, mix('#f3ead8', '#3a4360', night), 5); ctx.restore(); }
  circle(ctx, 0, -100, 8); fillStroke(ctx, '#3b3236', 3);
  ctx.restore();
}
function drawClock(ctx, x, y, r, t, speed = 0) {
  circle(ctx, x, y, r + 14); fillStroke(ctx, '#7a4520', 7); circle(ctx, x, y, r); fillStroke(ctx, '#fbf6ea', 5);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(ctx, x + Math.cos(a) * r * .8, y + Math.sin(a) * r * .8, x + Math.cos(a) * r * .92, y + Math.sin(a) * r * .92, i % 3 ? 3 : 6); }
  const m = -Math.PI / 2 + speed, h = -Math.PI / 2 + 2.1 + speed / 12;
  line(ctx, x, y, x + Math.cos(h) * r * .5, y + Math.sin(h) * r * .5, 9); line(ctx, x, y, x + Math.cos(m) * r * .78, y + Math.sin(m) * r * .78, 6, '#d0202a');
  circle(ctx, x, y, 8); ctx.fillStyle = INK; ctx.fill();
}
// the exam result: a marksheet with a red FAIL stamp (stamp: 0 = in the air, 1 = slammed)
function drawMarksheet(ctx, x, y, s, stamp = 1, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  rrect(ctx, -150, -200, 300, 400, 10); fillStroke(ctx, '#fbf6ea', 7);
  rrect(ctx, -150, -200, 300, 64, 10); fillStroke(ctx, '#2f63c9', 6);
  text(ctx, 'RESULT', 0, -168, 34, '#fff', INK, 0, 'Poppins', 700);
  for (let i = 0; i < 5; i++) { line(ctx, -110, -90 + i * 46, 40, -90 + i * 46, 6, 'rgba(40,40,60,.3)'); text(ctx, ['31', '18', '27', '12', '22'][i], 90, -90 + i * 46, 30, '#d0202a', INK, 0, 'Poppins', 700); }
  if (stamp > 0) { const k = 1 + (1 - stamp) * 1.4; ctx.save(); ctx.globalAlpha = clamp(stamp * 1.5); ctx.translate(0, 60); ctx.rotate(-.25); ctx.scale(k, k);
    rrect(ctx, -125, -50, 250, 100, 14); ctx.lineWidth = 10; ctx.strokeStyle = '#d0202a'; ctx.stroke();
    text(ctx, 'FAIL', 0, 4, 82, '#d0202a', INK, 0, 'Poppins', 700); ctx.restore(); }
  ctx.restore();
}
function rainCloud(ctx, x, y, s, t, a = 1, rain = 1) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a;
  for (let i = 0; i < 14 * rain; i++) { const k = (t * 2.2 + i * .37) % 1, rx = x + (i / 14 - .5) * s * 2.1 + Math.sin(i * 7) * 10, ry = y + s * .3 + k * s * 2.2; line(ctx, rx, ry, rx - 6, ry + s * .22, s * .045, '#6fb6f2'); }
  cloudShape(ctx, x, y, s, 9); ctx.lineWidth = s * .1; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke(); // outline pass, then the fill covers the inner arcs
  cloudShape(ctx, x, y, s, 9); ctx.fillStyle = '#7c8696'; ctx.fill();
  ctx.save(); cloudShape(ctx, x, y, s, 9); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(x - s * 1.5, y - s, s * 3, s * .7); ctx.restore();
  ctx.restore();
}
function thoughtBubble(ctx, x, y, w, h, from, a = 1) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a;
  [[.16, .06], [.38, .1], [.62, .15]].forEach(([k, r]) => { circle(ctx, lerp(from[0], x, k), lerp(from[1], y + h * .45, k), w * r * .35); fillStroke(ctx, '#ffffff', 6); });
  ctx.beginPath(); const n = 11; for (let i = 0; i <= n; i++) { const a0 = i / n * TAU; ctx.ellipse(x + Math.cos(a0) * w * .42, y + Math.sin(a0) * h * .42, w * .17, h * .17, 0, 0, TAU); }
  ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke(); ctx.fill();
  ctx.restore();
}
function speechBubble(ctx, x, y, w, h, tail, pop = 1) {
  if (pop <= 0) return; ctx.save(); ctx.translate(x, y); const k = backOut(clamp(pop)); ctx.scale(k, k);
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 50); ctx.moveTo(tail[0] - x - 30, h / 2 - 2); ctx.lineTo(tail[0] - x, tail[1] - y); ctx.lineTo(tail[0] - x + 40, h / 2 - 2);
  fillStroke(ctx, '#ffffff', 7); ctx.beginPath(); ctx.roundRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 46); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.restore();
}
// the joke, as a picture: a stick man stepping on a banana peel (same drawing every time it is told)
function jokeIcon(ctx, x, y, s, lt) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const slip = clamp(((lt * 1.6) % 1.6) / .5);
  ctx.beginPath(); ctx.moveTo(-40, 40); ctx.quadraticCurveTo(-10, 10, 0, 40); ctx.quadraticCurveTo(10, 10, 40, 40); ctx.quadraticCurveTo(0, 30, -40, 40); fillStroke(ctx, '#ffd23a', 5);
  ctx.restore();
  drawStick(ctx, C2(RAHUL, { x: x - 10 * s + slip * 30 * s, y: y + 40 * s, s: 150 * s, lean: -slip * 1.1, shadow: false, legs: { L: [.2 + slip * 1.2, -.2], R: [-.3, -.1] }, arms: { L: [2 + slip, .3], R: [2.4, .2] }, face: { eyes: slip > .5 ? 'x' : 'wide', mouth: 'o' }, hair: hairCap('#6c43c0') }));
  if (slip > .6) { star5(ctx, x + 60 * s, y - 120 * s, 16 * s, lt * 4); star5(ctx, x - 50 * s, y - 130 * s, 12 * s, -lt * 4); }
}
const C2 = (base, extra) => Object.assign({}, base, extra);
function drawCricket(ctx, x, y, s, t, hop = 0, chirp = 0) {
  ctx.save(); ctx.translate(x, y - Math.sin(clamp(hop) * Math.PI) * 120 * s); ctx.scale(s, s);
  ellipse(ctx, 0, 60 + hop * 0, 70, 14); ctx.fillStyle = 'rgba(40,20,30,.2)'; ctx.fill();
  // hind leg (big zig-zag), body, head, antennae
  ctx.beginPath(); ctx.moveTo(10, 20); ctx.lineTo(60, -40); ctx.lineTo(95, 50); fillStroke(ctx, null, 8, '#2f7a2f');
  ellipse(ctx, 0, 20, 70, 30, -.1); fillStroke(ctx, '#56b04a', 6);
  ellipse(ctx, 10, 12, 50, 18, -.1); ctx.fillStyle = '#3f8f38'; ctx.fill();
  circle(ctx, -70, 10, 26); fillStroke(ctx, '#56b04a', 6);
  circle(ctx, -78, 4, 9); ctx.fillStyle = '#fff'; ctx.fill(); circle(ctx, -80, 4, 5); ctx.fillStyle = INK; ctx.fill();
  for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-85, -8); ctx.quadraticCurveTo(-130, -90 + k * 10 + Math.sin(t * 8 + k) * 8, -60 + k * 40, -140); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); }
  for (const lx of [-40, -10]) line(ctx, lx, 40, lx - 14, 62, 6, '#2f7a2f');
  if (chirp > 0) for (let i = 0; i < 3; i++) { const r = 40 + i * 30 + ((t * 3) % 1) * 30; ctx.beginPath(); ctx.arc(-70, -20, r, -2.2, -1.2); ctx.lineWidth = 6; ctx.strokeStyle = `rgba(34,28,34,${chirp * (1 - i * .25)})`; ctx.stroke(); }
  ctx.restore();
}
function drawChai(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-30, -60); ctx.lineTo(30, -60); ctx.lineTo(22, 10); ctx.lineTo(-22, 10); ctx.closePath(); fillStroke(ctx, '#c9874a', 5);
  ctx.beginPath(); ctx.moveTo(-30, -60); ctx.lineTo(30, -60); ctx.lineTo(28, -45); ctx.lineTo(-28, -45); ctx.closePath(); ctx.fillStyle = '#e8b67a'; ctx.fill();
  ctx.restore();
}
function laughText(ctx, x, y, size, t, ph = 0, col = '#ffd23a') {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 14 + ph) * 8); ctx.rotate(Math.sin(t * 9 + ph) * .12);
  text(ctx, 'हा हा', 0, 0, size, col, INK, size * .16, 'Poppins', 700); text(ctx, 'हा हा', 0, 0, size, col, INK, 0, 'Poppins', 700);
  ctx.restore();
}
function tears(ctx, x, y, s, t, ph = 0) { for (const k of [-1, 1]) { const p = (t * 2.5 + ph + (k > 0 ? .5 : 0)) % 1; sweat(ctx, x + k * (s * .12 + p * s * .14), y + p * s * .08, s * .04, 1 - p); } }
