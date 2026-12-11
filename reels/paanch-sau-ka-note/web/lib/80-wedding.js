// ---------- "बहन की शादी": people, the wedding card, the checklist, the halwai, the duplicate report, the mandap, the doli ----------
window.LOAN_LABEL = 'PERSONAL LOAN';

// ---- people ----
function makeSaree(body, border, blouse, dark) {
  return (ctx, legP, lw) => {
    const fL = legP.L[2], fR = legP.R[2], kL = legP.L[1], kR = legP.R[1];
    const left = Math.min(fL[0], kL[0], -.1) - .05, right = Math.max(fR[0], kR[0], .1) + .05, bot = Math.max(fL[1], fR[1]) - .015;
    const skirt = () => { ctx.beginPath(); ctx.moveTo(-.13, -.36); ctx.quadraticCurveTo(left - .02, (-.36 + bot) / 2, left, bot); ctx.lineTo(right, bot); ctx.quadraticCurveTo(right + .02, (-.36 + bot) / 2, .13, -.36); ctx.closePath(); };
    skirt(); ctx.fillStyle = body; ctx.fill(); ctx.save(); skirt(); ctx.clip();
    for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(k * .035, -.34); ctx.lineTo(k * .055, bot); ctx.lineWidth = .006; ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.stroke(); }
    ctx.fillStyle = border; ctx.fillRect(left - .05, bot - .035, right - left + .1, .035); ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(.02, -.4, .2, bot + .4); ctx.restore();
    skirt(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(.13, -.33); ctx.lineTo(.04, -.31); ctx.lineTo(-.135, -.58); ctx.lineTo(-.06, -.62); ctx.closePath(); ctx.fillStyle = body; ctx.fill(); ctx.lineWidth = lw * .9; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(.13, -.33); ctx.lineTo(-.06, -.62); ctx.lineWidth = .016; ctx.strokeStyle = border; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-.135, -.58); ctx.quadraticCurveTo(-.2, -.48, -.17, -.36); ctx.lineTo(-.12, -.38); ctx.quadraticCurveTo(-.15, -.48, -.09, -.6); ctx.closePath(); ctx.fillStyle = dark; ctx.fill(); ctx.lineWidth = lw * .8; ctx.strokeStyle = INK; ctx.stroke();
  };
}
const ARJUN = { cols: ['#3a6fc4', '#3a6fc4'], hat: 'none', belt: false, hair: hairCap('#1d1a1f', true) };
const PRIYA_G = { cols: ['#e0609a', '#e0609a'], hat: 'none', belt: false, hair: hairCap('#1d1a1f'), behindHead: PINKY.behindHead };
// the bride: red lehenga with gold bands, a red chunri over her head, a maang tikka
const BRIDE = {
  cols: ['#b8142e', '#b8142e'], hat: 'none', belt: false, hair: hairCap('#1d1a1f'),
  headExtra: (ctx, hx, hy, hr) => {
    ctx.beginPath(); ctx.moveTo(hx - hr * 1.15, hy + hr * 1.1); ctx.quadraticCurveTo(hx - hr * 1.35, hy - hr * 1.2, hx, hy - hr * 1.28); ctx.quadraticCurveTo(hx + hr * 1.35, hy - hr * 1.2, hx + hr * 1.15, hy + hr * 1.1);
    ctx.lineTo(hx + hr * .95, hy + hr * 1.1); ctx.quadraticCurveTo(hx + hr * 1.05, hy - hr * .95, hx, hy - hr * 1.02); ctx.quadraticCurveTo(hx - hr * 1.05, hy - hr * .95, hx - hr * .95, hy + hr * 1.1); ctx.closePath();
    ctx.fillStyle = 'rgba(200,20,50,.92)'; ctx.fill(); ctx.lineWidth = .012; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx - hr * 1.1, hy + hr * .9); ctx.quadraticCurveTo(hx - hr * 1.3, hy - hr * 1.15, hx, hy - hr * 1.22); ctx.quadraticCurveTo(hx + hr * 1.3, hy - hr * 1.15, hx + hr * 1.1, hy + hr * .9); ctx.lineWidth = .014; ctx.strokeStyle = '#f2b632'; ctx.stroke();
    line(ctx, hx, hy - hr * 1.02, hx, hy - hr * .62, .008, '#f2b632'); circle(ctx, hx, hy - hr * .58, .022); ctx.fillStyle = '#f2b632'; ctx.fill();
    circle(ctx, hx, hy - hr * .4, .014); ctx.fillStyle = '#d0202a'; ctx.fill();
  },
  outfit: (ctx, legP, lw) => {
    const fL = legP.L[2], fR = legP.R[2], left = Math.min(fL[0], -.12) - .1, right = Math.max(fR[0], .12) + .1, bot = Math.max(fL[1], fR[1]) - .01;
    const sk = () => { ctx.beginPath(); ctx.moveTo(-.12, -.34); ctx.quadraticCurveTo(left - .06, (-.34 + bot) / 2, left - .02, bot); ctx.lineTo(right + .02, bot); ctx.quadraticCurveTo(right + .06, (-.34 + bot) / 2, .12, -.34); ctx.closePath(); };
    sk(); ctx.fillStyle = '#c4183a'; ctx.fill(); ctx.save(); sk(); ctx.clip();
    for (const yy of [bot - .03, bot - .1, -.2]) { ctx.fillStyle = '#f2b632'; ctx.fillRect(left - .1, yy - .012, right - left + .2, .024); }
    for (let r = 0; r < 4; r++) for (let k = -5; k <= 5; k++) { circle(ctx, k * .04 + (r % 2) * .02, -.15 + r * .06, .008); ctx.fillStyle = 'rgba(242,182,50,.85)'; ctx.fill(); }
    ctx.fillStyle = 'rgba(80,0,20,.25)'; ctx.fillRect(.04, -.4, .3, bot + .4); ctx.restore();
    sk(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke();
  },
};
const AUNTY1 = { cols: ['#6a3a9a', '#6a3a9a'], hat: 'none', belt: false, hair: hairCap('#4a4448'), behindHead: MAA.behindHead, headExtra: MAA.headExtra, outfit: makeSaree('#8a4ac4', '#f2b632', '#6a3a9a', '#5a2a8a') };
const AUNTY2 = { cols: ['#c46a1a', '#c46a1a'], hat: 'none', belt: false, hair: hairCap('#1d1a1f'), behindHead: MAA.behindHead, headExtra: MAA.headExtra, outfit: makeSaree('#e8862a', '#3a7a4a', '#c46a1a', '#b85a10') };
const UNCLE = { cols: ['#f3f0e6', '#f3f0e6'], hat: 'none', belt: false, hair: DADA.hair, headExtra: (ctx, hx, hy) => { ctx.beginPath(); ctx.moveTo(hx - .075, hy + .075); ctx.quadraticCurveTo(hx, hy + .025, hx + .075, hy + .075); ctx.quadraticCurveTo(hx, hy + .06, hx - .075, hy + .075); fillStroke(ctx, '#9a9690', .01); } };
const HALWAI = { cols: ['#f6f4ee', '#f6f4ee'], hat: 'none', belt: false, hair: DADA.hair,
  headExtra: (ctx, hx, hy) => { ctx.beginPath(); ctx.moveTo(hx - .07, hy + .07); ctx.quadraticCurveTo(hx, hy + .02, hx + .07, hy + .07); ctx.quadraticCurveTo(hx, hy + .055, hx - .07, hy + .07); fillStroke(ctx, '#2a2324', .01); } };

// ---- props ----
function weddingCard(ctx, x, y, s, a, t) {
  if (a <= 0) return; ctx.save(); ctx.translate(x, y); const k = backOut(clamp(a)); ctx.scale(s * k, s * k); ctx.rotate(-.04);
  softShadow(ctx, () => rrect(ctx, -260 + 10, -340 + 18, 520, 680, 20), 20, 'rgba(0,0,0,.4)');
  rrect(ctx, -260, -340, 520, 680, 20); ctx.fillStyle = lin(ctx, -260, -340, 260, 340, [[0, '#a8102a'], [1, '#6a0818']]); ctx.fill();
  rrect(ctx, -232, -312, 464, 624, 14); ctx.lineWidth = 8; ctx.strokeStyle = '#f2b632'; ctx.stroke();
  for (let i = 0; i < 14; i++) { const a0 = i / 14 * Math.PI; circle(ctx, Math.cos(a0) * 190, -250 + Math.sin(a0) * 40, 12); ctx.fillStyle = i % 2 ? '#ffb43a' : '#ff8a1a'; ctx.fill(); }
  text(ctx, 'ॐ', 0, -170, 90, '#f6d27a', INK, 0, 'Poppins', 700);
  text(ctx, 'शुभ विवाह', 0, -40, 66, '#ffe8b0', INK, 0, 'Poppins', 700);
  text(ctx, 'प्रिया', 0, 70, 58, '#ffffff', INK, 0, 'Poppins', 700); text(ctx, 'संग', 0, 132, 30, '#f6d27a', INK, 0, 'Poppins', 700); text(ctx, 'राहुल', 0, 192, 58, '#ffffff', INK, 0, 'Poppins', 700);
  ctx.fillStyle = 'rgba(255,255,255,.1)'; path(ctx, [[-260, -340], [-120, -340], [-260, -100]]); ctx.fill();
  ctx.restore();
}
function countdownBadge(ctx, x, y, n, a) {
  if (a <= 0) return; ctx.save(); ctx.translate(x, y); const k = backOut(clamp(a)); ctx.scale(k, k);
  circle(ctx, 0, 0, 110); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = '#d0202a'; ctx.stroke();
  text(ctx, `${n}`, 0, -18, 84, '#d0202a', INK, 0, 'Poppins', 700); text(ctx, 'दिन बाकी', 0, 50, 30, '#4a2a2a', INK, 0, 'Poppins', 700); ctx.restore();
}
function chained(ctx, x, y, s, a, t) { // a loan file wrapped in a chain with a padlock
  if (a <= 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  loanFile(ctx, 0, 0, 1.6, 0);
  const k = clamp(a); ctx.lineWidth = 14; ctx.strokeStyle = '#6a6e78';
  for (const sgn of [-1, 1]) for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; if (Math.abs(u) > k) continue; ellipse(ctx, u * 180, u * 120 * sgn, 22, 12, sgn * .6); ctx.stroke(); }
  if (k > .9) { ctx.save(); ctx.translate(0, 10 + Math.sin(t * 20) * 2 * (1 - clamp((a - .9) * 5))); rrect(ctx, -46, -10, 92, 74, 12); ctx.fillStyle = lin(ctx, -46, 0, 46, 0, [[0, '#f2c25a'], [1, '#a8741c']]); ctx.fill(); ctx.beginPath(); ctx.arc(0, -10, 30, Math.PI, 0); ctx.lineWidth = 12; ctx.strokeStyle = '#8a8e98'; ctx.stroke(); circle(ctx, 0, 22, 9); ctx.fillStyle = '#3a2a10'; ctx.fill(); ctx.restore(); }
  ctx.restore();
}
function checklist(ctx, x, y, s, ticks, a) { // the wedding to-do list: three ticks and one loan still pending
  if (a <= 0) return; ctx.save(); ctx.translate(x, y); const k = backOut(clamp(a)); ctx.scale(s * k, s * k); ctx.rotate(.03);
  softShadow(ctx, () => rrect(ctx, -230 + 8, -230 + 14, 460, 470, 18), 16, 'rgba(0,0,0,.35)');
  rrect(ctx, -230, -230, 460, 470, 18); ctx.fillStyle = '#fffdf6'; ctx.fill();
  text(ctx, 'शादी की तैयारी', 0, -180, 42, '#8a1428', INK, 0, 'Poppins', 700); ctx.fillStyle = '#e8c8b0'; ctx.fillRect(-190, -146, 380, 4);
  ['कार्ड', 'हलवाई', 'टेंट', 'पर्सनल लोन'].forEach((item, i) => { const yy = -90 + i * 85, done = i < 3 && ticks > i, pend = i === 3 && ticks > 3;
    rrect(ctx, -190, yy - 26, 52, 52, 10); ctx.lineWidth = 4; ctx.strokeStyle = '#8a7a6a'; ctx.stroke();
    text(ctx, item, -110, yy, 40, '#2a2a30', INK, 0, 'Poppins', 700, 'left');
    if (done) { ctx.beginPath(); ctx.moveTo(-180, yy); ctx.lineTo(-166, yy + 16); ctx.lineTo(-136, yy - 18); ctx.lineWidth = 9; ctx.strokeStyle = '#2f9a4a'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
    if (pend) { circle(ctx, -164, yy, 18); ctx.fillStyle = '#e8a01a'; ctx.fill(); text(ctx, '?', -164, yy + 2, 30, '#ffffff', INK, 0, 'Poppins', 700); }
  });
  ctx.restore();
}
function kadhai(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (let k = 0; k < 6; k++) { const fx = -60 + k * 24; ctx.beginPath(); ctx.moveTo(fx - 10, 40); ctx.quadraticCurveTo(fx, 40 - 34 - Math.sin(t * 18 + k) * 8, fx + 10, 40); ctx.fillStyle = k % 2 ? '#ff9a2a' : '#ffcf4a'; ctx.fill(); }
  ctx.beginPath(); ctx.ellipse(0, 0, 150, 40, 0, 0, Math.PI); ctx.fillStyle = lin(ctx, 0, 0, 0, 40, [[0, '#3a3a40'], [1, '#1a1a20']]); ctx.fill();
  ellipse(ctx, 0, 0, 150, 22); ctx.fillStyle = '#c88a2a'; ctx.fill();
  for (let i = 0; i < 6; i++) { const jx = -90 + i * 36, jy = -2 + Math.sin(t * 3 + i) * 3; ctx.beginPath(); for (let a = 0; a < 9; a += .3) { const r = 4 + a * 1.6; ctx.lineTo(jx + Math.cos(a) * r, jy + Math.sin(a) * r * .45); } ctx.lineWidth = 6; ctx.strokeStyle = '#ff9a1a'; ctx.stroke(); }
  for (let i = 0; i < 8; i++) { const p = (t * 1.5 + i / 8) % 1; circle(ctx, -110 + i * 30, -6 - p * 10, 3 * (1 - p)); ctx.fillStyle = 'rgba(255,240,200,.7)'; ctx.fill(); }
  steam(ctx, 0, -20, t, 3, 1, .45);
  ctx.restore();
}
function gossipBubble(ctx, x, y, str, a, big = false) {
  if (a <= 0) return; ctx.save(); ctx.translate(x, y); const k = backOut(clamp(a)); ctx.scale(k, k);
  ctx.font = `700 ${big ? 60 : 38}px Poppins`; const w = ctx.measureText(str).width + 60, h = big ? 110 : 76;
  softShadow(ctx, () => rrect(ctx, -w / 2 + 5, -h / 2 + 8, w, h, h / 2), 8, 'rgba(0,0,0,.3)');
  rrect(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fillStyle = big ? '#fff1f1' : '#ffffff'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = big ? '#d0202a' : INK; ctx.stroke();
  text(ctx, str, 0, 2, big ? 60 : 38, big ? '#c0181e' : '#2a2a30', INK, 0, 'Poppins', 700); ctx.restore();
}
// the report where one old loan appears twice
const REPORT_DUP = [['Savings Account', 'Active', 0], ['Personal Loan ••2210', 'Closed 2022', 2], ['Personal Loan ••2210', '₹1,20,000 Active', 1], ['Credit Card ••8034', 'Active', 0]];
function creditReportDup(ctx, x, y, s, flag, fixed = 0, mag = -1, t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-.02);
  softShadow(ctx, () => ctx.rect(-400 + 10, -500 + 16, 800, 1000), 20, 'rgba(0,0,0,.35)');
  ctx.fillStyle = '#fdfbf6'; ctx.fillRect(-400, -500, 800, 1000);
  ctx.fillStyle = THEME.navy; ctx.fillRect(-400, -500, 800, 120); text(ctx, 'CREDIT REPORT', -360, -460, 44, '#ffffff', INK, 0, 'Poppins', 700, 'left'); text(ctx, 'ARJUN', -360, -410, 30, THEME.green, INK, 0, 'Poppins', 700, 'left');
  REPORT_DUP.forEach(([name, st, kind], i) => {
    const ry = -300 + i * 170, dup = kind > 0 && flag > 0, gone = kind === 1 && fixed > 0;
    if (dup && !gone) { ctx.fillStyle = `rgba(224,57,47,${.12 + .12 * Math.abs(Math.sin(t * 8)) * clamp(flag)})`; ctx.fillRect(-380, ry - 60, 760, 130); ctx.lineWidth = 6; ctx.strokeStyle = '#e0392f'; ctx.strokeRect(-380, ry - 60, 760, 130); }
    if (gone) { ctx.fillStyle = 'rgba(114,190,68,.16)'; ctx.fillRect(-380, ry - 60, 760, 130); }
    ctx.save(); if (gone) ctx.globalAlpha = .45;
    text(ctx, name, -350, ry - 6, 36, '#24283a', INK, 0, 'Poppins', 700, 'left');
    text(ctx, gone ? 'Duplicate removed ✓' : st, 350, ry - 6, 30, gone ? '#3f8a2a' : kind === 1 && dup ? '#d0202a' : '#3f8a2a', INK, 0, 'Poppins', 700, 'right'); ctx.restore();
    if (gone) line(ctx, -350, ry - 6, -350 + 380 * clamp(fixed * 2), ry - 6, 6, '#3f8a2a');
    ctx.fillStyle = 'rgba(40,40,60,.12)'; ctx.fillRect(-380, ry + 72, 760, 3);
  });
  if (flag > .3 && fixed <= 0) { // a bracket joining the two rows: the same loan, twice
    const k = clamp((flag - .3) * 2); ctx.beginPath(); ctx.moveTo(390, -130 - 10); ctx.quadraticCurveTo(450, -130, 450, -45); ctx.quadraticCurveTo(450, 40, 390, 40 + 10); ctx.lineWidth = 8; ctx.strokeStyle = '#e0392f'; ctx.globalAlpha = k; ctx.stroke();
    circle(ctx, 450, -45, 46); ctx.fillStyle = '#e0392f'; ctx.fill(); text(ctx, '×2', 450, -43, 44, '#ffffff', INK, 0, 'Poppins', 700); ctx.globalAlpha = 1; }
  if (mag >= 0) { const my = -300 + mag * 170 * 2; ctx.save(); ctx.translate(-60, my); ctx.rotate(-.5); line(ctx, 90, 90, 220, 220, 26, '#3a2a22'); circle(ctx, 0, 0, 120); ctx.fillStyle = 'rgba(200,230,255,.25)'; ctx.fill(); ctx.lineWidth = 16; ctx.strokeStyle = '#2a2a30'; ctx.stroke(); ctx.restore(); }
  ctx.restore();
}
function loansBubble(ctx, x, y, n, a, stampOk = false) { // "2 LOANS" (the bank) or "1 LOAN, PAID" (Arjun)
  if (a <= 0) return; ctx.save(); ctx.translate(x, y); const k = backOut(clamp(a)); ctx.scale(k, k);
  softShadow(ctx, () => rrect(ctx, -250 + 6, -150 + 10, 500, 300, 30), 12, 'rgba(0,0,0,.35)');
  rrect(ctx, -250, -150, 500, 300, 30); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  for (let i = 0; i < n; i++) { const fx = (n === 1 ? 0 : (i - .5) * 190) - 60; ctx.save(); ctx.translate(fx, 0); rrect(ctx, -60, -80, 120, 150, 8); ctx.fillStyle = '#f0d9a0'; ctx.fill(); ctx.fillStyle = '#e2c278'; ctx.fillRect(-60, -80, 120, 22); text(ctx, 'LOAN', 0, -20, 26, '#5a3a1a', INK, 0, 'Poppins', 700); ctx.restore(); }
  text(ctx, `×${n}`, 170, 0, 80, n > 1 ? '#d0202a' : '#2f9a4a', INK, 0, 'Poppins', 700);
  if (stampOk) rubberStamp(ctx, -60, 10, .7, 'PAID', '#2f9a4a', 1);
  ctx.restore();
}

// ---- the wedding night: a mandap with marigolds, fairy lights, guests, a havan ----
const MANDAP_LIGHTS = (() => { const p = []; for (let r = 0; r < 3; r++) for (let i = 0; i <= 24; i++) { const u = i / 24; p.push([-300 + u * 1700, 180 + r * 90 + Math.sin(u * Math.PI * 5 + r) * 30]); } return p; })();
function paintMandap(c) {
  c.fillStyle = lin(c, 0, ST_Y0, 0, 1400, [[0, '#0e1030'], [1, '#2a1a40']]); c.fillRect(ST_X0, ST_Y0, ST_W, ST_H);
  const R = rng(19);
  for (let i = 0; i < 60; i++) { circle(c, ST_X0 + R() * ST_W, ST_Y0 + R() * 900, R() * 2 + .5); c.fillStyle = `rgba(255,255,255,${.3 + R() * .5})`; c.fill(); }
  // a shamiana tent wall behind, red and gold stripes
  for (let x = ST_X0, k = 0; x < ST_X0 + ST_W; x += 120, k++) { c.fillStyle = k % 2 ? '#a8142e' : '#e8a01a'; c.fillRect(x, 420, 120, 900); }
  c.fillStyle = 'rgba(20,0,20,.35)'; c.fillRect(ST_X0, 420, ST_W, 900);
  for (let x = ST_X0; x < ST_X0 + ST_W; x += 60) { c.beginPath(); c.arc(x + 30, 420, 30, 0, Math.PI); c.fillStyle = '#7a0a1e'; c.fill(); }
  // marigold strings hanging down the tent
  for (let x = ST_X0 + 40; x < ST_X0 + ST_W; x += 160) for (let k = 0; k < 18; k++) { circle(c, x + Math.sin(k) * 3, 460 + k * 34, 13); c.fillStyle = k % 2 ? '#ffb43a' : '#ff8a1a'; c.fill(); }
  // the mandap: four pillars, a canopy, garlands
  const mx0 = 180, mx1 = 900, mtop = 520, mbot = 1300;
  for (const px of [mx0, mx0 + 130, mx1 - 130, mx1]) { c.fillStyle = lin(c, px - 20, 0, px + 20, 0, [[0, '#f6d27a'], [.5, '#d9a23a'], [1, '#8a5a10']]); c.fillRect(px - 18, mtop, 36, mbot - mtop); for (let k = 0; k < 14; k++) { circle(c, px + Math.sin(k * 1.7) * 14, mtop + 40 + k * 52, 15); c.fillStyle = k % 2 ? '#ffb43a' : '#ff6a1a'; c.fill(); } }
  c.beginPath(); c.moveTo(mx0 - 60, mtop); c.quadraticCurveTo((mx0 + mx1) / 2, mtop - 200, mx1 + 60, mtop); c.lineTo(mx1 + 60, mtop + 40); c.lineTo(mx0 - 60, mtop + 40); c.closePath(); c.fillStyle = lin(c, 0, mtop - 200, 0, mtop + 40, [[0, '#d0182e'], [1, '#8a0a1e']]); c.fill();
  for (let i = 0; i < 20; i++) { const u = i / 19, gx = lerp(mx0 - 40, mx1 + 40, u), gy = mtop + 40 + Math.sin(u * Math.PI) * 50; circle(c, gx, gy, 14); c.fillStyle = i % 2 ? '#ffd04a' : '#ff8a1a'; c.fill(); }
  // floor, a red carpet, guests on chairs in the back as dark silhouettes
  c.fillStyle = lin(c, 0, 1300, 0, 2300, [[0, '#4a2a3a'], [1, '#6a3a4a']]); c.fillRect(ST_X0, 1300, ST_W, 1100);
  path(c, [[460, 1300], [620, 1300], [900, 2300], [180, 2300]]); c.fillStyle = '#9a1428'; c.fill(); c.fillStyle = 'rgba(242,182,50,.6)'; path(c, [[470, 1300], [480, 1300], [210, 2300], [190, 2300]]); c.fill(); path(c, [[600, 1300], [610, 1300], [890, 2300], [870, 2300]]); c.fill();
  for (let i = 0; i < 9; i++) { const gx = -300 + i * 200 + (i > 3 ? 360 : 0); if (gx > 1500) break; circle(c, gx, 1180, 40); c.fillStyle = 'rgba(30,10,30,.75)'; c.fill(); rrect(c, gx - 45, 1210, 90, 120, 30); c.fill(); }
  texture(c, ST_X0, 420, ST_W, 1900, .1);
}
function mandapLive(ctx, t) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  MANDAP_LIGHTS.forEach(([x, y], i) => { const tw = .55 + .45 * Math.sin(t * 4 + i * 2.1), col = ['255,210,90', '255,120,80', '255,240,200', '140,220,255'][i % 4];
    ctx.fillStyle = rad(ctx, x, y, 1, 20, [[0, `rgba(${col},${.9 * tw})`], [1, `rgba(${col},0)`]]); ctx.fillRect(x - 22, y - 22, 44, 44); });
  // the havan fire in the middle of the mandap
  const fx = 540, fy = 1290; ctx.fillStyle = rad(ctx, fx, fy - 40, 5, 260, [[0, 'rgba(255,170,60,.55)'], [1, 'rgba(255,120,40,0)']]); ctx.fillRect(fx - 300, fy - 300, 600, 600);
  ctx.restore();
  rrect(ctx, fx - 60, fy - 10, 120, 40, 6); ctx.fillStyle = '#8a5a3a'; ctx.fill();
  for (let k = 0; k < 7; k++) { const x = fx - 45 + k * 15, h = 40 + Math.sin(t * 14 + k * 1.3) * 14 + (k === 3 ? 20 : 0); ctx.beginPath(); ctx.moveTo(x - 9, fy - 8); ctx.quadraticCurveTo(x, fy - 8 - h * 1.5, x + 9, fy - 8); ctx.fillStyle = k % 2 ? '#ff8a1a' : '#ffd04a'; ctx.fill(); }
}
function petals(ctx, t, n = 40, a = 1) { const R = rng(3); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a;
  for (let i = 0; i < n; i++) { const sp = 120 + R() * 160, x = (R() * 1200 + Math.sin(t * 1.3 + i) * 40) % 1200 - 60, y = (R() * 2100 + t * sp) % 2100 - 100;
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i); ellipse(ctx, 0, 0, 12, 7); ctx.fillStyle = i % 3 ? '#ff8a1a' : (i % 2 ? '#e0304a' : '#ffd04a'); ctx.fill(); ctx.restore(); }
  ctx.restore(); }
function doli(ctx, x, y, s, t, bride = true) { // a decorated palanquin on two poles, the bride's face at the window
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  line(ctx, -420, -260, 420, -260, 16, '#7a4a1e');
  path(ctx, [[-170, -380], [170, -380], [200, -330], [-200, -330]]); ctx.fillStyle = lin(ctx, 0, -380, 0, -330, [[0, '#f2b632'], [1, '#a8741c']]); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-150, -380); ctx.quadraticCurveTo(0, -520, 150, -380); ctx.closePath(); ctx.fillStyle = '#c4183a'; ctx.fill(); circle(ctx, 0, -500, 16); ctx.fillStyle = '#f2b632'; ctx.fill();
  rrect(ctx, -170, -330, 340, 260, 10); ctx.fillStyle = lin(ctx, -170, 0, 170, 0, [[0, '#d0203a'], [1, '#8a0a20']]); ctx.fill();
  rrect(ctx, -90, -290, 180, 160, 70); ctx.fillStyle = '#3a0a14'; ctx.fill();
  for (let i = 0; i < 12; i++) { circle(ctx, -160 + i * 29, -330, 10); ctx.fillStyle = i % 2 ? '#ffd04a' : '#ff8a1a'; ctx.fill(); }
  for (const sx of [-170, 170]) for (let k = 0; k < 6; k++) { circle(ctx, sx, -310 + k * 42, 11); ctx.fillStyle = k % 2 ? '#ffd04a' : '#ff8a1a'; ctx.fill(); }
  ctx.restore();
  if (bride) { ctx.save(); ctx.beginPath(); ctx.roundRect(x - 90 * s, y - 290 * s, 180 * s, 160 * s, 70 * s); ctx.clip();
    drawStick(ctx, C2(BRIDE, { x, y: y - 130 * s + .77 * 200 * s * .9, s: 200 * s, shadow: false, arms: { L: [.3, -.2], R: [.3, -.2] }, face: { eyes: 'happy', mouth: 'smile' } })); ctx.restore(); }
}
