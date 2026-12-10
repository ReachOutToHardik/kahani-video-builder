// ---------- the last screen, kept simple (the user rejected fancy "AI-looking" end cards) ----------
// endCard(ctx, t, lt, o): white, calm, things fade up one after another.
//   With a brand: logo (or name), one tagline line, the url with a thin underline, a small grey disclaimer.
//   Without one: o.title / BRAND.tagline as the moral line in Lora, an optional small o.sub line under it.
function endCard(ctx, t, lt, o = {}) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  const a1 = clamp(lt * 2.5), a2 = clamp(lt * 2.5 - .6), a3 = clamp(lt * 2.5 - 1.2), a4 = clamp(lt * 2 - 1.6);
  const tagline = o.tagline ?? BRAND.tagline, url = o.url ?? BRAND.url, small = o.disclaimer ?? BRAND.disclaimer;
  if (hasBrand() && !o.moral) {
    ctx.save(); ctx.globalAlpha = a1; ctx.translate(540, 820 - 20 * (1 - easeOut(a1))); drawLogo(ctx, 0, 0, 720, false); ctx.restore();
    if (tagline) { ctx.save(); ctx.globalAlpha = a2; text(ctx, tagline, 540, 1080, 40, THEME.navy, INK, 0, 'Poppins', 700); ctx.restore(); }
    if (url) { ctx.save(); ctx.globalAlpha = a3; text(ctx, url, 540, 1170, 52, THEME.navy, INK, 0, 'Poppins', 700);
      ctx.fillStyle = THEME.green; ctx.fillRect(400, 1210, 280 * clamp(lt * 2.5 - 1.8), 5); ctx.restore(); }
  } else {
    const line1 = o.title || tagline || '';
    ctx.save(); ctx.globalAlpha = a1; ctx.translate(0, 20 * (1 - easeOut(a1)));
    wrapText(ctx, line1, 540, 900, 900, 60, '#24283a', 'Lora', 700); ctx.restore();
    ctx.save(); ctx.globalAlpha = a2; ctx.fillStyle = THEME.yellow; ctx.fillRect(470, 1040, 140 * a2, 6); ctx.restore();
    if (o.sub) { ctx.save(); ctx.globalAlpha = a3; wrapText(ctx, o.sub, 540, 1130, 760, 38, '#6a6c7a', 'Poppins', 700); ctx.restore(); }
  }
  if (small) { ctx.save(); ctx.globalAlpha = a4; text(ctx, small, 540, 1460, 22, '#7a7c90', INK, 0, 'Poppins', 700); ctx.restore(); }
}
// centred text wrapped to maxW, lines stacked around y
function wrapText(ctx, str, x, y, maxW, size, fill, font = 'Poppins', weight = 700) {
  if (!str) return; ctx.font = `${weight} ${size}px ${font}`;
  const words = str.split(' '), lines = []; let cur = '';
  for (const w of words) { const tryS = cur ? cur + ' ' + w : w; if (ctx.measureText(tryS).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tryS; }
  if (cur) lines.push(cur);
  const lh = size * 1.3; lines.forEach((ln, i) => text(ctx, ln, x, y + (i - (lines.length - 1) / 2) * lh, size, fill, INK, 0, font, weight));
}
