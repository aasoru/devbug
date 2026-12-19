// Sky Raid's waves, without React or 3D: the formations a level's script is written in
// (levels.js), and how a script becomes a timetable of single ships coming in at the top. The
// same every game, so a level can be learnt; each ship still moves and fires its own way
// (enemies.js).
//
// A wave: { at, formation, type, count, x?, gap?, dir?, spread?, escort? }
//   at        s after the level's lull when its first ship comes in
//   formation one of FORMATIONS
//   type      the ships' type (for an escort, the one it escorts)
//   x         where across the field it's centred (0 the middle), or where a diagonal starts
//   gap       world units between ships, side to side or one behind another (each has a default)
//   dir       a diagonal's way across: 1 to the right, -1 to the left
//   spread    a pincer's distance from the middle on each side
//   escort    the escorts' type
// Every ship in a wave flies at its leader's cruising speed, so the formation keeps its shape:
// being further back is coming in later.

import { cruise } from './enemies';

// Each formation: wave → its ships, each { dx (across, from x), back (world units behind the
// leader), type? (if not the wave's) }.
export const FORMATIONS = {
  // Side by side, all at once.
  line: ({ count, gap = 1.6 }) =>
    Array.from({ length: count }, (_, i) => ({ dx: (i - (count - 1) / 2) * gap, back: 0 })),
  // One behind another, on one line.
  column: ({ count, gap = 1.4 }) => Array.from({ length: count }, (_, i) => ({ dx: 0, back: i * gap })),
  // A leader, then pairs further out and further back: an arrow pointing down the field.
  vee: ({ count, gap = 1 }) =>
    Array.from({ length: count }, (_, i) => {
      const k = Math.ceil(i / 2);
      return { dx: (i % 2 ? -1 : 1) * k * gap, back: k * gap * 0.8 };
    }),
  // A slant across the field, one after another.
  diagonal: ({ count, gap = 1, dir = 1 }) => Array.from({ length: count }, (_, i) => ({ dx: i * gap * dir, back: i * gap })),
  // Two columns, one on each side: a squeeze from both flanks.
  pincer: ({ count, gap = 1.4, spread = 3.5 }) =>
    Array.from({ length: count }, (_, i) => ({ dx: (i % 2 ? 1 : -1) * spread, back: Math.floor(i / 2) * gap })),
  // The wave's ship, with `count` escorts in a V behind it.
  escort: ({ count, gap = 1.3, escort = 'dart' }) => [
    { dx: 0, back: 0 },
    ...Array.from({ length: count }, (_, i) => {
      const k = Math.floor(i / 2) + 1;
      return { dx: (i % 2 ? 1 : -1) * k * gap, back: k * 0.9, type: escort };
    }),
  ],
};

// A level's script → every ship it sends, { at, type, x, speed }, in the order they come in.
export function schedule(script) {
  return script
    .flatMap((wave) => {
      const speed = cruise(wave.type);
      return FORMATIONS[wave.formation](wave).map(({ dx, back, type = wave.type }) => ({
        at: wave.at + back / speed,
        type,
        x: (wave.x ?? 0) + dx,
        speed,
      }));
    })
    .sort((a, b) => a.at - b.at);
}
