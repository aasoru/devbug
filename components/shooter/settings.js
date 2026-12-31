// The settings every game has (language, auto fire, sound), without React or the browser: their
// defaults and how a stored copy is read back. Anything missing or broken in it falls back to the
// default, so an old or hand-edited copy can never break a game.

import { defaultLanguage, LANGUAGES } from './language';

// What a stored text (or null) holds, as an object: an empty one if it's missing or broken.
export function readObject(stored) {
  try {
    const saved = JSON.parse(stored);
    return saved && typeof saved === 'object' ? saved : {};
  } catch {
    return {};
  }
}

const flag = (value, fallback) => (typeof value === 'boolean' ? value : fallback);

// saved: readObject's; preferred: navigator.languages; autoFire: whether the game starts with it on.
export const commonSettings = (saved, preferred, { autoFire = true } = {}) => ({
  language: saved.language in LANGUAGES ? saved.language : defaultLanguage(preferred),
  autoFire: flag(saved.autoFire, autoFire),
  sound: flag(saved.sound, true),
});
