// Kestrel's settings, without React or the browser: the ones every game has (shooter/settings.js).
// Auto fire starts off: the shield only comes back while the guns are quiet, so when to let go of
// the trigger is part of the game.

import { commonSettings, readObject } from '@/components/shooter/settings';

export const SETTINGS_KEY = 'kestrel:settings';

// stored: the JSON kept from an earlier visit (or null); preferred: navigator.languages.
export const readSettings = (stored, preferred) => commonSettings(readObject(stored), preferred, { autoFire: false });
