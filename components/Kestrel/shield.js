// Kestrel's shield, without React or 3D: there are no lives and no safe moments after a hit, only
// energy. The plane's own shield comes back very slowly, and only while it isn't firing, so
// letting go of the trigger is a choice. Extra shields, bought or picked up, go first and don't come back.
// `state` is whatever holds { energy, extra, weapons, selected }: a game (engine.js).

import { selectFrom, selectable } from './weapons';

export const FULL = 100; // the plane's own shield, and each extra one
export const MAX_EXTRA = 5;
export const REGEN = { rate: 1.5, after: 0.6 }; // points/s, once the guns have been quiet this long (s)
export const CRITICAL = 10; // with less energy than this, every hit costs a weapon

// Takes `damage` off the extra shields, then off the plane's own; what's left of the plane's when
// it was already critical costs a weapon too, unless it's only a graze (`breaks` false: what grinding
// against something takes a frame at a time). Returns the weapon lost, or null.
export function takeDamage(state, damage, breaks = true) {
  const critical = state.energy < CRITICAL;
  const absorbed = Math.min(state.extra, damage);
  state.extra -= absorbed;
  state.energy = Math.max(0, state.energy - (damage - absorbed));
  return breaks && critical && absorbed < damage && state.energy > 0 ? loseWeapon(state) : null;
}

// The next weapon to go: the one selected, then the other selectable ones, then the rest.
function loseWeapon(state) {
  const { weapons } = state;
  const lost = state.selected ?? weapons.find(selectable) ?? weapons.at(-1) ?? null;
  if (lost === null) return null;
  weapons.splice(weapons.indexOf(lost), 1);
  if (lost === state.selected) state.selected = selectFrom(weapons, null);
  return lost;
}

// Energy picked up or bought: the plane's own shield first; what's over tops up an extra one that's
// been hit, never adds one.
export function recharge(state, points) {
  const own = Math.min(points, FULL - state.energy);
  state.energy += own;
  const worn = state.extra % FULL;
  if (worn > 0) state.extra += Math.min(points - own, FULL - worn);
}

// How many extra shields are left, the one being worn down included.
export const extraShields = ({ extra }) => Math.ceil(extra / FULL);
