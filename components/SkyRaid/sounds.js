// Sky Raid's sound effects as recipes, without the browser: each is one or more layers the Web
// Audio API plays at once (hooks/useSoundEffects). No audio files: like the models, made in code.
// A layer is a tone (wave) gliding from one pitch to another, or noise through a low-pass filter
// whose cutoff glides (explosions), fading out over `duration` seconds, `at` seconds in (0 if
// not given). Volumes are kept low: a shot plays several times a second.

export const SOUNDS = {
  shot: [{ wave: 'square', from: 1400, to: 600, duration: 0.07, volume: 0.035 }],
  bolt: [ // the piercing weapon's: longer and lower, as it fires far less often
    { wave: 'sawtooth', from: 1100, to: 220, duration: 0.18, volume: 0.045 },
    { wave: 'sine', from: 2200, to: 500, duration: 0.14, volume: 0.03 },
  ],
  launch: [ // the plane's missiles leave: a soft whoosh
    { wave: 'noise', from: 700, to: 2600, duration: 0.22, volume: 0.07 },
    { wave: 'sine', from: 260, to: 120, duration: 0.16, volume: 0.06 },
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
  hit: [ // damage gets through to health: harsh and low
    { wave: 'sawtooth', from: 520, to: 80, duration: 0.4, volume: 0.1 },
    { wave: 'noise', from: 3000, to: 300, duration: 0.25, volume: 0.15 },
  ],
  power: [ // a power-up picked up: a bright rising pair
    { wave: 'triangle', from: 520, to: 1040, duration: 0.14, volume: 0.1 },
    { wave: 'triangle', from: 780, to: 1560, duration: 0.2, volume: 0.07 },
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
  boss: [ // the boss comes in: a two-tone alarm
    { wave: 'sawtooth', from: 440, to: 440, duration: 0.22, volume: 0.06 },
    { wave: 'sawtooth', from: 330, to: 330, duration: 0.22, volume: 0.06, at: 0.25 },
    { wave: 'sawtooth', from: 440, to: 440, duration: 0.22, volume: 0.06, at: 0.5 },
    { wave: 'sawtooth', from: 330, to: 330, duration: 0.3, volume: 0.06, at: 0.75 },
  ],
  blast: [{ wave: 'noise', from: 2400, to: 160, duration: 0.35, volume: 0.22 }],
  bigBlast: [ // a heavy goes down, or a depot's fuel up
    { wave: 'noise', from: 1800, to: 90, duration: 0.7, volume: 0.3 },
    { wave: 'sine', from: 110, to: 35, duration: 0.6, volume: 0.35 },
  ],
  bossBlast: [ // the boss goes down: a long rumble, and a second blow
    { wave: 'noise', from: 1600, to: 50, duration: 1.5, volume: 0.32 },
    { wave: 'sine', from: 90, to: 25, duration: 1.4, volume: 0.4 },
    { wave: 'noise', from: 2400, to: 120, duration: 0.6, volume: 0.22, at: 0.35 },
  ],
  won: [ // the last boss is down and the game is won: a fanfare, once its blast has rung out a little
    { wave: 'triangle', from: 523, to: 523, duration: 0.14, volume: 0.1, at: 0.6 },
    { wave: 'triangle', from: 659, to: 659, duration: 0.14, volume: 0.1, at: 0.74 },
    { wave: 'triangle', from: 784, to: 784, duration: 0.14, volume: 0.1, at: 0.88 },
    { wave: 'triangle', from: 1047, to: 1047, duration: 0.6, volume: 0.1, at: 1.02 },
    { wave: 'triangle', from: 784, to: 784, duration: 0.6, volume: 0.06, at: 1.02 },
  ],
  crash: [ // the player's plane goes down
    { wave: 'noise', from: 2000, to: 60, duration: 1.2, volume: 0.32 },
    { wave: 'sine', from: 140, to: 30, duration: 1.1, volume: 0.4 },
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
