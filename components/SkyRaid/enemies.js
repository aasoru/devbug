// Sky Raid's enemy types, without React or 3D: what each one is like (size, toughness, points,
// how it fires) and how it moves. The engine spawns them and resolves hits; the scene draws them.
// Each type plays differently on purpose, so a wave is something to read, not only to dodge:
//   dart   — fast and straight, rarely fires: the bread and butter
//   weaver — swings from side to side: hard to line up
//   diver  — chases the player from the moment it shows up, for a while: slower than the plane
//            and turning only so fast, so a sharp break shakes it off
//   heavy  — slow and tough, fires at the player: take it down before it fills the screen

// A diver chases the player as soon as it shows up at the top, at `speed` (well under the
// player's), turning at most `turn` rad/s toward it, for `chase` seconds; then it flies on straight
// and leaves (it doesn't circle the field for ever).
const DIVE = { speed: 6.5, turn: 1.8, chase: 3 };

export const ENEMY_TYPES = {
  dart: { radius: 0.45, hp: 1, points: 100, speed: [2.6, 3.8], fireEvery: [2.2, 3.6], aimed: false, weight: 5 },
  weaver: { radius: 0.5, hp: 1, points: 150, speed: [1.8, 2.4], fireEvery: [1.6, 2.6], aimed: false, weight: 3 },
  diver: { radius: 0.42, hp: 1, points: 200, speed: [DIVE.speed, DIVE.speed], fireEvery: null, aimed: false, weight: 2 },
  heavy: { radius: 0.8, hp: 4, points: 400, speed: [0.9, 1.2], fireEvery: [1.5, 2.3], aimed: true, weight: 1 },
};

const WEAVE = { amplitude: 1.6, frequency: 1.8 }; // world units, rad/s
export const ENEMY_SHOT_SPEED = 6;
export const HIT_FLASH = 0.12; // s a tough enemy shows it was hit without going down

const between = (random, [min, max]) => min + random() * (max - min);

// One of `types` (the ones the level sends, levels.js), each as often as its weight.
export function pickType(types, random) {
  let total = 0;
  for (const type of types) total += ENEMY_TYPES[type].weight;
  let roll = random() * total;
  for (const type of types) {
    roll -= ENEMY_TYPES[type].weight;
    if (roll < 0) return type;
  }
  return types[0]; // only reached if random() returned exactly 1
}

// A new enemy of `type` just above the top of a field `halfW` × `halfH`, somewhere across it.
// A weaver's centre line keeps its whole swing on the field.
export function makeEnemy(type, random, halfW, halfH) {
  const { radius } = ENEMY_TYPES[type];
  const margin = radius + (type === 'weaver' ? WEAVE.amplitude : 0);
  const x = -halfW + margin + random() * 2 * (halfW - margin);
  return enemyAt(type, random, x, halfH + radius);
}

// A new enemy of `type` at x, y: where the waves bring them in, or out of a boss's bays.
export function enemyAt(type, random, x, y) {
  const { hp, speed, fireEvery } = ENEMY_TYPES[type];
  return {
    type,
    x,
    y,
    vx: 0,
    vy: -between(random, speed),
    centre: x, // a weaver swings around it
    age: 0,
    hp,
    flash: 0,
    diving: false,
    chase: 0, // s a diving diver still chases the player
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
  } else if (enemy.type === 'diver') {
    if (!enemy.diving) { // its first move: it's just showing up
      enemy.diving = true;
      enemy.chase = DIVE.chase;
      const heading = Math.atan2(player.y - enemy.y, player.x - enemy.x); // starts at the player
      enemy.vx = Math.cos(heading) * DIVE.speed;
      enemy.vy = Math.sin(heading) * DIVE.speed;
    } else if (enemy.diving && enemy.chase > 0) {
      enemy.chase -= dt;
      steer(enemy, player, DIVE.turn * dt);
    }
  }
  if (enemy.type !== 'weaver') enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
}

// Turns an enemy's velocity toward `player` by at most `maxTurn` radians, keeping its speed.
function steer(enemy, player, maxTurn) {
  const heading = Math.atan2(enemy.vy, enemy.vx);
  const wanted = Math.atan2(player.y - enemy.y, player.x - enemy.x);
  // The difference wrapped to -π..π, so it turns the short way round.
  const difference = Math.atan2(Math.sin(wanted - heading), Math.cos(wanted - heading));
  const turned = heading + Math.max(-maxTurn, Math.min(maxTurn, difference));
  const speed = Math.hypot(enemy.vx, enemy.vy);
  enemy.vx = Math.cos(turned) * speed;
  enemy.vy = Math.sin(turned) * speed;
}

// Counts down an enemy's fire timer by dt; when it runs out with the enemy on a field `halfH`
// high, returns the shot it fires (rare enough that a new object is fine), else null. A plain
// shot straight down for most; a heavy fires a missile at the player (more damage, damage.js).
// Enemies that never fire keep fireIn at Infinity.
export function enemyFire(enemy, player, dt, random, halfH) {
  enemy.fireIn -= dt;
  if (enemy.fireIn > 0 || enemy.y >= halfH) return null;
  const { fireEvery, aimed, radius } = ENEMY_TYPES[enemy.type];
  enemy.fireIn += between(random, fireEvery);
  const shot = { x: enemy.x, y: enemy.y - radius, vx: 0, vy: -ENEMY_SHOT_SPEED, kind: aimed ? 'missile' : 'shot' };
  if (aimed) {
    const dx = player.x - shot.x;
    const dy = player.y - shot.y;
    const length = Math.hypot(dx, dy) || 1;
    shot.vx = (dx / length) * ENEMY_SHOT_SPEED;
    shot.vy = (dy / length) * ENEMY_SHOT_SPEED;
  }
  return shot;
}
