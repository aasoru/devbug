// Sky Raid's enemy types, without React or 3D: what each one is like (size, toughness, points,
// how it fires) and how it moves. The levels' waves bring them in (waves.js), at the top or along
// a curve from the side (paths.js); the engine resolves hits and the scene draws them.
// Each type plays differently on purpose, so a wave is something to read, not only to dodge:
//   dart   — fast and straight, rarely fires: the bread and butter
//   weaver — swings from side to side: hard to line up
//   diver  — chases the player from the moment it shows up, for a while: slower than the plane
//            and turning only so fast, so a sharp break shakes it off
//   heavy  — slow and tough, fires at the player: take it down before it fills the screen
// And, in the levels over land (terrain.js), what stands on the ground, passing by with it. The
// plane flies over these, so they can't be rammed; only shots hurt them, and only theirs hurt it:
//   turret — follows the plane and fires at it, until it has gone by
//   depot  — fuel tanks: harmless, there for the points

import { pathPoint } from './paths';
import { steer } from './steering';
import { GROUND_SPEED } from './terrain';

// A diver chases the player as soon as it shows up (at the top, or at the end of its path), at `speed` (well under the
// player's), turning at most `turn` rad/s toward it, for `chase` seconds; then it flies on straight
// and leaves (it doesn't circle the field for ever).
const DIVE = { speed: 6.5, turn: 1.8, chase: 3 };

const FIXED = [GROUND_SPEED, GROUND_SPEED];

// fireEvery: s between shots (null: never fires); fires: what (damage.js); aimed: at the plane, or
// straight down; ground: it stands on the ground.
export const ENEMY_TYPES = {
  dart: { radius: 0.45, hp: 3, points: 300, speed: [2.6, 3.8], fireEvery: [2.2, 3.6], fires: 'shot', aimed: false, ground: false },
  weaver: { radius: 0.5, hp: 4, points: 600, speed: [1.8, 2.4], fireEvery: [1.6, 2.6], fires: 'shot', aimed: false, ground: false },
  diver: { radius: 0.42, hp: 2, points: 400, speed: [DIVE.speed, DIVE.speed], fireEvery: null, fires: null, aimed: false, ground: false },
  heavy: { radius: 0.8, hp: 14, points: 700, speed: [0.9, 1.2], fireEvery: [1.5, 2.3], fires: 'missile', aimed: true, ground: false },
  turret: { radius: 0.5, hp: 5, points: 500, speed: FIXED, fireEvery: [2.4, 3.4], fires: 'shot', aimed: true, ground: true },
  depot: { radius: 0.55, hp: 6, points: 500, speed: FIXED, fireEvery: null, fires: null, aimed: false, ground: true },
};

const WEAVE = { amplitude: 1.6, frequency: 1.8 }; // world units, rad/s
const onPath = { x: 0, y: 0, dx: 0, dy: 0 }; // where a ship on a path is, worked out each step
export const ENEMY_SHOT_SPEED = 6;
const TURRET_AHEAD = 1.5; // a turret holds its fire once it's less than this above the plane: no shots in the back
export const HIT_FLASH = 0.12; // s a tough enemy shows it was hit without going down

export const onTheGround = (enemy) => ENEMY_TYPES[enemy.type].ground;

const between = (random, [min, max]) => min + random() * (max - min);

// The speed a wave flies a `type` at: the middle of its range, the same for every ship in it, so
// a formation keeps its shape on the way down.
export const cruise = (type) => (ENEMY_TYPES[type].speed[0] + ENEMY_TYPES[type].speed[1]) / 2;

// How far from the side of the field a `type`'s centre line must stay for all of it to fly on the
// field: its size, and a weaver's swing.
export const sideMargin = (type) => ENEMY_TYPES[type].radius + (type === 'weaver' ? WEAVE.amplitude : 0);

// A new enemy of `type` at x, y: where a wave brings it in, or out of a boss's bays. Flying down
// at `speed` if given (a wave's), else at any speed in its type's range; or, given a `path`
// (paths.js, x, y its start), along it at that speed, and only then its own way (a weaver swings
// all along).
export function enemyAt(type, random, x, y, speed = between(random, ENEMY_TYPES[type].speed), path = null) {
  const { hp, fireEvery } = ENEMY_TYPES[type];
  const heading = path ? pathPoint(path, 0, onPath) : { dx: 0, dy: -1 };
  return {
    type,
    x,
    y,
    vx: heading.dx * speed,
    vy: heading.dy * speed,
    speed, // along its path
    path, // while it's on one
    along: 0, // how far along it, in world units
    centre: x, // a weaver swings around it
    age: 0,
    hp,
    flash: 0,
    aim: -Math.PI / 2, // rad: where a turret points
    diving: false,
    chase: 0, // s a diving diver still chases the player
    fireIn: fireEvery ? between(random, fireEvery) : Infinity,
  };
}

// A weaver's swing at its age: how far to the side it is, and how fast it's moving that way.
const swing = ({ age }) => WEAVE.amplitude * Math.sin(age * WEAVE.frequency);
const swingSpeed = ({ age }) => WEAVE.amplitude * WEAVE.frequency * Math.cos(age * WEAVE.frequency);

// Moves one enemy by dt seconds; `player` is where the plane is now (a diver aims at it).
export function moveEnemy(enemy, player, dt) {
  enemy.age += dt;
  enemy.flash = Math.max(0, enemy.flash - dt);
  if (enemy.path) {
    followPath(enemy, dt);
    return;
  }
  if (enemy.type === 'weaver') {
    enemy.x = enemy.centre + swing(enemy);
    enemy.vx = swingSpeed(enemy); // so the scene can bank it into the swing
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
  } else if (enemy.type === 'turret') {
    enemy.aim = Math.atan2(player.y - enemy.y, player.x - enemy.x);
  }
  if (enemy.type !== 'weaver') enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
}

// Moves an enemy along its path at its speed, heading the way the path goes (the scene points it
// that way); a weaver swings to either side of it. At the end it leaves the path, flying on as the
// path last went: heading down, a weaver's swing is already side to side, so it goes on unbroken.
function followPath(enemy, dt) {
  const { speed, path } = enemy;
  enemy.along += speed * dt;
  const { x, y, dx, dy } = pathPoint(path, enemy.along, onPath);
  const weaves = enemy.type === 'weaver';
  const aside = weaves ? swing(enemy) : 0; // along (-dy, dx), square to the path
  const asideSpeed = weaves ? swingSpeed(enemy) : 0;
  enemy.x = x - dy * aside;
  enemy.y = y + dx * aside;
  enemy.vx = dx * speed - dy * asideSpeed;
  enemy.vy = dy * speed + dx * asideSpeed;
  if (enemy.along < path.length) return;
  enemy.path = null;
  enemy.centre = x;
}

// Counts down an enemy's fire timer by dt; when it runs out with the enemy over the field (`halfW`
// and `halfH` its half sizes: not still coming in, above it or to a side; nor a turret the plane
// has passed), returns the shot it fires (rare enough that a new object is fine), else null: a
// plain one straight down for most, or one at the player. Held back, it fires as soon as it can,
// once. Enemies that never fire keep fireIn at Infinity.
export function enemyFire(enemy, player, dt, random, halfW, halfH) {
  enemy.fireIn -= dt;
  if (enemy.fireIn > 0) return null;
  const { fireEvery, fires, aimed, ground, radius } = ENEMY_TYPES[enemy.type];
  if (enemy.y >= halfH || Math.abs(enemy.x) >= halfW || (ground && enemy.y < player.y + TURRET_AHEAD)) {
    enemy.fireIn = 0;
    return null;
  }
  enemy.fireIn += between(random, fireEvery);
  const shot = { x: enemy.x, y: enemy.y - radius, vx: 0, vy: -ENEMY_SHOT_SPEED, kind: fires };
  if (ground) { // out of its muzzle, wherever it points
    shot.x = enemy.x + Math.cos(enemy.aim) * radius;
    shot.y = enemy.y + Math.sin(enemy.aim) * radius;
  }
  if (aimed) {
    const dx = player.x - shot.x;
    const dy = player.y - shot.y;
    const length = Math.hypot(dx, dy) || 1;
    shot.vx = (dx / length) * ENEMY_SHOT_SPEED;
    shot.vy = (dy / length) * ENEMY_SHOT_SPEED;
  }
  return shot;
}
