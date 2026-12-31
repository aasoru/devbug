// How damage getting through shakes the plane, without React or 3D: hard at first and dying out
// over a moment, as an offset and a roll the scene adds to where it draws the plane (drawn only:
// the hitbox stays). The shield taking a hit doesn't shake it, nor does anything with reduced
// motion (the blinking already says it).

export const SHAKE = { for: 0.45, amount: 0.18, roll: 0.35 }; // s, world units, rad

const offset = { x: 0, y: 0, roll: 0 }; // reused: asked for every frame

// sinceHit: s since damage last got through (Infinity before the first hit). Only computed while
// shaking: sin(Infinity) is NaN, which 0 × doesn't cancel, and a NaN position hides the plane.
export function shakeAt(sinceHit, calm) {
  const strength = !calm && sinceHit < SHAKE.for ? 1 - sinceHit / SHAKE.for : 0;
  if (strength === 0) {
    offset.x = offset.y = offset.roll = 0;
    return offset;
  }
  offset.x = strength * SHAKE.amount * Math.sin(sinceHit * 70);
  offset.y = strength * SHAKE.amount * Math.sin(sinceHit * 53 + 1);
  offset.roll = strength * SHAKE.roll * Math.sin(sinceHit * 61);
  return offset;
}
