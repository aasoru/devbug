'use client';

import { useStored } from '@/components/shooter/hooks/useStored';
import { BEST_KEY, readBest } from '../bestScore';

// The best score in each difficulty in this browser, kept across reloads. `record(score,
// difficulty)` keeps a game's score if it beats that difficulty's.
export function useBestScore() {
  const [best, save] = useStored(BEST_KEY, readBest);
  const record = (score, difficulty) => {
    if (score > best[difficulty]) save({ ...best, [difficulty]: score });
  };
  return [best, record];
}
