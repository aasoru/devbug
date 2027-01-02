// Kestrel's sound effects, as recipes (shooter/sounds.js says how one is written), without the browser.

import { COMMON_SOUNDS } from '@/components/shooter/sounds';

export const SOUNDS = {
  ...COMMON_SOUNDS,
  quiet: [], // what fires along with something louder, many times a second
  guns: [{ wave: 'square', from: 900, to: 300, duration: 0.045, volume: 0.022 }],
  heavyLaunch: [
    { wave: 'noise', from: 500, to: 1900, duration: 0.32, volume: 0.09 },
    { wave: 'sine', from: 190, to: 80, duration: 0.24, volume: 0.09 },
  ],
  beam: [
    { wave: 'sawtooth', from: 180, to: 140, duration: 0.2, volume: 0.05 },
    { wave: 'noise', from: 5000, to: 2500, duration: 0.16, volume: 0.04 },
  ],
  select: [{ wave: 'triangle', from: 660, to: 880, duration: 0.07, volume: 0.07 }],
  weaponLost: [ // a falling wail: something's gone for good
    { wave: 'square', from: 700, to: 160, duration: 0.5, volume: 0.06 },
    { wave: 'noise', from: 4000, to: 500, duration: 0.4, volume: 0.1 },
  ],
  bomb: [
    { wave: 'noise', from: 1400, to: 45, duration: 1.3, volume: 0.34 },
    { wave: 'sine', from: 100, to: 28, duration: 1.2, volume: 0.42 },
  ],
};

const FIRE = { guns: 'guns', interceptor: 'launch', striker: 'heavyLaunch', beam: 'beam' };
const BLASTS = { player: 'crash', boss: 'bossBlast', bomb: 'bomb', bomber: 'bigBlast', boat: 'bigBlast', silo: 'bigBlast', hangar: 'bigBlast' };

// The sound for one of the engine's events (game.events).
export function soundFor({ type, kind }) {
  if (type === 'fire') return FIRE[kind] ?? 'quiet';
  if (type === 'blast') return BLASTS[kind] ?? 'blast';
  return type === 'pickup' ? 'power' : type;
}
