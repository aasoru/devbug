'use client';

import { useState } from 'react';

import { readSettings, STORAGE_KEY } from '../settings';

// Storage can be off or full (private modes, blocked cookies): the game then still plays, it just
// doesn't remember.
function load() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}
function save(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // not remembered this time
  }
}

// The game's settings ({ language, autoFire, sound, startLevel }), remembered in this browser.
// Read once on mount: the game only ever renders in the browser (next/dynamic, ssr: false). Saved
// only when the player changes something, so a browser language picked as the default can still
// follow the browser later.
export function useSettings() {
  const [settings, setSettings] = useState(() => readSettings(load(), navigator.languages ?? [navigator.language]));
  const update = (change) => {
    const next = { ...settings, ...change };
    setSettings(next);
    save(next);
  };
  return [settings, update];
}
