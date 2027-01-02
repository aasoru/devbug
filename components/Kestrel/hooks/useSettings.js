'use client';

import { useStored } from '@/components/shooter/hooks/useStored';
import { readSettings, SETTINGS_KEY } from '../settings';

const read = (stored) => readSettings(stored, navigator.languages ?? [navigator.language]);

// The game's settings (settings.js), remembered in this browser: [settings, update(change)].
export function useSettings() {
  const [settings, save] = useStored(SETTINGS_KEY, read);
  return [settings, (change) => save({ ...settings, ...change })];
}
