// The best score, as kept between visits. Anything stored that isn't a whole, non-negative number
// (an old format, a hand edit) counts as no record yet, so it can never break the game.

export const BEST_KEY = 'sky-raid:best';

// stored: the JSON kept from an earlier visit (or null).
export function readBest(stored) {
  let best;
  try {
    best = JSON.parse(stored);
  } catch {
    return 0;
  }
  return Number.isSafeInteger(best) && best > 0 ? best : 0;
}
