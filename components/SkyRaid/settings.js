// Sky Raid's settings, without React or the browser: the ones every game has (shooter/settings.js)
// and its own, read back from a stored copy.

import { commonSettings, readObject } from '@/components/shooter/settings';
import { DEFAULT_DIFFICULTY, DIFFICULTIES } from './difficulty';
import { LEVEL_COUNT } from './levels';

export const STORAGE_KEY = 'sky-raid:settings';

// stored: the JSON kept from an earlier visit (or null); preferred: navigator.languages.
export function readSettings(stored, preferred) {
  const saved = readObject(stored);
  return {
    ...commonSettings(saved, preferred),
    startLevel: Number.isInteger(saved.startLevel) && saved.startLevel >= 1 && saved.startLevel <= LEVEL_COUNT ? saved.startLevel : 1,
    difficulty: Object.hasOwn(DIFFICULTIES, saved.difficulty) ? saved.difficulty : DEFAULT_DIFFICULTY,
  };
}
