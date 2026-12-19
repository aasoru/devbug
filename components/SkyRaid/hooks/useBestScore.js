'use client';

import { useState } from 'react';

import { BEST_KEY, readBest } from '../bestScore';
import { loadStored, saveStored } from '../storage';

// The best score in this browser, kept across reloads. Read once on mount (the game only renders
// in the browser); `record(score)` keeps a game's score if it beats it.
export function useBestScore() {
  const [best, setBest] = useState(() => readBest(loadStored(BEST_KEY)));
  const record = (score) => {
    if (score <= best) return;
    setBest(score);
    saveStored(BEST_KEY, score);
  };
  return [best, record];
}
