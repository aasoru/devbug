'use client';

import { useState } from 'react';

import { loadStored, saveStored } from '../storage';

// Something kept in this browser across games and reloads, under `key`: [value, save]. Read once on
// mount, by read(stored text or null): the games only render in the browser (next/dynamic, ssr:
// false). Saved only by save(next), when it changes, never on its own, so a default can still
// change between visits.
export function useStored(key, read) {
  const [value, setValue] = useState(() => read(loadStored(key)));
  const save = (next) => {
    setValue(next);
    saveStored(key, next);
  };
  return [value, save];
}
