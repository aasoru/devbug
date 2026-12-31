// Kestrel's pilot, without React or the browser: what's kept from mission to mission (credits, the
// shield as it came back, bombs, weapons) and what the hangar buys and sells. Every change makes a
// new object, or null if it can't be made. Anything missing or broken in a stored copy falls back
// to a new pilot's, so it can never break the game.

import { readObject } from '@/components/shooter/settings';
import { extraShields, FULL, MAX_EXTRA } from './shield';
import { BUILT_IN, selectable, selectFrom, SELL_SHARE, WEAPONS } from './weapons';

export const PILOT_KEY = 'kestrel:pilot';
export const MAX_BOMBS = 5;
export const ENERGY_PACK = 25; // points one buys

// What the hangar sells besides weapons.
export const SUPPLIES = {
  energy: { price: 12_000 },
  extra: { price: 80_000 },
  bomb: { price: 32_000 },
};
export const FOR_SALE = Object.keys(WEAPONS).filter((weapon) => weapon !== BUILT_IN);

// weapons: those bought (the built-in one goes without saying); extra: points of extra shields;
// flown: missions completed. A new one takes off with an extra shield: going down pays nothing, so
// without it whoever isn't good at this yet would never earn what makes it easier.
export const newPilot = () => ({ credits: 0, energy: FULL, extra: FULL, bombs: 1, weapons: [], selected: null, flown: 0 });

const whole = (value, max) => Number.isSafeInteger(value) && value >= 0 && value <= max;

// stored: the JSON kept from an earlier visit (or null).
export function readPilot(stored) {
  const pilot = newPilot();
  const saved = readObject(stored);
  if (whole(saved.credits, Number.MAX_SAFE_INTEGER)) pilot.credits = saved.credits;
  if (whole(saved.energy, FULL) && saved.energy > 0) pilot.energy = saved.energy;
  if (whole(saved.extra, FULL * MAX_EXTRA)) pilot.extra = saved.extra;
  if (whole(saved.bombs, MAX_BOMBS)) pilot.bombs = saved.bombs;
  if (whole(saved.flown, Number.MAX_SAFE_INTEGER)) pilot.flown = saved.flown;
  if (Array.isArray(saved.weapons)) pilot.weapons = FOR_SALE.filter((weapon) => saved.weapons.includes(weapon));
  pilot.selected = pilot.weapons.includes(saved.selected) && selectable(saved.selected) ? saved.selected : selectFrom(pilot.weapons, null);
  return pilot;
}

// How many of `item` the pilot has, and whether another fits.
export function stockOf(pilot, item) {
  if (item === 'energy') return { has: pilot.energy, full: pilot.energy >= FULL };
  if (item === 'extra') return { has: extraShields(pilot), full: pilot.extra > FULL * (MAX_EXTRA - 1) };
  if (item === 'bomb') return { has: pilot.bombs, full: pilot.bombs >= MAX_BOMBS };
  const has = pilot.weapons.includes(item) ? 1 : 0;
  return { has, full: has === 1 };
}

export const priceOf = (item) => (SUPPLIES[item] ?? WEAPONS[item]).price;
export const saleValue = (item) => Math.floor(priceOf(item) * SELL_SHARE);

// The pilot with one more `item`; null if it doesn't fit or is too dear.
export function buy(pilot, item) {
  const price = priceOf(item);
  if (stockOf(pilot, item).full || price > pilot.credits) return null;
  const paid = { ...pilot, credits: pilot.credits - price };
  if (item === 'energy') return { ...paid, energy: Math.min(FULL, pilot.energy + ENERGY_PACK) };
  if (item === 'extra') return { ...paid, extra: pilot.extra + FULL };
  if (item === 'bomb') return { ...paid, bombs: pilot.bombs + 1 };
  const weapons = [...pilot.weapons, item];
  return { ...paid, weapons, selected: selectable(item) ? item : pilot.selected };
}

// What can be sold back: whole things only, so no energy and no worn shield.
export const canSell = (pilot, item) => {
  if (item === 'energy') return false;
  if (item === 'extra') return pilot.extra >= FULL;
  return stockOf(pilot, item).has > 0;
};

// The pilot with one `item` less and part of its price back; null if there's none to sell.
export function sell(pilot, item) {
  if (!canSell(pilot, item)) return null;
  const paid = { ...pilot, credits: pilot.credits + saleValue(item) };
  if (item === 'extra') return { ...paid, extra: pilot.extra - FULL };
  if (item === 'bomb') return { ...paid, bombs: pilot.bombs - 1 };
  const weapons = pilot.weapons.filter((weapon) => weapon !== item);
  return { ...paid, weapons, selected: pilot.selected === item ? selectFrom(weapons, null) : pilot.selected };
}

// The pilot back from a mission: what the game (engine.js) left of the plane, and, if it was
// completed, what it earned.
export const debrief = (pilot, game) => ({
  ...pilot,
  credits: pilot.credits + (game.won ? game.earned : 0),
  energy: Math.max(1, Math.round(game.energy)),
  extra: Math.round(game.extra),
  bombs: game.bombs,
  weapons: [...game.weapons],
  selected: game.selected,
  flown: pilot.flown + (game.won ? 1 : 0),
});
