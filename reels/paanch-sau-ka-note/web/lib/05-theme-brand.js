// ---------- theme colours and the (optional) brand slot ----------
// A reel has no brand unless its web/brand.config.js fills one in. With no brand:
//   drawLogo() draws nothing, officeWall() hangs a plain framed picture, endCard() is a moral/title card.
// With a brand: set name/tagline/url (and optionally logo PNGs inside web/brand/), see references/brand-slot.md.

const THEME = Object.assign({ navy: '#24305e', navyDeep: '#151c3c', red: '#e63946', yellow: '#f4c430', green: '#4caf50' }, (window.BRAND_CONFIG || {}).colors || {});
const ACCENT = THEME.navy, ACCENT_DEEP = THEME.navyDeep, ACCENT_GOLD = THEME.yellow;
const BRAND = Object.assign({ name: '', tagline: '', url: '', disclaimer: '', logo: '', logoWhite: '' }, window.BRAND_CONFIG || {});
const BRAND_IMG = {};
window.READY = Promise.all([['color', BRAND.logo], ['white', BRAND.logoWhite]].filter(([, src]) => src).map(([k, src]) => new Promise(res => {
  const im = new Image(); im.onload = () => { BRAND_IMG[k] = im; res(); }; im.onerror = () => { console.log('brand logo failed to load: ' + src); res(); }; im.src = src;
})));
const hasBrand = () => !!(BRAND.name || BRAND_IMG.color || BRAND_IMG.white);

// the logo at (x, y) about w wide; falls back to the brand name as a wordmark, or nothing
function drawLogo(ctx, x, y, w, white = false, align = 'center') {
  const img = (white ? BRAND_IMG.white || BRAND_IMG.color : BRAND_IMG.color || BRAND_IMG.white);
  if (img) { const h = w * img.height / img.width, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; ctx.drawImage(img, x0, y - h / 2, w, h); return; }
  if (!BRAND.name) return;
  const size = Math.min(w / Math.max(3, BRAND.name.length * .62), w * .3);
  text(ctx, BRAND.name, x, y, size, white ? '#ffffff' : THEME.navy, INK, 0, 'Poppins', 700, align);
}
const brandWordmark = (ctx, x, y, size, align = 'center', white = true) => drawLogo(ctx, x, y, size * 5.4, white, align);

// the office wall: the brand sign if there is a brand, else a framed landscape print
function officeWall(ctx, cam) {
  applyCam(ctx, cam, .85);
  softShadow(ctx, () => rrect(ctx, 130 + 8, 450 + 12, 460, 180, 18), 12, 'rgba(0,0,0,.25)');
  if (hasBrand()) { rrect(ctx, 130, 450, 460, 180, 18); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = THEME.navy; ctx.stroke(); drawLogo(ctx, 360, 540, 400, false); }
  else {
    rrect(ctx, 130, 450, 460, 180, 10); ctx.fillStyle = '#3a2e26'; ctx.fill();
    ctx.save(); rrect(ctx, 146, 466, 428, 148, 4); ctx.clip();
    ctx.fillStyle = lin(ctx, 0, 466, 0, 614, [[0, '#f3c98a'], [1, '#f6e6c8']]); ctx.fillRect(146, 466, 428, 148);
    circle(ctx, 470, 520, 26); ctx.fillStyle = '#f7a64a'; ctx.fill();
    path(ctx, [[146, 614], [250, 530], [330, 590], [420, 520], [574, 614]]); ctx.fillStyle = '#5f7a5a'; ctx.fill();
    path(ctx, [[146, 614], [220, 580], [300, 614]]); ctx.fillStyle = '#3f5a3e'; ctx.fill();
    ctx.restore();
  }
  applyCam(ctx, cam, 1);
}
