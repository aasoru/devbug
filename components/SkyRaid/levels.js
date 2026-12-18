// Sky Raid's levels, without React or 3D: a new one every minute, each a wave with more kinds of
// enemy and more of them. A level starts with a short lull (no new enemies), so the change is
// felt and there's a breath before the next wave. After the last one in the table, the waves keep
// coming faster, down to a floor.

export const LEVEL_LENGTH = 60; // s
export const LULL = 2.5; // s without new enemies when a level starts

const ALL = ['dart', 'weaver', 'diver', 'heavy'];
export const LEVELS = [
  { types: ['dart'], spawnEvery: 1.2 },
  { types: ['dart', 'weaver'], spawnEvery: 1.05 },
  { types: ['dart', 'weaver', 'diver'], spawnEvery: 0.95 },
  { types: ALL, spawnEvery: 0.85 },
  { types: ALL, spawnEvery: 0.72 },
  { types: ALL, spawnEvery: 0.62 },
];
const FASTER_EACH_LEVEL = 0.04; // s off the spawn interval per level beyond the table
export const FASTEST_SPAWN = 0.4;

export const LEVEL_COUNT = LEVELS.length; // the ones a game can start at

// The level a game started at `first` is at `time` seconds in.
export const levelAt = (time, first = 1) => first + Math.floor(time / LEVEL_LENGTH);

// What level `level` sends: { types, spawnEvery }.
export function levelRules(level) {
  const last = LEVELS.length;
  if (level <= last) return LEVELS[level - 1];
  const { types, spawnEvery } = LEVELS[last - 1];
  return { types, spawnEvery: Math.max(FASTEST_SPAWN, spawnEvery - (level - last) * FASTER_EACH_LEVEL) };
}
