// Kestrel's enemies, without React or 3D: what each is like, how it moves and how it fires. They
// follow set routes, the same every time, so a mission can be learnt; what's on the ground passes
// by with it. They're worth credits: the tougher, the more. A good
// first flight pays for one or two of the cheaper weapons (weapons.js), and the best takes several.
//   surface — what it is to a weapon (weapons.js): in the air, on the ground, or a building
//   radius, hp, speed ([min, max] units/s), pay (credits), ram (what flying into it costs: only
//   planes can be rammed)
//   guns    — each { every: [min, max] s, kind (a shot's), aimed (at the plane, or straight down),
//             count and fan (that many shots, over so many rad), x (across it) }
//   chases  — heads for the plane, turning so fast (rad/s)
//   hovers  — comes down to this height and stays, sliding from side to side: the boss

import { pathPoint } from '@/components/shooter/paths';
import { steer } from '@/components/shooter/steering';
import { GROUND_SPEED } from '@/components/shooter/terrain';

const FIXED = [GROUND_SPEED, GROUND_SPEED];
const BOSS_FAN = 1.1; // rad: how wide the boss's fan opens

export const ENEMIES = {
  scout: { surface: 'air', radius: 0.42, hp: 5, speed: [4, 4], pay: 450, ram: 6, guns: [] },
  fighter: { surface: 'air', radius: 0.48, hp: 10, speed: [3, 3], pay: 850, ram: 10, guns: [{ every: [1.3, 2.1], kind: 'shot' }] },
  hunter: { surface: 'air', radius: 0.42, hp: 7, speed: [5.2, 5.2], pay: 800, ram: 12, guns: [], chases: 1.6 },
  bomber: {
    surface: 'air', radius: 0.9, hp: 55, speed: [1.2, 1.2], pay: 4_000, ram: 20,
    guns: [{ every: [1.5, 2], kind: 'shot', aimed: true, count: 3, fan: 0.5 }],
  },
  boat: { surface: 'ground', radius: 0.6, hp: 24, speed: FIXED, pay: 1_800, guns: [{ every: [1.5, 2.3], kind: 'shot', aimed: true }] },
  tank: { surface: 'ground', radius: 0.42, hp: 16, speed: FIXED, pay: 1_200, guns: [{ every: [1.8, 2.8], kind: 'shot', aimed: true }] },
  flak: { surface: 'ground', radius: 0.52, hp: 22, speed: FIXED, pay: 1_700, guns: [{ every: [1.6, 2.4], kind: 'shot', aimed: true, count: 2, fan: 0.22 }] },
  silo: { surface: 'structure', radius: 0.6, hp: 28, speed: FIXED, pay: 2_400, guns: [] },
  hangar: { surface: 'structure', radius: 0.72, hp: 40, speed: FIXED, pay: 3_200, guns: [] },
  boss: {
    surface: 'air', radius: 1.35, hp: 600, speed: [1.8, 1.8], pay: 30_000, ram: 28, hovers: 4.1,
    guns: [
      { every: [0.9, 1.1], kind: 'shot', aimed: true, x: -1.1 },
      { every: [0.9, 1.1], kind: 'shot', aimed: true, x: 1.1 },
      { every: [2.6, 3], kind: 'shot', count: 7, fan: BOSS_FAN },
      { every: [3.6, 4.4], kind: 'missile', count: 2, fan: 0.5 },
    ],
  },
};

// For the timetables (shooter/waves.js), which ask each type whether it stands on the ground.
export const WAVE_TYPES = Object.fromEntries(Object.entries(ENEMIES).map(([name, enemy]) => [name, { ...enemy, ground: enemy.surface !== 'air' }]));
export const inTheAir = (enemy) => ENEMIES[enemy.type].surface === 'air';

export const SHOT_SPEED = { shot: 5.5, missile: 4.2 };
const HOLD = 1.5; // it doesn't fire once it's less than this above the plane: nothing comes from behind
const HOVER = { reach: 2.6, sweep: 0.55 }; // units to each side, rad/s
export const FLASH = 0.09; // s it shows it was hit

const between = (random, [min, max]) => min + random() * (max - min);
const place = { x: 0, y: 0, dx: 0, dy: 0 }; // where one on a path is, worked out each step

// A new enemy where its wave brings it in; along `path` (shooter/paths.js) first, if it has one.
export function enemyAt(type, random, x, y, speed = between(random, ENEMIES[type].speed), path = null) {
  const { hp, guns } = ENEMIES[type];
  return {
    type, x, y, vx: 0, vy: -speed, speed, path, along: 0, age: 0, hp, flash: 0,
    aim: -Math.PI / 2, // rad: where its guns point
    fireIn: guns.map(({ every }) => between(random, every) * 0.7), // s to each gun's next shot; the first comes sooner
    rammed: false, // whether the plane has already flown into it
    settled: 0, // s it's been hovering
  };
}

export function moveEnemy(enemy, player, dt) {
  const { chases, hovers } = ENEMIES[enemy.type];
  enemy.age += dt;
  enemy.flash = Math.max(0, enemy.flash - dt);
  enemy.aim = Math.atan2(player.y - enemy.y, player.x - enemy.x);
  if (enemy.path) {
    enemy.along += enemy.speed * dt;
    const { x, y, dx, dy } = pathPoint(enemy.path, enemy.along, place);
    Object.assign(enemy, { x, y, vx: dx * enemy.speed, vy: dy * enemy.speed });
    if (enemy.along >= enemy.path.length) enemy.path = null;
    return;
  }
  if (hovers !== undefined && enemy.y <= hovers) {
    enemy.settled += dt;
    enemy.y = hovers;
    enemy.vy = 0;
    enemy.vx = HOVER.reach * HOVER.sweep * Math.cos(enemy.settled * HOVER.sweep);
    enemy.x += enemy.vx * dt;
    return;
  }
  if (chases && enemy.y > player.y) steer(enemy, player, chases * dt); // once it's past, it flies on
  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
}

// Counts an enemy's guns down by dt and adds what they fire to `shots`. Off the field (`onField`)
// or once the plane is level with it they wait, and don't save shots up.
export function fireGuns(enemy, player, dt, random, onField, shots) {
  const { guns, radius, hovers } = ENEMIES[enemy.type];
  const holds = !onField || enemy.y < player.y + HOLD || (hovers !== undefined && enemy.y > hovers);
  guns.forEach(({ every, kind, aimed = false, count = 1, fan = 0, x = 0 }, i) => {
    enemy.fireIn[i] = Math.max(0, enemy.fireIn[i] - dt);
    if (holds || enemy.fireIn[i] > 0) return;
    enemy.fireIn[i] = between(random, every);
    const from = { x: enemy.x + x, y: enemy.y };
    const heading = aimed ? Math.atan2(player.y - from.y, player.x - from.x) : -Math.PI / 2;
    from.x += Math.cos(heading) * radius * 0.8;
    from.y += Math.sin(heading) * radius * 0.8;
    for (let k = 0; k < count; k++) {
      const angle = heading + (count > 1 ? (k / (count - 1) - 0.5) * fan : 0);
      shots.push({ x: from.x, y: from.y, vx: Math.cos(angle) * SHOT_SPEED[kind], vy: Math.sin(angle) * SHOT_SPEED[kind], kind });
    }
  });
}
