// The things on the field (ships, shots, pickups), without React or 3D.

// Whether two round ones, of radius ra and rb, touch.
export const touching = (a, ra, b, rb) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < (ra + rb) ** 2;

// Removes, in place, the items `keep` rejects (no new arrays every frame).
export function prune(list, keep) {
  let n = 0;
  for (const item of list) if (keep(item)) list[n++] = item;
  list.length = n;
}
