'use client';

import { useEffect, useState } from 'react';

import { loadStored, saveStored } from '@/components/shooter/storage';
import { DEBUG_KEY, readCheats } from './cheats';

// The debug settings, remembered in this browser between sessions (so a hitbox view or a fixed
// seed survives a reload). Each change is a new object, handed to the game on screen and kept in
// `cheatsRef` for the games still to come (Game.js passes it to every new one).
export function useCheats(gameRef, cheatsRef) {
  const [cheats, setCheats] = useState(() => readCheats(loadStored(DEBUG_KEY)));
  useEffect(() => {
    cheatsRef.current = cheats;
    gameRef.current.cheats = cheats;
    saveStored(DEBUG_KEY, cheats);
  }, [cheats, cheatsRef, gameRef]);
  const change = (patch) => setCheats((current) => ({ ...current, ...patch }));
  return [cheats, change];
}
