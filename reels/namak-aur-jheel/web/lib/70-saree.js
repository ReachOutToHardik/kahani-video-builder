// ---------- a saree outfit (on MAA by default; copy the hook to dress anyone) ----------

// Maa in a saree: green blouse, a red saree with a gold border, the skirt down to her feet, the pallu over her shoulder
const SAREE = { body: '#c4223c', dark: '#8e1428', border: '#f2b632', blouse: '#2a7a4a' };
MAA.cols = [SAREE.blouse, SAREE.blouse];
MAA.outfit = (ctx, legP, lw) => {
  // the skirt reaches from the waist to wherever the feet are, so it follows walking and reaching
  const fL = legP.L[2], fR = legP.R[2], kL = legP.L[1], kR = legP.R[1];
  const left = Math.min(fL[0], kL[0], -.1) - .05, right = Math.max(fR[0], kR[0], .1) + .05, bot = Math.max(fL[1], fR[1]) - .015;
  const skirt = () => { ctx.beginPath(); ctx.moveTo(-.13, -.36); ctx.quadraticCurveTo(left - .02, (-.36 + bot) / 2, left, bot); ctx.lineTo(right, bot); ctx.quadraticCurveTo(right + .02, (-.36 + bot) / 2, .13, -.36); ctx.closePath(); };
  skirt(); ctx.fillStyle = SAREE.body; ctx.fill();
  ctx.save(); skirt(); ctx.clip();
  for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(k * .035, -.34); ctx.lineTo(k * .055, bot); ctx.lineWidth = .006; ctx.strokeStyle = 'rgba(80,0,20,.35)'; ctx.stroke(); }
  for (let r = 0; r < 4; r++) for (let k = -4; k <= 4; k++) { circle(ctx, k * .045 + (r % 2) * .022, -.27 + r * .07, .007); ctx.fillStyle = 'rgba(242,182,50,.75)'; ctx.fill(); }
  ctx.fillStyle = SAREE.border; ctx.fillRect(left - .05, bot - .035, right - left + .1, .035);
  ctx.fillStyle = 'rgba(80,0,20,.25)'; ctx.fillRect(.02, -.4, .2, bot + .4);
  ctx.restore();
  skirt(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke();
  // the pallu: from the right hip up across the chest and over the left shoulder, its end falling behind
  ctx.beginPath(); ctx.moveTo(.13, -.33); ctx.lineTo(.04, -.31); ctx.lineTo(-.135, -.58); ctx.lineTo(-.06, -.62); ctx.closePath();
  ctx.fillStyle = SAREE.body; ctx.fill(); ctx.lineWidth = lw * .9; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(.13, -.33); ctx.lineTo(-.06, -.62); ctx.lineWidth = .016; ctx.strokeStyle = SAREE.border; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-.135, -.58); ctx.quadraticCurveTo(-.2, -.48, -.17, -.36); ctx.lineTo(-.12, -.38); ctx.quadraticCurveTo(-.15, -.48, -.09, -.6); ctx.closePath(); ctx.fillStyle = SAREE.dark; ctx.fill(); ctx.lineWidth = lw * .8; ctx.strokeStyle = INK; ctx.stroke();
};

