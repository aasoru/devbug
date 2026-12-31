// The best score in each difficulty (a hard game's isn't comparable with an easy one's), as kept
// between visits: { easy, normal, hard }. Anything stored that isn't a whole, non-negative number
// (a hand edit) counts as no record yet, so it can never break the game.

import { BASE, DIFFICULTIES } from './difficulty';

export const BEST_KEY = 'sky-raid:best';

const score = (value) => (Number.isSafeInteger(value) && value > 0 ? value : 0);

// stored: the JSON kept from an earlier visit (or null). Before there were difficulties it was a
// single number, made in what is now the base one.
export function readBest(stored) {
  let saved = null;
  try {
    saved = JSON.parse(stored);
  } catch {
    // Not JSON: no record.
  }
  const best = typeof saved === 'number' ? { [BASE]: saved } : saved;
  return Object.fromEntries(Object.keys(DIFFICULTIES).map((name) => [name, score(best?.[name])]));
}
