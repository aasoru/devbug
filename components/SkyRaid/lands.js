// Which of Sky Raid's levels fly over land, and over which (shooter/terrain.js), without React or 3D.

import { TERRAINS } from '@/components/shooter/terrain';

// Whether `level` flies over land: every even one. The first (where everyone starts) stays in
// space, and as the bosses come round in fives, each is met once in space and once over land.
export const onGround = (level) => level % 2 === 0;

// The index of `level`'s land in TERRAINS (round again after the last), or null in space.
export const terrainFor = (level) => (onGround(level) ? (level / 2 - 1) % TERRAINS.length : null);
