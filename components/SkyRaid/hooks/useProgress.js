'use client';

import { useStored } from '@/components/shooter/hooks/useStored';
import { PROGRESS_KEY, readProgress } from '../progress';

// The player's progress (credits, upgrades, the furthest level reached: progress.js), kept in
// this browser across games and reloads. `change(update)` applies one of progress.js's updates
// (bank, buy…) and saves the result; an update that returns null (a purchase that can't be made)
// changes nothing.
export function useProgress() {
  const [progress, save] = useStored(PROGRESS_KEY, readProgress);
  const change = (update) => {
    const next = update(progress);
    if (next) save(next);
    return next;
  };
  return [progress, change];
}
