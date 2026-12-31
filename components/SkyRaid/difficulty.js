// Sky Raid's difficulty, without React or 3D: how hard the enemies press, picked on the start
// screen. It never touches the plane, nor anyone's toughness (that makes fights longer, not
// harder to dodge), nor how many ships come (credits are the same currency in every mode).
//   speed — how much faster the enemies, the bosses and all their shots move
//   fire  — how much more often they fire; for a boss, how much shorter the rest between a gun's
//           attacks (bossWeapons.js): an attack itself, and a laser's warning, last the same
// The types, the bosses and the levels are written for BASE.
export const DIFFICULTIES = {
  easy: { speed: 1, fire: 1 },
  normal: { speed: 1.25, fire: 1.5 },
  hard: { speed: 1.5, fire: 2 },
};
export const BASE = 'easy';
export const DEFAULT_DIFFICULTY = 'normal'; // for a new player
