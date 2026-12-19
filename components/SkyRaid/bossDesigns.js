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
// Its mounts are the parts fitted to its hull, from its middle (x across, y up the field): each
// is drawn from the kit (models/kit.js), and each gun fires from the mounts of the part it names
// (`from`), so a shot always comes out of something that can be seen. A fortress's turrets are
// mounts too, with a size (r) and their own life.
// `first` staggers the guns so they don't all fire the moment it stops. Life counts shots, and the
// plane fires two at a time (engine.js): 48 is 24 volleys.

export const BOSS_ORDER = ['gunship', 'laser', 'carrier', 'fortress', 'behemoth'];

const life = (base, lap) => Math.round(base * (1 + 0.5 * lap)); // half as much again each lap
const sooner = (base, lap, floor) => Math.max(floor, Math.round(base * 0.85 ** lap * 100) / 100); // s
const more = (base, lap, step, cap) => Math.min(cap, base + step * lap);

const pair = (part, x, y, more) => [-1, 1].map((side) => ({ part, x: side * x, y, ...more }));

// rules(lap) → { hp (its core's, for the fortress), turretHp?, sweep (rad/s of its side-to-side
// swing), guns (specs, see makeGun) }.
export const BOSS_DESIGNS = {
  gunship: {
    rx: 1.45,
    ry: 0.85,
    mounts: [
      { part: 'cannon', x: 0, y: -0.7 },
      ...pair('launcher', 0.9, -0.55),
      ...pair('engine', 1.05, 0.62),
    ],
    rules: (lap) => ({
      hp: life(48, lap), // about 7 s of steady fire from both guns on the first lap
      sweep: more(0.45, lap, 0.1, 0.9),
      guns: [
        { type: 'fan', from: 'cannon', first: 1, every: sooner(3.2, lap, 1.8), shots: more(3, lap, 2, 9), spread: 1.1 },
        { type: 'missiles', from: 'launcher', first: 2, every: sooner(2.6, lap, 1.4) },
      ],
    }),
  },
  laser: {
    rx: 1.3,
    ry: 0.8,
    mounts: [
      { part: 'emitter', x: 0, y: -0.64 },
      ...pair('cannon', 1.22, -0.55),
      ...pair('engine', 0.14, 0.8, { size: 0.7 }),
    ],
    rules: (lap) => ({
      hp: life(36, lap),
      sweep: more(0.6, lap, 0.1, 1),
      guns: [
        // Its beam warns for over a second: time to get out of the way, even on later laps.
        { type: 'beam', from: 'emitter', first: 1.5, every: sooner(4.5, lap, 3.2), warn: 1.1, lasts: more(1.3, lap, 0.2, 1.9), width: more(0.55, lap, 0.1, 0.85) },
        { type: 'aimed', from: 'cannon', first: 0.8, every: sooner(1.6, lap, 1), burst: more(1, lap, 1, 3), gap: 0.15 },
      ],
    }),
  },
  carrier: {
    rx: 1.7,
    ry: 0.95,
    mounts: [
      { part: 'core', x: 0, y: 0, size: 0.7 },
      ...pair('bay', 1.1, -0.3),
      { part: 'engine', x: 0, y: 0.95 },
      ...pair('engine', 0.7, 0.95),
    ],
    rules: (lap) => ({
      hp: life(90, lap),
      sweep: more(0.3, lap, 0.05, 0.5),
      guns: [
        { type: 'spiral', from: 'core', first: 1.5, every: sooner(5, lap, 3.5), lasts: 1.6, rate: 0.15, turn: 0.35, arms: more(2, lap, 1, 4) },
        { type: 'launch', from: 'bay', first: 3.5, every: sooner(6, lap, 4), types: lap ? ['dart', 'diver'] : ['dart'] },
      ],
    }),
  },
  fortress: {
    rx: 1.9,
    ry: 0.9,
    // Its turrets: two on the wings, two by its nose. Inside its hitbox: a shot headed for one
    // flies over the hull to it (boss.js, shootBoss).
    mounts: [
      ...pair('turret', 1.4, 0.1, { r: 0.36 }),
      ...pair('turret', 0.7, -0.45, { r: 0.32 }),
      { part: 'cannon', x: 0, y: -0.75 },
      { part: 'core', x: 0, y: 0.15 },
      ...pair('engine', 0.45, 0.9),
    ],
    rules: (lap) => ({
      hp: life(40, lap),
      turretHp: life(16, lap),
      sweep: more(0.25, lap, 0.05, 0.45),
      guns: [
        { type: 'turrets', from: 'turret', first: 1, every: sooner(0.9, lap, 0.55) },
        { type: 'fan', from: 'cannon', first: 2.2, every: sooner(3.6, lap, 2.2), shots: more(3, lap, 2, 7), spread: 0.9 },
      ],
    }),
  },
  behemoth: {
    rx: 2.4,
    ry: 1.15,
    mounts: [
      ...pair('cannon', 0.6, -0.75),
      ...pair('launcher', 1.7, -0.35, { size: 1.4 }),
      { part: 'emitter', x: 0, y: -1.0, size: 1.3 },
      ...pair('engine', 1.4, 1.1),
      ...pair('engine', 0.5, 1.1),
    ],
    rules: (lap) => ({
      hp: life(140, lap),
      sweep: more(0.22, lap, 0.04, 0.4),
      guns: [
        { type: 'aimed', from: 'cannon', first: 1, every: sooner(1.8, lap, 1.1), burst: more(3, lap, 1, 5), gap: 0.15 },
        { type: 'missiles', from: 'launcher', first: 2, every: sooner(3.2, lap, 2) },
        { type: 'beam', from: 'emitter', first: 3.5, every: sooner(6.5, lap, 4.5), warn: 1.2, lasts: 1.5, width: 0.7 },
      ],
    }),
  },
};
