'use client';

import { useState } from 'react';

import { loadStored, saveStored } from '@/components/shooter/storage';
import { readSettings, STORAGE_KEY } from '../settings';

// The game's settings ({ language, autoFire, sound, startLevel }), remembered in this browser.
// Read once on mount: the game only ever renders in the browser (next/dynamic, ssr: false). Saved
// only when the player changes something, so a browser language picked as the default can still
// follow the browser later.
export function useSettings() {
  const [settings, setSettings] = useState(() => readSettings(loadStored(STORAGE_KEY), navigator.languages ?? [navigator.language]));
  const update = (change) => {
    const next = { ...settings, ...change };
    setSettings(next);
    saveStored(STORAGE_KEY, next);
  };
  return [settings, update];
}
