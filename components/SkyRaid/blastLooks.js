// How each of Sky Raid's explosions looks (shooter/Explosions.js).

import { WEAPONS } from './weapons';

export const BLAST_LOOKS = {
  dart: { color: '#fb923c', size: 0.8, sparks: 8 },
  weaver: { color: '#34d399', size: 0.9, sparks: 8 },
  diver: { color: '#c084fc', size: 0.8, sparks: 8 },
  heavy: { color: '#fbbf24', size: 1.4, sparks: 14 },
  turret: { color: '#fb923c', size: 0.9, sparks: 8 },
  depot: { color: '#f97316', size: 1.5, sparks: 14 }, // fuel
  player: { color: '#7dd3fc', size: 1.8, sparks: 16 },
  boss: { color: '#f87171', size: 2.2, sparks: 16 }, // big, but one blast that fades: never a flash
  // The plane's missiles: as wide as the blast reaches, so it shows who's caught in it. Dimmer than
  // the rest, as it's the one that comes every volley.
  burst: { color: '#bef264', size: WEAPONS.missiles.blast.radius, sparks: 10, heat: 0.5 },
};
