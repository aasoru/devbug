'use client';

import { useState } from 'react';

import { loadStored, saveStored } from '@/components/shooter/storage';
import { BEST_KEY, readBest } from '../bestScore';

// The best score in each difficulty in this browser, kept across reloads. Read once on mount (the
// game only renders in the browser); `record(score, difficulty)` keeps a game's score if it beats
// that difficulty's.
export function useBestScore() {
  const [best, setBest] = useState(() => readBest(loadStored(BEST_KEY)));
  const record = (score, difficulty) => {
    if (score <= best[difficulty]) return;
    const next = { ...best, [difficulty]: score };
    setBest(next);
    saveStored(BEST_KEY, next);
  };
  return [best, record];
}
