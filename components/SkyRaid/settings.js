// Sky Raid's settings, without React or the browser: what they are, their defaults and how a
// stored copy is read back. Anything missing or broken in it falls back to the default, so an old
// or hand-edited copy can never break the game.

import { DEFAULT_DIFFICULTY, DIFFICULTIES } from './difficulty';
import { LANGUAGES } from './i18n';
import { LEVEL_COUNT } from './levels';

export const STORAGE_KEY = 'sky-raid:settings';

// The first language the browser prefers that the game speaks; English if none.
export function defaultLanguage(preferred = []) {
  for (const tag of preferred) {
    const base = String(tag).toLowerCase().split('-')[0];
    if (base in LANGUAGES) return base;
  }
  return 'en';
}

// stored: the JSON kept from an earlier visit (or null); preferred: navigator.languages.
export function readSettings(stored, preferred) {
  const defaults = { language: defaultLanguage(preferred), autoFire: true, sound: true, startLevel: 1, difficulty: DEFAULT_DIFFICULTY };
  let saved;
  try {
    saved = JSON.parse(stored);
  } catch {
    return defaults;
  }
  if (!saved || typeof saved !== 'object') return defaults;
  return {
    language: saved.language in LANGUAGES ? saved.language : defaults.language,
    autoFire: typeof saved.autoFire === 'boolean' ? saved.autoFire : defaults.autoFire,
    sound: typeof saved.sound === 'boolean' ? saved.sound : defaults.sound,
    startLevel: Number.isInteger(saved.startLevel) && saved.startLevel >= 1 && saved.startLevel <= LEVEL_COUNT
      ? saved.startLevel
      : defaults.startLevel,
    difficulty: Object.hasOwn(DIFFICULTIES, saved.difficulty) ? saved.difficulty : defaults.difficulty,
  };
}
