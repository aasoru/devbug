'use client';

import { useState } from 'react';

import { loadStored, saveStored } from '@/components/shooter/storage';
import { PROGRESS_KEY, readProgress } from '../progress';

// The player's progress (credits, upgrades, the furthest level reached: progress.js), kept in
// this browser across games and reloads. Read once on mount (the game only renders in the
// browser). `change(update)` applies one of progress.js's updates (bank, buy…) and saves the
// result; an update that returns null (a purchase that can't be made) changes nothing.
export function useProgress() {
  const [progress, setProgress] = useState(() => readProgress(loadStored(PROGRESS_KEY)));
  const change = (update) => {
    const next = update(progress);
    if (!next) return null;
    setProgress(next);
    saveStored(PROGRESS_KEY, next);
    return next;
  };
  return [progress, change];
}
