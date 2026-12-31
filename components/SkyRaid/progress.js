// Sky Raid's progress, without React or the browser: what the player keeps from game to game
// (credits, the upgrades and weapons bought in the hangar, the weapon fitted, the furthest level
// reached), the hangar's prices,
// and what the upgrades make of the plane. Credits are earned alongside points and kept apart
// from them: spending never lowers a score, so the best score still says how well one plays.
// Anything missing or broken in a stored copy falls back to the start, so it can never break the
// game.

import { BASE_PLANE } from './engine';
import { LEVEL_COUNT } from './levels';
import { FIRST_WEAPON, WEAPONS } from './weapons';

export const PROGRESS_KEY = 'sky-raid:progress';
// Enemies score in proportion to how many hits they take (enemies.js), and a good player downs
// nearly all of them: 30 points a credit keeps a level's credits (~430 on level 1) in line with
// the hangar's prices.
export const POINTS_PER_CREDIT = 30;
export const REPAIR_PRICE = 3; // credits per point of health

// What the hangar sells for good, each in steps, at a price per step.
//   armor     — more health to the full bar, per step
//   firepower — fires that much more often, per step (on top of rapid fire)
//   shield    — every level starts with the shield up
export const UPGRADES = {
  armor: { prices: [300, 700, 1200], step: 25 },
  firepower: { prices: [400, 900, 1500], step: 0.15 },
  shield: { prices: [1500] },
};
const ITEMS = Object.keys(UPGRADES);

// weapons: those bought (the first one comes with the plane); weapon: the one fitted.
export const newProgress = () => ({
  credits: 0, reached: 1, upgrades: { armor: 0, firepower: 0, shield: 0 }, weapons: [], weapon: FIRST_WEAPON,
});

// stored: the JSON kept from an earlier visit (or null).
export function readProgress(stored) {
  const progress = newProgress();
  let saved;
  try {
    saved = JSON.parse(stored);
  } catch {
    return progress;
  }
  if (!saved || typeof saved !== 'object') return progress;
  if (Number.isSafeInteger(saved.credits) && saved.credits >= 0) progress.credits = saved.credits;
  if (Number.isInteger(saved.reached) && saved.reached >= 1 && saved.reached <= LEVEL_COUNT) progress.reached = saved.reached;
  for (const item of ITEMS) {
    const steps = saved.upgrades?.[item];
    if (Number.isInteger(steps) && steps >= 0 && steps <= UPGRADES[item].prices.length) progress.upgrades[item] = steps;
  }
  if (Array.isArray(saved.weapons)) progress.weapons = Object.keys(WEAPONS).filter((name) => WEAPONS[name].price > 0 && saved.weapons.includes(name));
  if (Object.hasOwn(WEAPONS, saved.weapon) && owns(progress, saved.weapon)) progress.weapon = saved.weapon;
  return progress;
}

// The credits a game's score is worth.
export const creditsFor = (score) => Math.floor(score / POINTS_PER_CREDIT);

// The price of the next step of `item`, or null once it's all bought.
export const priceOf = (progress, item) => UPGRADES[item].prices[progress.upgrades[item]] ?? null;

// Progress with the next step of `item` bought, or null if it can't be (all bought, or too dear).
export function buy(progress, item) {
  const price = priceOf(progress, item);
  if (price === null || price > progress.credits) return null;
  return { ...progress, credits: progress.credits - price, upgrades: { ...progress.upgrades, [item]: progress.upgrades[item] + 1 } };
}

export const owns = (progress, weapon) => WEAPONS[weapon].price === 0 || progress.weapons.includes(weapon);

// Progress with `weapon` fitted, bought first if it isn't owned yet; null if it's too dear.
export function fit(progress, weapon) {
  if (owns(progress, weapon)) return { ...progress, weapon };
  const { price } = WEAPONS[weapon];
  if (price > progress.credits) return null;
  return { ...progress, credits: progress.credits - price, weapons: [...progress.weapons, weapon], weapon };
}

// Progress after a game banks `credits` and has made it to level `reached`.
export const bank = (progress, credits, reached = progress.reached) => ({
  ...progress,
  credits: progress.credits + credits,
  reached: Math.min(LEVEL_COUNT, Math.max(progress.reached, reached)),
});

// Progress with `credits` spent, or null if there aren't that many.
export const spend = (progress, credits) => (credits > progress.credits ? null : { ...progress, credits: progress.credits - credits });

// What a full repair costs, from `health` up to `maxHealth`.
export const repairCost = (health, maxHealth) => Math.ceil(Math.max(0, maxHealth - health) * REPAIR_PRICE);

// The plane the upgrades and the weapon fitted make (see BASE_PLANE in engine.js).
export const planeFor = ({ upgrades: { armor, firepower, shield }, weapon }) => ({
  maxHealth: BASE_PLANE.maxHealth + armor * UPGRADES.armor.step,
  fireRate: BASE_PLANE.fireRate + firepower * UPGRADES.firepower.step,
  shieldEachLevel: shield > 0,
  weapon,
});
