// Kestrel's weapons, without React or 3D. As in the shooters of the nineties it takes after, the plane
// carries several at once: the `always` ones all fire together, and of the rest only the one
// selected does, changed in flight. Each hits only some surfaces: a missile made for planes flies
// over a tank, so what's selected matters as much as what's owned.
//   price  — credits, new (sold back at SELL_SHARE of it)
//   every  — s between volleys; damage — what one shot takes off; speed — units/s
//   from   — where on the plane each shot of a volley leaves, across it
//   hits   — the surfaces it can hit (SURFACES)
//   tracks — aims at the nearest thing it can hit, wherever it is
//   beam   — a ray up the field instead of shots: how long each lasts (s) and how wide it is;
//            it goes through everything, taking `damage` a second
export const SURFACES = ['air', 'ground', 'structure'];

export const WEAPONS = {
  guns: { price: 0, always: true, every: 0.086, damage: 1, speed: 22, from: [-0.17, 0.17], hits: ['air', 'ground', 'structure'] },
  micro: { price: 176_000, always: true, every: 0.17, damage: 2, speed: 16, from: [-0.5, 0.5], hits: ['air', 'ground'] },
  interceptor: { price: 64_000, every: 0.43, damage: 4, speed: 15, from: [-0.36, 0.36], hits: ['air'] },
  striker: { price: 110_000, every: 0.86, damage: 20, speed: 12, from: [-0.36, 0.36], hits: ['ground', 'structure'] },
  tracker: { price: 251_000, every: 0.043, damage: 1, speed: 24, from: [0], hits: ['air', 'ground'], tracks: true },
  beam: { price: 950_000, every: 0.3, damage: 140, from: [0], hits: ['air', 'ground'], beam: { lasts: 0.17, width: 0.5 } },
};
export const BUILT_IN = 'guns'; // it comes with the plane: never sold nor lost
export const SELL_SHARE = 0.5;

export const selectable = (weapon) => !WEAPONS[weapon].always;
export const canHit = (weapon, surface) => WEAPONS[weapon].hits.includes(surface);

// The selectable weapon `step` places after `selected` among those in `owned` (1 the next, -1 the
// one before), round and round, in WEAPONS' order; null if none is.
export function selectFrom(owned, selected, step = 1) {
  const choices = Object.keys(WEAPONS).filter((weapon) => selectable(weapon) && owned.includes(weapon));
  if (choices.length === 0) return null;
  const at = choices.indexOf(selected);
  if (at < 0) return choices[0];
  return choices[(at + step + choices.length) % choices.length];
}
