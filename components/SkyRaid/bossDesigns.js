// Sky Raid's bosses, without React or 3D: what each one is like. A level ends with one of them,
// in BOSS_ORDER, round and round (level 6 brings the first back), each lap tougher: more life,
// guns that fire sooner, within limits so later levels stay fair. Each plays its own way, from
// the guns in bossWeapons.js:
//   gunship  — fans of shots and pairs of missiles; gentle on the first lap: where players meet bosses
//   laser    — little life, but a beam that sweeps the field as it slides: watch the warning line
//   carrier  — slow, a lot of life; sprays a turning spiral of shots and launches small ships
//   fortress — its core is shielded until its four turrets are down, each one firing at the player
//   behemoth — huge, the most life: bursts of shots at the player, missiles and a beam, all at once
// Sizes are its hitbox, an ellipse rx × ry (the model is drawn about that size, models/bossModels.js).
// `first` staggers the guns so they don't all fire the moment it stops. Life counts shots, and the
// plane fires two at a time (engine.js): 48 is 24 volleys.

export const BOSS_ORDER = ['gunship', 'laser', 'carrier', 'fortress', 'behemoth'];

const life = (base, lap) => Math.round(base * (1 + 0.5 * lap)); // half as much again each lap
const sooner = (base, lap, floor) => Math.max(floor, Math.round(base * 0.85 ** lap * 100) / 100); // s
const more = (base, lap, step, cap) => Math.min(cap, base + step * lap);

// rules(lap) → { hp (its core's, for the fortress), turretHp?, sweep (rad/s of its side-to-side
// swing), guns (specs, see makeGun) }.
export const BOSS_DESIGNS = {
  gunship: {
    rx: 1.45,
    ry: 0.85,
    rules: (lap) => ({
      hp: life(48, lap), // about 7 s of steady fire from both guns on the first lap
      sweep: more(0.45, lap, 0.1, 0.9),
      guns: [
        { type: 'fan', first: 1, every: sooner(3.2, lap, 1.8), shots: more(3, lap, 2, 9), spread: 1.1 },
        { type: 'missiles', first: 2, every: sooner(2.6, lap, 1.4), gap: 0.9 },
      ],
    }),
  },
  laser: {
    rx: 1.3,
    ry: 0.8,
    rules: (lap) => ({
      hp: life(36, lap),
      sweep: more(0.6, lap, 0.1, 1),
      guns: [
        // Its beam warns for over a second: time to get out of the way, even on later laps.
        { type: 'beam', first: 1.5, every: sooner(4.5, lap, 3.2), warn: 1.1, lasts: more(1.3, lap, 0.2, 1.9), width: more(0.55, lap, 0.1, 0.85), offsets: [0] },
        { type: 'aimed', first: 0.8, every: sooner(1.6, lap, 1), burst: more(1, lap, 1, 3), gap: 0.15 },
      ],
    }),
  },
  carrier: {
    rx: 1.7,
    ry: 0.95,
    rules: (lap) => ({
      hp: life(90, lap),
      sweep: more(0.3, lap, 0.05, 0.5),
      guns: [
        { type: 'spiral', first: 1.5, every: sooner(5, lap, 3.5), lasts: 1.6, rate: 0.15, turn: 0.35, arms: more(2, lap, 1, 4) },
        { type: 'launch', first: 3.5, every: sooner(6, lap, 4), bays: [-1.1, 1.1], types: lap ? ['dart', 'diver'] : ['dart'] },
      ],
    }),
  },
  fortress: {
    rx: 1.9,
    ry: 0.9,
    // Its turrets, from its middle: two on the wings, two by its nose. Inside its hitbox: a shot
    // headed for one flies over the hull to it (boss.js, shootBoss).
    turrets: [
      { dx: -1.4, dy: 0.1, r: 0.36 },
      { dx: 1.4, dy: 0.1, r: 0.36 },
      { dx: -0.7, dy: -0.45, r: 0.32 },
      { dx: 0.7, dy: -0.45, r: 0.32 },
    ],
    rules: (lap) => ({
      hp: life(40, lap),
      turretHp: life(16, lap),
      sweep: more(0.25, lap, 0.05, 0.45),
      guns: [
        { type: 'turrets', first: 1, every: sooner(0.9, lap, 0.55) },
        { type: 'fan', first: 2.2, every: sooner(3.6, lap, 2.2), shots: more(3, lap, 2, 7), spread: 0.9 },
      ],
    }),
  },
  behemoth: {
    rx: 2.4,
    ry: 1.15,
    rules: (lap) => ({
      hp: life(140, lap),
      sweep: more(0.22, lap, 0.04, 0.4),
      guns: [
        { type: 'aimed', first: 1, every: sooner(1.8, lap, 1.1), burst: more(3, lap, 1, 5), gap: 0.15 },
        { type: 'missiles', first: 2, every: sooner(3.2, lap, 2), gap: 1.7 },
        { type: 'beam', first: 3.5, every: sooner(6.5, lap, 4.5), warn: 1.2, lasts: 1.5, width: 0.7, offsets: [0] },
      ],
    }),
  },
};
