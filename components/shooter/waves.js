// A shooter's waves, without React or 3D: the formations a level's script is written in, and how a
// script becomes a timetable of single ships coming in, at the top or along a curve from the side
// (paths.js). The same every game, so a level can be learnt; each ship still moves and fires its
// own way.
//
// A wave in from the top: { at, formation, type, count, x?, gap?, dir?, spread?, escort? }
//   at        s after the level's lull when its first ship comes in
//   formation one of FORMATIONS
//   type      the ships' type (for an escort, the one it escorts)
//   x         where across the field it's centred (0 the middle), or where a diagonal starts
//   gap       world units between ships, side to side or one behind another (each has a default)
//   dir       a diagonal's way across: 1 to the right, -1 to the left
//   spread    a pincer's distance from the middle on each side
//   escort    the escorts' type
// A wave in from the side: { at, path, from, type, count, x?, y?, low?, gap? }
//   path      one of PATHS (paths.js): hook, sweep or loop
//   from      'left' or 'right'
//   x, y, low the path's: where it turns down, the height it comes in at, a sweep's lowest point
//   gap       world units between ships, one behind another along the path
// Every ship in a wave flies at its leader's cruising speed, so the formation keeps its shape:
// being further back is coming in later. Targets on the ground are written the same way, always in
// from the top: they come with the land, at its speed.

import { makePath } from './paths';

// The speed a wave flies a type at, from the type's { speed: [min, max] }: the middle of its range,
// the same for every ship in it, so a formation keeps its shape on the way down.
export const cruiseSpeed = ({ speed: [min, max] }) => (min + max) / 2;

const TRAIN_GAP = 1.2; // a side entry's default distance between ships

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
  escort: ({ count, gap = 1.3, escort }) => [
    { dx: 0, back: 0 },
    ...Array.from({ length: count }, (_, i) => {
      const k = Math.floor(i / 2) + 1;
      return { dx: (i % 2 ? 1 : -1) * k * gap, back: k * 0.9, type: escort };
    }),
  ],
};

// A side entry's ships: one behind another on the same path (one object, shared), starting where it does.
function train(wave, speed, pace, field) {
  const path = makePath(wave.path, wave, field);
  const [x, y] = path.points[0];
  const gap = wave.gap ?? TRAIN_GAP;
  return Array.from({ length: wave.count }, (_, i) => ({ at: wave.at + (i * gap) / (speed * pace), type: wave.type, x, y, speed, path }));
}

// types: the game's kinds of enemy, by name, each with at least its { speed, radius, ground }; field:
// the game's (field.js).
// Returns schedule(script, pace): a level's script → every ship it sends, { at, type, x, y, speed,
// path }, in the order they come in: a wave from the top brings its ships in just above the field
// (path null). pace: how much faster than `speed` they'll be flown (the ground's targets never
// are): the waves come when the script says all the same, but the ships in one come closer
// together in time, so they keep their distances.
export const makeScheduler = (types, field) => (script, pace = 1) =>
  script
    .flatMap((wave) => {
      const speed = cruiseSpeed(types[wave.type]);
      const haste = types[wave.type].ground ? 1 : pace;
      if (wave.path) return train(wave, speed, pace, field);
      return FORMATIONS[wave.formation](wave).map(({ dx, back, type = wave.type }) => ({
        at: wave.at + back / (speed * haste),
        type,
        x: (wave.x ?? 0) + dx,
        y: field.halfH + types[type].radius,
        speed,
        path: null,
      }));
    })
    .sort((a, b) => a.at - b.at);
