// Sky Raid's enemy types, without React or 3D: what each one is like (size, toughness, points,
// how it fires) and how it moves. The engine spawns them and resolves hits; the scene draws them.
// Each type plays differently on purpose, so a wave is something to read, not only to dodge:
//   dart   — fast and straight, rarely fires: the bread and butter
//   weaver — swings from side to side: hard to line up
//   diver  — comes in slowly, then dives at where the player was: move!
//   heavy  — slow and tough, fires at the player: take it down before it fills the screen

export const ENEMY_TYPES = {
  dart: { radius: 0.45, hp: 1, points: 100, speed: [2.6, 3.8], fireEvery: [2.2, 3.6], aimed: false, from: 0, weight: 5 },
  weaver: { radius: 0.5, hp: 1, points: 150, speed: [1.8, 2.4], fireEvery: [1.6, 2.6], aimed: false, from: 15, weight: 3 },
  diver: { radius: 0.42, hp: 1, points: 200, speed: [1.4, 1.8], fireEvery: null, aimed: false, from: 30, weight: 2 },
  heavy: { radius: 0.8, hp: 4, points: 400, speed: [0.9, 1.2], fireEvery: [1.5, 2.3], aimed: true, from: 45, weight: 1 },
};

const WEAVE = { amplitude: 1.6, frequency: 1.8 }; // world units, rad/s
const DIVE = { at: 2.5, speed: 7.5 }; // starts its dive below this y; then flies straight at this speed
export const ENEMY_SHOT_SPEED = 6;
export const HIT_FLASH = 0.12; // s a tough enemy shows it was hit without going down

const between = (random, [min, max]) => min + random() * (max - min);

// The types a game `time` seconds in can send, each as often as its weight.
export function pickType(time, random) {
  let total = 0;
  for (const type of Object.values(ENEMY_TYPES)) if (type.from <= time) total += type.weight;
  let roll = random() * total;
  for (const [name, type] of Object.entries(ENEMY_TYPES)) {
    if (type.from > time) continue;
    roll -= type.weight;
    if (roll < 0) return name;
  }
  return 'dart'; // only reached if random() returned exactly 1
}

// A new enemy of `type` just above the top of a field `halfW` × `halfH`, somewhere across it.
// A weaver's centre line keeps its whole swing on the field.
export function makeEnemy(type, random, halfW, halfH) {
  const { radius, hp, speed, fireEvery } = ENEMY_TYPES[type];
  const margin = radius + (type === 'weaver' ? WEAVE.amplitude : 0);
  const x = -halfW + margin + random() * 2 * (halfW - margin);
  return {
    type,
    x,
    y: halfH + radius,
    vx: 0,
    vy: -between(random, speed),
    centre: x, // a weaver swings around it
    age: 0,
    hp,
    flash: 0,
    diving: false,
    fireIn: fireEvery ? between(random, fireEvery) : Infinity,
  };
}

// Moves one enemy by dt seconds; `player` is where the plane is now (a diver aims at it).
export function moveEnemy(enemy, player, dt) {
  enemy.age += dt;
  enemy.flash = Math.max(0, enemy.flash - dt);
  if (enemy.type === 'weaver') {
    const phase = enemy.age * WEAVE.frequency;
    enemy.x = enemy.centre + WEAVE.amplitude * Math.sin(phase);
    enemy.vx = WEAVE.amplitude * WEAVE.frequency * Math.cos(phase); // so the scene can bank it into the swing
  } else if (enemy.type === 'diver' && !enemy.diving && enemy.y < DIVE.at) {
    // Locks onto where the player is at this moment and commits: a dodge always works.
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const length = Math.hypot(dx, dy) || 1;
    enemy.vx = (dx / length) * DIVE.speed;
    enemy.vy = (dy / length) * DIVE.speed;
    enemy.diving = true;
  }
  if (enemy.type !== 'weaver') enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
}

// Counts down an enemy's fire timer by dt; when it runs out with the enemy on a field `halfH`
// high, returns the shot it fires (rare enough that a new object is fine), else null. Straight
// down for most; a heavy aims at the player. Enemies that never fire keep fireIn at Infinity.
export function enemyFire(enemy, player, dt, random, halfH) {
  enemy.fireIn -= dt;
  if (enemy.fireIn > 0 || enemy.y >= halfH) return null;
  const { fireEvery, aimed, radius } = ENEMY_TYPES[enemy.type];
  enemy.fireIn += between(random, fireEvery);
  const shot = { x: enemy.x, y: enemy.y - radius, vx: 0, vy: -ENEMY_SHOT_SPEED };
  if (aimed) {
    const dx = player.x - shot.x;
    const dy = player.y - shot.y;
    const length = Math.hypot(dx, dy) || 1;
    shot.vx = (dx / length) * ENEMY_SHOT_SPEED;
    shot.vy = (dy / length) * ENEMY_SHOT_SPEED;
  }
  return shot;
}
