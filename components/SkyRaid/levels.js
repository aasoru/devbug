// Sky Raid's levels, without React or 3D: the campaign, one script of waves per level (written in
// the formations of waves.js), each ending with its boss (boss.js). The boss comes once the
// script has sent everything and the field is clear; beating the last level's boss wins the game.
// A level starts with a short lull (no new enemies), so the change is felt and there's a breath
// before the first wave. Each level brings in a new kind of enemy up to the fourth, then mixes
// them harder; levels 6–10 are the second lap of the bosses (bossDesigns.js). From level 2 some
// waves come in from the sides along a curve (paths.js), as many ships as the waves they took the
// place of, so a level is no longer nor worth more for it. The even levels fly over land and have
// targets on it too: depots from level 2, turrets from level 4.

import { BASE, DIFFICULTIES } from './difficulty';
import { schedule } from './waves';

export const LULL = 2.5; // s without new enemies when a level starts

export const LEVELS = [
  // 1 — darts only: meet the formations.
  [
    { at: 0, formation: 'line', type: 'dart', count: 3 },
    { at: 4, formation: 'column', type: 'dart', count: 4, x: -2.5 },
    { at: 8, formation: 'column', type: 'dart', count: 4, x: 2.5 },
    { at: 13, formation: 'vee', type: 'dart', count: 5 },
    { at: 19, formation: 'diagonal', type: 'dart', count: 5, x: -3.5, dir: 1 },
    { at: 24, formation: 'diagonal', type: 'dart', count: 5, x: 3.5, dir: -1 },
    { at: 30, formation: 'line', type: 'dart', count: 5 },
    { at: 35, formation: 'pincer', type: 'dart', count: 6 },
    { at: 41, formation: 'vee', type: 'dart', count: 7 },
  ],
  // 2 — weavers come in, and the first targets on the ground.
  [
    { at: 0, formation: 'line', type: 'dart', count: 4 },
    { at: 4, formation: 'column', type: 'weaver', count: 3 },
    { at: 6, formation: 'column', type: 'depot', count: 2, x: 3.5 },
    { at: 9, path: 'hook', from: 'left', type: 'dart', count: 3, x: -1.5 },
    { at: 10.5, path: 'hook', from: 'right', type: 'dart', count: 3, x: 1.5 },
    { at: 14, formation: 'line', type: 'weaver', count: 3, gap: 1.4 },
    { at: 17, formation: 'column', type: 'depot', count: 2, x: -3.5 },
    { at: 20, formation: 'vee', type: 'dart', count: 7 },
    { at: 25, formation: 'column', type: 'weaver', count: 4, x: -1.5 },
    { at: 27, formation: 'column', type: 'weaver', count: 4, x: 1.5 },
    { at: 31, formation: 'line', type: 'depot', count: 3 },
    { at: 34, path: 'sweep', from: 'left', type: 'dart', count: 6 },
    { at: 38, formation: 'diagonal', type: 'dart', count: 6, x: 4, dir: -1 },
    { at: 44, formation: 'line', type: 'weaver', count: 3, gap: 1.4 },
    { at: 45, formation: 'line', type: 'dart', count: 5 },
  ],
  // 3 — divers come in: they chase, so break away sharply.
  [
    { at: 0, formation: 'vee', type: 'dart', count: 5 },
    { at: 5, formation: 'pincer', type: 'diver', count: 2 },
    { at: 10, path: 'hook', from: 'right', type: 'weaver', count: 3, x: 2, gap: 1.4 },
    { at: 15, formation: 'column', type: 'diver', count: 3, gap: 4 },
    { at: 20, path: 'sweep', from: 'left', type: 'dart', count: 6, low: 1.5 },
    { at: 24, formation: 'pincer', type: 'diver', count: 4, gap: 4 },
    { at: 30, formation: 'column', type: 'weaver', count: 4, x: -2 },
    { at: 31, formation: 'column', type: 'weaver', count: 4, x: 2 },
    { at: 38, formation: 'line', type: 'dart', count: 5 },
    { at: 40, formation: 'column', type: 'diver', count: 3, gap: 4 },
    { at: 46, formation: 'vee', type: 'dart', count: 7 },
  ],
  // 4 — heavies come in, escorted, and turrets on the ground.
  [
    { at: 0, formation: 'line', type: 'dart', count: 5 },
    { at: 4, formation: 'escort', type: 'heavy', count: 2, escort: 'dart' },
    { at: 9, formation: 'escort', type: 'turret', count: 2, escort: 'depot', x: -3 },
    { at: 14, formation: 'pincer', type: 'diver', count: 2 },
    { at: 18, path: 'hook', from: 'left', type: 'weaver', count: 3, x: -1 },
    { at: 21, formation: 'column', type: 'turret', count: 1, x: 3.5 },
    { at: 24, formation: 'column', type: 'heavy', count: 2, x: -2.5, gap: 3 },
    { at: 26, formation: 'column', type: 'dart', count: 5, x: 2.5 },
    { at: 31, formation: 'pincer', type: 'turret', count: 2, spread: 3.8 },
    { at: 34, path: 'loop', from: 'right', type: 'dart', count: 6, x: 1 },
    { at: 38, formation: 'column', type: 'diver', count: 3, gap: 4 },
    { at: 40, formation: 'column', type: 'depot', count: 2, x: 3.5 },
    { at: 43, formation: 'escort', type: 'heavy', count: 4, escort: 'weaver' },
  ],
  // 5 — everything together.
  [
    { at: 0, formation: 'vee', type: 'dart', count: 7 },
    { at: 5, formation: 'line', type: 'weaver', count: 3, gap: 1.4 },
    { at: 9, formation: 'pincer', type: 'diver', count: 4, gap: 4 },
    { at: 14, formation: 'escort', type: 'heavy', count: 2, x: -2, escort: 'dart' },
    { at: 18, formation: 'escort', type: 'heavy', count: 2, x: 2, escort: 'dart' },
    { at: 26, path: 'loop', from: 'left', type: 'dart', count: 7, x: -1 },
    { at: 30, formation: 'column', type: 'diver', count: 3, gap: 4, x: -2 },
    { at: 32, formation: 'column', type: 'diver', count: 3, gap: 4, x: 2 },
    { at: 37, path: 'sweep', from: 'right', type: 'dart', count: 6 },
    { at: 41, formation: 'column', type: 'weaver', count: 5 },
    { at: 47, formation: 'escort', type: 'heavy', count: 4, escort: 'dart' },
  ],
  // 6 — second lap: waves overlap.
  [
    { at: 0, formation: 'line', type: 'dart', count: 6, gap: 1.5 },
    { at: 3, formation: 'pincer', type: 'diver', count: 2 },
    { at: 6, formation: 'vee', type: 'weaver', count: 3, gap: 1.2 },
    { at: 8, formation: 'pincer', type: 'turret', count: 2, spread: 4 },
    { at: 10, path: 'sweep', from: 'left', type: 'dart', count: 7, low: 1 },
    { at: 12, path: 'sweep', from: 'right', type: 'dart', count: 7, low: 3 },
    { at: 15, formation: 'column', type: 'depot', count: 3 },
    { at: 18, formation: 'escort', type: 'heavy', count: 4, escort: 'dart' },
    { at: 24, formation: 'column', type: 'diver', count: 4, gap: 4 },
    { at: 26, formation: 'escort', type: 'turret', count: 2, escort: 'depot', x: 3 },
    { at: 29, formation: 'line', type: 'weaver', count: 3, gap: 1.4 },
    { at: 30, formation: 'pincer', type: 'dart', count: 8, spread: 4 },
    { at: 37, formation: 'column', type: 'heavy', count: 2, gap: 3, x: -3 },
    { at: 37, formation: 'column', type: 'heavy', count: 2, gap: 3, x: 3 },
    { at: 38, formation: 'line', type: 'turret', count: 2, gap: 3 },
    { at: 44, formation: 'vee', type: 'dart', count: 9 },
  ],
  // 7
  [
    { at: 0, formation: 'vee', type: 'dart', count: 9 },
    { at: 5, formation: 'column', type: 'weaver', count: 4, x: -2 },
    { at: 5, formation: 'column', type: 'weaver', count: 4, x: 2 },
    { at: 11, formation: 'pincer', type: 'diver', count: 4, gap: 4, spread: 4 },
    { at: 16, formation: 'escort', type: 'heavy', count: 2, escort: 'weaver' },
    { at: 22, path: 'hook', from: 'left', type: 'dart', count: 6, x: -2 },
    { at: 25, path: 'hook', from: 'right', type: 'dart', count: 5, x: 2 },
    { at: 30, formation: 'column', type: 'diver', count: 4, gap: 4, x: -3 },
    { at: 33, formation: 'column', type: 'diver', count: 4, gap: 4, x: 3 },
    { at: 39, path: 'hook', from: 'left', type: 'weaver', count: 5, x: -1, gap: 1.4 },
    { at: 45, formation: 'escort', type: 'heavy', count: 4, escort: 'dart' },
  ],
  // 8
  [
    { at: 0, formation: 'pincer', type: 'dart', count: 8, spread: 4 },
    { at: 4, formation: 'line', type: 'weaver', count: 3, gap: 1.4 },
    { at: 6, formation: 'column', type: 'turret', count: 2, x: -3.5, gap: 2 },
    { at: 9, path: 'hook', from: 'left', type: 'heavy', count: 3, x: 0, gap: 2.5 },
    { at: 11, formation: 'pincer', type: 'diver', count: 4, gap: 4 },
    { at: 15, formation: 'escort', type: 'turret', count: 2, escort: 'depot', x: 3 },
    { at: 19, formation: 'vee', type: 'dart', count: 9 },
    { at: 23, path: 'loop', from: 'right', type: 'dart', count: 7, x: 1 },
    { at: 25, formation: 'pincer', type: 'turret', count: 4, spread: 3.8, gap: 2 },
    { at: 28, formation: 'escort', type: 'heavy', count: 4, escort: 'weaver' },
    { at: 35, formation: 'column', type: 'diver', count: 5, gap: 4 },
    { at: 37, formation: 'line', type: 'depot', count: 4 },
    { at: 40, path: 'sweep', from: 'left', type: 'dart', count: 6, low: 2 },
    { at: 42, formation: 'line', type: 'weaver', count: 3, gap: 1.4 },
    { at: 47, formation: 'pincer', type: 'heavy', count: 2, spread: 3 },
  ],
  // 9
  [
    { at: 0, formation: 'escort', type: 'heavy', count: 4, escort: 'dart' },
    { at: 6, formation: 'pincer', type: 'diver', count: 4, gap: 4, spread: 4 },
    { at: 11, formation: 'vee', type: 'weaver', count: 3, gap: 1.2 },
    { at: 13, path: 'sweep', from: 'left', type: 'dart', count: 7 },
    { at: 19, formation: 'column', type: 'heavy', count: 2, gap: 3, x: -3 },
    { at: 19, formation: 'column', type: 'heavy', count: 2, gap: 3, x: 3 },
    { at: 22, path: 'hook', from: 'right', type: 'diver', count: 4, x: 2, gap: 4 },
    { at: 30, path: 'hook', from: 'left', type: 'dart', count: 6, x: -2 },
    { at: 32, path: 'hook', from: 'right', type: 'dart', count: 6, x: 2 },
    { at: 37, formation: 'column', type: 'weaver', count: 5, x: -2 },
    { at: 38, formation: 'column', type: 'weaver', count: 5, x: 2 },
    { at: 45, formation: 'escort', type: 'heavy', count: 4, escort: 'weaver' },
  ],
  // 10 — the last: everything, and a lot of it.
  [
    { at: 0, formation: 'vee', type: 'dart', count: 9 },
    { at: 3, formation: 'pincer', type: 'diver', count: 4, gap: 4, spread: 4 },
    { at: 5, formation: 'pincer', type: 'turret', count: 2, spread: 4 },
    { at: 8, formation: 'escort', type: 'heavy', count: 4, x: -1.5, escort: 'dart' },
    { at: 12, formation: 'escort', type: 'turret', count: 4, escort: 'depot' },
    { at: 14, formation: 'line', type: 'weaver', count: 3, gap: 1.4 },
    { at: 16, path: 'loop', from: 'left', type: 'dart', count: 7, x: -1 },
    { at: 20, formation: 'column', type: 'turret', count: 3, x: 3.5, gap: 2.5 },
    { at: 22, formation: 'column', type: 'diver', count: 5, gap: 4, x: -3 },
    { at: 24, formation: 'column', type: 'diver', count: 5, gap: 4, x: 3 },
    { at: 30, formation: 'column', type: 'heavy', count: 3, gap: 3 },
    { at: 31, formation: 'pincer', type: 'dart', count: 8, spread: 4 },
    { at: 36, formation: 'pincer', type: 'turret', count: 4, spread: 4, gap: 2 },
    { at: 38, path: 'hook', from: 'left', type: 'weaver', count: 3, x: -1.5 },
    { at: 40, path: 'sweep', from: 'right', type: 'dart', count: 6 },
    { at: 43, formation: 'line', type: 'depot', count: 4 },
    { at: 46, formation: 'escort', type: 'heavy', count: 4, escort: 'weaver' },
    { at: 50, formation: 'pincer', type: 'diver', count: 6, gap: 4, spread: 4 },
  ],
];

export const LEVEL_COUNT = LEVELS.length;

// Every ship level `level` sends in a difficulty, in order (see schedule in waves.js), worked out once.
const TIMETABLES = Object.fromEntries(
  Object.entries(DIFFICULTIES).map(([name, { speed }]) => [name, LEVELS.map((script) => schedule(script, speed))]),
);
export const levelWaves = (level, difficulty = BASE) => TIMETABLES[difficulty][level - 1];
