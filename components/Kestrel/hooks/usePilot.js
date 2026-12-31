'use client';

import { useStored } from '@/components/shooter/hooks/useStored';
import { PILOT_KEY, readPilot } from '../pilot';

// The pilot (pilot.js), kept in this browser across missions and reloads. `change(update)` applies one
// of pilot.js's updates (buy, sell, debrief…) and saves the result; one that returns null (a
// purchase that can't be made) changes nothing.
export function usePilot() {
  const [pilot, save] = useStored(PILOT_KEY, readPilot);
  const change = (update) => {
    const next = update(pilot);
    if (next) save(next);
    return next;
  };
  return [pilot, change];
}
