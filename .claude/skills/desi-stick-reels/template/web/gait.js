// ---------- a real walk cycle for the stick rig ----------
// The rig's limb angles are mirrored per side (positive a1 swings a limb AWAY from the body's centre
// line on that side), so "forward" for the left leg is a negative a1 and for the right leg positive.
// Old walkLegs swung both legs the same way (a hop). Here each leg alternates: a STANCE phase where
// the planted foot rolls back under the hip with the knee nearly straight, then a SWING phase where the
// knee folds and the foot comes through. The phase is driven by DISTANCE travelled, so feet never slide:
// one full cycle covers exactly the ground two planted feet push past.
const LEG = .31;                                   // thigh + shin, in rig units
function gaitCycleLen(s, o = {}) { const A = o.amp ?? .42, stance = o.stance ?? .6; return 2 * LEG * Math.sin(A) * s / stance; }
function gait(dist, s, o = {}) {
  // dist: pixels travelled; s: the figure's scale; o.weight: 0 = standing, 1 = full walk (blend in/out)
  const A = o.amp ?? .42, K = o.knee ?? 1.15, stance = o.stance ?? .6, w = clamp(o.weight ?? 1);
  const C = gaitCycleLen(s, o), p0 = ((dist / C) % 1 + 1) % 1;
  const leg = (p) => {
    let th, k;
    if (p < stance) { const u = p / stance; th = lerp(A, -A, u); k = .06 + .05 * Math.sin(Math.PI * u); }
    else { const u = (p - stance) / (1 - stance), e = u * u * (3 - 2 * u); th = lerp(-A, A, e); k = .1 + K * Math.sin(Math.PI * Math.min(1, u * 1.15)); }
    return [th * w, k * w];
  };
  const [tL, kL] = leg(p0), [tR, kR] = leg((p0 + .5) % 1);
  // arms swing against the legs on the same side, elbows bend more on the forward swing
  const arm = (th) => { const f = -th * (o.armSwing ?? .9); return [f, .25 + Math.max(0, f) * .9]; };
  const [aL, eL] = arm(tL), [aR, eR] = arm(tR);
  const stand = o.standArms ?? .16;
  const bob = (o.bob ?? .014) * w * Math.cos(4 * Math.PI * p0);   // lowest at each footfall, highest as the legs pass
  return {
    legs: { L: [-tL + .03, kL], R: [tR + .03, -kR] },
    arms: o.noArms ? undefined : { L: [lerp(stand, stand - aL, w), -lerp(.15, eL, w)], R: [lerp(stand, stand + aR, w), lerp(-.15, eR, w)] },
    bob, lean: (o.lean ?? .05) * w, headTilt: Math.sin(4 * Math.PI * p0) * .02 * w,
  };
}
// a sneak: slow, crouched, knees high, a pause on each planted foot
function sneakGait(dist, s, o = {}) { return gait(dist, s, Object.assign({ amp: .5, knee: 1.9, stance: .55, bob: .03, lean: .14, armSwing: .3 }, o)); }
// for something that walks from x0 to x1 between t0 and t1 with an ease: its x, its speed weight and the gait
function walkTo(t, t0, t1, x0, x1, s, o = {}) {
  const u = clamp((t - t0) / (t1 - t0)), e = o.ease === false ? u : u * u * (3 - 2 * u), x = lerp(x0, x1, e);
  const sp = Math.abs(x1 - x0) * (o.ease === false ? 1 : 6 * u * (1 - u)) / Math.max(.001, t1 - t0);   // px per second at this moment
  const weight = clamp(sp / 120) * (u < 1 ? 1 : 0);
  const g = (o.sneak ? sneakGait : gait)(Math.abs(x - x0), s, Object.assign({ weight }, o));
  return Object.assign({ x, moving: weight > .05, flip: x1 < x0 ? -1 : 1 }, g);
}
