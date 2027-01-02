// Sky Raid's sound effects, as recipes (shooter/sounds.js says how one is written), without the browser.

import { COMMON_SOUNDS } from '@/components/shooter/sounds';

export const SOUNDS = {
  ...COMMON_SOUNDS,
  shot: [{ wave: 'square', from: 1400, to: 600, duration: 0.07, volume: 0.035 }],
  bolt: [ // the piercing weapon's: longer and lower, as it fires far less often
    { wave: 'sawtooth', from: 1100, to: 220, duration: 0.18, volume: 0.045 },
    { wave: 'sine', from: 2200, to: 500, duration: 0.14, volume: 0.03 },
  ],
  burst: [{ wave: 'noise', from: 1500, to: 120, duration: 0.3, volume: 0.11 }], // one goes off; a volley's two often do so at once, so each is quiet
  armor: [{ wave: 'square', from: 320, to: 200, duration: 0.06, volume: 0.07 }], // a tough enemy hit, still flying
  deflected: [{ wave: 'triangle', from: 2400, to: 1900, duration: 0.05, volume: 0.05 }], // off a shielded core: a ping, no harm done
  charge: [ // a boss's beam warming up: a rising whine, as long as the warning
    { wave: 'sine', from: 180, to: 900, duration: 1.1, volume: 0.06 },
    { wave: 'triangle', from: 360, to: 1800, duration: 1.1, volume: 0.025 },
  ],
  laser: [ // the beam fires: a low buzz with a hiss
    { wave: 'sawtooth', from: 110, to: 90, duration: 1.2, volume: 0.07 },
    { wave: 'noise', from: 5000, to: 1500, duration: 0.5, volume: 0.08 },
  ],
  shieldDown: [ // the shield takes a hit and breaks: glass shattering, then a falling tone, nothing like a hit
    { wave: 'noise', from: 9000, to: 2500, duration: 0.25, volume: 0.14 },
    { wave: 'sine', from: 900, to: 180, duration: 0.35, volume: 0.12, at: 0.04 },
  ],
  level: [ // a new level: three rising notes
    { wave: 'triangle', from: 523, to: 523, duration: 0.16, volume: 0.1 },
    { wave: 'triangle', from: 659, to: 659, duration: 0.16, volume: 0.1, at: 0.12 },
    { wave: 'triangle', from: 784, to: 784, duration: 0.3, volume: 0.1, at: 0.24 },
  ],
};

const SHOT_SOUNDS = { piercing: 'bolt', missiles: 'launch' }; // the weapons that don't sound like a plain shot

// The sound for one of the engine's events (game.events).
export function soundFor(event) {
  if (event.type === 'shot') return SHOT_SOUNDS[event.kind] ?? 'shot';
  if (event.type !== 'blast') return event.type;
  if (event.kind === 'player') return 'crash';
  if (event.kind === 'boss') return 'bossBlast';
  if (event.kind === 'burst') return 'burst';
  return event.kind === 'heavy' || event.kind === 'depot' ? 'bigBlast' : 'blast';
}
