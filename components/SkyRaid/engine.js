// Sky Raid's rules, without React or 3D: a playfield in world units, the player's plane, its
// shots, the enemies (their types live in enemies.js) and theirs, power-ups (powerUps.js) and the
// level, whose script sends the waves (levels.js, waves.js) and which ends with a boss (boss.js);
// beating the last level's boss wins the game. stepGame advances it by dt seconds; the scene only
// draws it.
// The game is mutated in place (it steps 60 times a second; new objects every frame would only
// feed the garbage collector), and randomness comes from a seeded generator, so a game can be
// replayed exactly in tests.
// Each step also lists what happened in it (game.events: shots, blasts, hits) for the sound.

import { bossFire, makeBoss, moveBoss, ramBoss, shootBoss, touchingBoss, turretsDown } from './boss';
import { beamOn } from './bossWeapons';
import { absorb, MAX_HEALTH, RAM_HITS, worst } from './damage';
import { BASE, DIFFICULTIES } from './difficulty';
import { enemyAt, enemyFire, ENEMY_TYPES, HIT_FLASH, moveEnemy, onTheGround } from './enemies';
import { HALF_H, HALF_W } from './field';
import { LEVEL_COUNT, levelWaves, LULL } from './levels';
import { collect, maybeDrop, noPowers, PICKUP, SHIELD_GRACE, shotInterval, volley, wearOff } from './powerUps';
import { FIRST_WEAPON, homeIn, WEAPONS } from './weapons';

export const RULES = {
  playerSpeed: 11,
  // A touch of inertia so the plane glides instead of jerking: it takes on a new velocity over
  // about this time (s). Short on purpose: a shoot 'em up needs precise dodging, not drift.
  playerResponse: 0.08,
  // Following a pointer, it slows down within this distance, so it settles on the point instead
  // of stopping dead or overshooting (with playerResponse, this makes the approach ~critically damped).
  playerArrive: 2.5,
  playerRadius: 0.45,
  playerY: -5.5,
  // s. Slow enough that each shot counts and rapid fire (twice the rate) is worth catching.
  shotEvery: 0.28,
  shotSpeed: 16,
  shotRadius: 0.12,
  // Its two guns, either side of its middle (the model draws them there): close enough that both
  // shots meet a small enemy or a turret flown straight at.
  gunX: 0.24,
  invulnerableFor: 2, // s after a hit
  blastFor: 0.6, // s an enemy's explosion lasts
  // s from the last hit to the end: the plane blows up and the game plays on for a moment, so the
  // end is seen, not cut short by the game over panel.
  wreckFor: 1.2,
  // s from beating the last boss to the end: its blast and the victory banner are seen first.
  victoryFor: 3,
  // s from beating any other boss to the end of its level: its blast is seen, its power-up can
  // still be caught, and then the game waits for the player (on to the next level, or the hangar).
  clearedFor: 3,
  maxStep: 1 / 30, // longer steps (a slow frame, a background tab) are cut, so nothing tunnels
};

// Small, fast, seeded PRNG (mulberry32): same seed, same game.
export function makeRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The plane before any upgrade (progress.js makes the upgraded one): its full health, how much
// faster than RULES.shotEvery it fires, whether every level starts with the shield up, and what
// its guns fire (weapons.js).
export const BASE_PLANE = { maxHealth: MAX_HEALTH, fireRate: 1, shieldEachLevel: false, weapon: FIRST_WEAPON };

// level: the level to start at (the start screen lets the player pick one). plane: what the
// hangar's upgrades make of it (BASE_PLANE without any). difficulty: one of DIFFICULTIES, for the
// whole game. cheats: debug settings, in development only (debug/cheats.js): whether the waves
// come, invulnerability, game speed. A real game has none.
export function createGame(seed = Date.now(), { level = 1, plane = BASE_PLANE, difficulty = BASE, cheats = null } = {}) {
  return {
    seed,
    cheats,
    plane,
    difficulty,
    random: makeRandom(seed),
    time: 0,
    startLevel: level,
    level,
    // 'wave' (enemies coming), then 'boss' (the level's boss is on), then 'cleared' (it's down);
    // 'won' after the last level's
    stage: 'wave',
    stageTime: 0, // s into the stage
    waves: levelWaves(level, difficulty), // every ship the level sends, in order: { at, type, x, y, speed, path }
    nextWave: 0, // the first of them still to come
    boss: null, // see makeBoss in boss.js
    over: false,
    cleared: false, // the level's boss is down and its moment over: waiting to go on
    won: false, // the last level's boss is down
    ending: 0, // s left before a won game ends
    score: 0,
    health: plane.maxHealth, // see damage.js
    invulnerable: 0,
    wreck: 0, // s left of the player's crash; above 0 the plane is down
    player: { x: 0, y: RULES.playerY, vx: 0, vy: 0 },
    // The player's: { x, y, vx, vy, kind (a weapon), struck (the enemies a piercing one has gone
    // through) }. All but the homing ones fly straight on.
    shots: [],
    enemyShots: [], // { x, y, vx, vy, kind: 'shot' | 'missile' } (see damage.js)
    enemies: [], // see enemyAt in enemies.js
    blasts: [], // explosions: { x, y, kind (an enemy type, 'boss', 'player' or 'burst', a missile's), age }
    pickups: [], // power-ups falling down the field: { x, y, kind, age }
    power: { ...noPowers(), shield: plane.shieldEachLevel }, // what the plane has now
    // What happened in the last step: { type: 'shot' | 'armor' | 'deflected' | 'hit' | 'shieldDown' | 'power' | 'blast' | 'level'
    //   | 'boss' | 'charge' | 'laser' | 'won', kind?, level? } (charge, laser: a boss's beam warning, then firing)
    events: [],
    nextShot: 0,
  };
}

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const touching = (a, ra, b, rb) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < (ra + rb) ** 2;

// The velocity the player asks for, written into `wanted` (reused: no object per frame).
// input: { x, y } axes in -1..1 (keyboard) and/or { target: { x, y } } (pointer, finger). Held
// keys win over a target: a mouse resting on the field must not lock the keyboard out.
const wanted = { x: 0, y: 0 };
function wantedVelocity(player, input) {
  const x = input.x ?? 0;
  const y = input.y ?? 0;
  if (x || y || !input.target) {
    const length = Math.max(1, Math.hypot(x, y)); // diagonals aren't faster
    wanted.x = (x / length) * RULES.playerSpeed;
    wanted.y = (y / length) * RULES.playerSpeed;
    return wanted;
  }
  // A target off the field (the mouse outside it) counts as the nearest point on its edge, so
  // the plane still slows down as it arrives there.
  const r = RULES.playerRadius;
  const dx = clamp(input.target.x, -HALF_W + r, HALF_W - r) - player.x;
  const dy = clamp(input.target.y, -HALF_H + r, HALF_H - r) - player.y;
  const distance = Math.hypot(dx, dy);
  // Full speed far away, slower as it arrives (proportional to the distance left).
  const speed = distance > 0 ? RULES.playerSpeed * Math.min(1, distance / RULES.playerArrive) / distance : 0;
  wanted.x = dx * speed;
  wanted.y = dy * speed;
  return wanted;
}

// Moves the player: its velocity eases toward the wanted one (frame-rate independent), then it
// moves and stays on the field. Against an edge, that velocity is dropped, so leaving it is
// immediate rather than having to cancel a push into the wall first.
function movePlayer(game, input, dt) {
  const { player } = game;
  const { x, y } = wantedVelocity(player, input);
  const ease = 1 - Math.exp(-dt / RULES.playerResponse);
  player.vx += (x - player.vx) * ease;
  player.vy += (y - player.vy) * ease;
  const r = RULES.playerRadius;
  const nx = clamp(player.x + player.vx * dt, -HALF_W + r, HALF_W - r);
  const ny = clamp(player.y + player.vy * dt, -HALF_H + r, HALF_H - r);
  if (nx !== player.x + player.vx * dt) player.vx = 0;
  if (ny !== player.y + player.vy * dt) player.vy = 0;
  player.x = nx;
  player.y = ny;
}

// Removes, in place, the items `keep` rejects (no new arrays every frame).
function prune(list, keep) {
  let n = 0;
  for (const item of list) if (keep(item)) list[n++] = item;
  list.length = n;
}

// How long an explosion of `kind` lasts: the player's, as long as its crash; the boss's too.
export const blastLife = (kind) => (kind === 'player' || kind === 'boss' ? RULES.wreckFor : RULES.blastFor);

function blowUp(game, { x, y }, kind) {
  game.blasts.push({ x, y, kind, age: 0 });
  game.events.push({ type: 'blast', kind });
}

// Firing, a volley (two shots side by side, four with spread) at the gun's pace. Not firing, the gun stays
// ready: pressing fire shoots at once.
function fire(game, input, dt) {
  const { player, power, plane } = game;
  const { rate, speed } = WEAPONS[plane.weapon];
  game.nextShot -= dt;
  if (input.fire && game.nextShot <= 0) {
    for (const { side, vx } of volley(power)) {
      game.shots.push({ x: player.x + side * RULES.gunX, y: player.y + RULES.playerRadius, vx: vx * speed, vy: RULES.shotSpeed * speed, kind: plane.weapon, struck: [] });
    }
    game.events.push({ type: 'shot', kind: plane.weapon });
    game.nextShot += shotInterval(power, RULES.shotEvery / (plane.fireRate * rate));
  } else if (game.nextShot < 0) {
    game.nextShot = 0;
  }
}

// The level's boss comes in (or `kind` of boss, for debug): no more waves until it goes down.
export function bossArrives(game, kind) {
  game.stage = 'boss';
  game.stageTime = 0;
  game.boss = makeBoss(game.level, HALF_H, kind);
  game.events.push({ type: 'boss' });
}

// The boss goes down: its points, a big explosion (and two on its wings), a power-up for sure,
// and the level is cleared (or, after the last one, the game is won).
function bossDown(game) {
  const { boss } = game;
  game.score += boss.points;
  blowUp(game, boss, 'boss');
  for (const side of [-1, 1]) game.blasts.push({ x: boss.x + side * boss.rx * 0.75, y: boss.y + 0.2, kind: 'heavy', age: 0 });
  game.pickups.push(maybeDrop('boss', boss.x, boss.y, game.random));
  if (game.level < LEVEL_COUNT) clearLevel(game);
  else win(game);
}

// The level's boss is down: a moment to see it blow up, then the game waits for the player
// (game.cleared) to go on to the next level.
function clearLevel(game) {
  game.boss = null;
  game.stage = 'cleared';
  game.stageTime = 0;
}

// On to the next level, or, after the last one, the game is won.
export function nextLevel(game) {
  if (game.level < LEVEL_COUNT) startLevel(game, game.level + 1);
  else win(game);
}

// Level `level` starts: its waves, after a lull (and no boss, whatever was on, nor anything on the
// ground: the land goes, when debug skips a level halfway).
export function startLevel(game, level) {
  game.boss = null;
  prune(game.enemies, (enemy) => !onTheGround(enemy));
  game.level = level;
  game.stage = 'wave';
  game.stageTime = 0;
  game.waves = levelWaves(level, game.difficulty);
  game.nextWave = 0;
  game.cleared = false;
  if (game.plane.shieldEachLevel) game.power.shield = true;
  game.events.push({ type: 'level', level });
}

// The campaign is over and won: whatever is left on the field blows up and its shots go, nothing
// more comes or can hurt the plane, and the game ends a moment later.
function win(game) {
  for (const enemy of game.enemies) {
    if (enemy.down) continue;
    enemy.down = true;
    blowUp(game, enemy, enemy.type);
  }
  game.enemyShots.length = 0;
  game.boss = null;
  game.stage = 'won';
  game.stageTime = 0;
  game.won = true;
  game.ending = RULES.victoryFor;
  game.events.push({ type: 'won' });
}

// The level's script, as it comes due: each ship comes in on time, after the lull (a
// debug session may hold them back: they count as come all the same, so the level still moves
// on). Once all have come and none is left on the field, the boss.
function sendWaves(game) {
  const { waves } = game;
  const time = game.stageTime - LULL;
  while (game.nextWave < waves.length && waves[game.nextWave].at <= time) {
    const { type, x, y, speed, path } = waves[game.nextWave++];
    if (game.cheats?.waves !== false) game.enemies.push(enemyAt(type, game.random, x, y, speed, path));
  }
  if (game.nextWave === waves.length && game.enemies.length === 0) bossArrives(game);
}

// `hits` taken by an enemy (shots, or a ram: RAM_HITS): it flashes, so a hit it survives doesn't
// look missed; at no toughness left it goes down, scores, blows up and may leave a pickup.
// Returns whether it went down.
function hurtEnemy(game, enemy, hits) {
  enemy.hp -= hits;
  enemy.flash = HIT_FLASH;
  if (enemy.hp > 0) return false;
  enemy.down = true;
  game.score += ENEMY_TYPES[enemy.type].points;
  blowUp(game, enemy, enemy.type);
  const pickup = maybeDrop(enemy.type, enemy.x, enemy.y, game.random);
  if (pickup) game.pickups.push(pickup);
  return true;
}

// A shot that bursts (weapons.js) where it struck: every other ship around takes the blast. Not a
// boss: a shot only takes off it what it strikes it with.
function burst(game, shot, struck) {
  const { blast } = WEAPONS[shot.kind];
  if (!blast) return;
  blowUp(game, shot, 'burst');
  for (const enemy of game.enemies) {
    if (enemy === struck || enemy.down) continue;
    if (touching(shot, blast.radius, enemy, ENEMY_TYPES[enemy.type].radius)) hurtEnemy(game, enemy, blast.hits);
  }
}

// The player's shots against enemies: the shot goes (a piercing one goes on, hitting each enemy
// once; a missile bursts), and the enemy loses what its weapon takes (hurtEnemy); one it survives
// makes the armour's sound.
function shootEnemies(game) {
  for (const enemy of game.enemies) {
    const { radius } = ENEMY_TYPES[enemy.type];
    for (const shot of game.shots) {
      if (enemy.down) break; // by a shot before this one, or by a blast from the ship beside it
      if (shot.spent || !touching(shot, RULES.shotRadius, enemy, radius)) continue;
      const { hits, pierces } = WEAPONS[shot.kind];
      if (!pierces) shot.spent = true;
      else if (shot.struck.includes(enemy)) continue;
      else shot.struck.push(enemy);
      if (!hurtEnemy(game, enemy, hits)) game.events.push({ type: 'armor' });
      burst(game, shot, enemy);
    }
  }
}

// And against the boss: each takes its weapon's hits off its life (or a turret's), unless its
// shielded core turns it away; none goes through. One sound a step at most (a volley can land
// three hits at once); a turret shot down blows up.
function shootTheBoss(game) {
  const { boss } = game;
  let hit = false;
  let deflected = false;
  for (const shot of game.shots) {
    if (shot.spent || boss.hp <= 0) continue;
    const result = shootBoss(boss, shot, RULES.shotRadius, WEAPONS[shot.kind].hits);
    if (!result) continue;
    shot.spent = true;
    if (result === 'hit') hit = true;
    else deflected = true;
    burst(game, shot, null);
  }
  for (const turret of turretsDown(boss)) blowUp(game, { x: boss.x + turret.dx, y: boss.y + turret.dy }, 'heavy');
  if (boss.hp <= 0) bossDown(game);
  else if (hit) game.events.push({ type: 'armor' });
  else if (deflected) game.events.push({ type: 'deflected' });
}

// The player hit by a shot, a boss's beam or flying into an enemy or a boss: the shield takes the
// hit if it's up, and goes; otherwise the attack's damage (damage.js) comes off health. Then a
// moment of safety, shorter if the shield took it. At no health the plane goes down. A ram hurts
// what's rammed too (RAM_HITS), so a small enemy goes down and a heavy or a boss takes a dent.
// What's on the ground is flown over.
function hitPlayer(game) {
  const { player } = game;
  const shot = game.enemyShots.find((s) => touching(s, RULES.shotRadius, player, RULES.playerRadius));
  const enemy = game.enemies.find((e) => !e.down && !onTheGround(e) && touching(e, ENEMY_TYPES[e.type].radius, player, RULES.playerRadius));
  const rammed = game.boss && touchingBoss(game.boss, player, RULES.playerRadius);
  const beam = game.boss && beamOn(game.boss, player, RULES.playerRadius);
  if (!shot && !enemy && !rammed && !beam) return;
  if (shot) shot.spent = true;
  if (enemy) hurtEnemy(game, enemy, RAM_HITS);
  if (rammed && ramBoss(game.boss, RAM_HITS) === 'hit' && game.boss.hp <= 0) bossDown(game);
  // The shield breaking sounds and looks different from damage getting through.
  const damage = game.cheats?.invulnerable ? 0 : worst(shot?.kind, enemy && 'ram', rammed && 'bossRam', beam && 'laser'); // hit, but unhurt
  if (absorb(game, damage)) {
    game.events.push({ type: 'shieldDown' });
    game.invulnerable = SHIELD_GRACE;
    return;
  }
  game.invulnerable = RULES.invulnerableFor;
  if (game.health <= 0) {
    game.wreck = RULES.wreckFor;
    blowUp(game, player, 'player');
  } else {
    game.events.push({ type: 'hit' });
  }
}

// input: { x, y } keyboard axes and/or { target } (see wantedVelocity), and fire: whether the
// plane is firing (auto fire, or a fire key / button held).
export function stepGame(game, input = {}, rawDt = 0) {
  game.events.length = 0;
  if (game.over) return game;
  const dt = Math.min(rawDt, RULES.maxStep);
  const { random, player } = game;
  const pace = DIFFICULTIES[game.difficulty];
  game.time += dt;
  game.invulnerable = Math.max(0, game.invulnerable - dt);
  for (const blast of game.blasts) blast.age += dt;
  wearOff(game.power, dt);

  // Once it's down, the plane neither moves, fires nor gets hit; the game ends when its crash does.
  const flying = game.wreck === 0;
  if (!flying) {
    game.wreck = Math.max(0, game.wreck - dt);
    if (game.wreck === 0) game.over = true;
  }
  if (game.won) {
    game.ending = Math.max(0, game.ending - dt);
    if (game.ending === 0) game.over = true;
  }

  if (flying) {
    movePlayer(game, input, dt);
    fire(game, input, dt);
  }

  // The level's waves, then its boss (a carrier launches ships of its own, bossWeapons.js).
  game.stageTime += dt;
  if (game.stage === 'wave') sendWaves(game);
  if (game.stage === 'cleared' && game.stageTime >= RULES.clearedFor) game.cleared = true;

  for (const shot of game.shots) {
    if (shot.kind === 'homing') {
      homeIn(shot, game, dt);
      continue;
    }
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
  }
  for (const pickup of game.pickups) {
    pickup.y -= PICKUP.fall * dt;
    pickup.age += dt;
  }
  for (const shot of game.enemyShots) {
    shot.x += shot.vx * dt * pace.speed;
    shot.y += shot.vy * dt * pace.speed;
  }
  for (const enemy of game.enemies) {
    // The same moves, only faster: every curve keeps its shape. The ground passes at its own speed.
    moveEnemy(enemy, player, onTheGround(enemy) ? dt : dt * pace.speed);
    const shot = enemyFire(enemy, player, dt * pace.fire, random, HALF_W, HALF_H);
    if (shot) game.enemyShots.push(shot);
  }
  if (game.boss) {
    moveBoss(game.boss, dt * pace.speed, HALF_W);
    bossFire(game.boss, game, dt, pace.fire);
  }

  shootEnemies(game);
  if (game.boss && game.boss.y < HALF_H) shootTheBoss(game); // once it's on the field

  // Pickups flown into are taken (even while blinking after a hit: they're good news).
  if (flying) {
    for (const pickup of game.pickups) {
      if (touching(pickup, PICKUP.radius, player, RULES.playerRadius)) {
        pickup.taken = true;
        collect(game, pickup.kind);
      }
    }
  }
  if (flying && !game.won && game.invulnerable === 0) hitPlayer(game);

  // Off the field, spent or shot down: gone.
  const margin = 1;
  const outside = (o) => o.y < -HALF_H - margin || o.y > HALF_H + 2 * margin || Math.abs(o.x) > HALF_W + margin;
  prune(game.shots, (s) => !s.spent && !outside(s)); // spread's side shots leave by the sides
  prune(game.enemyShots, (s) => !s.spent && !outside(s)); // so can aimed shots
  prune(game.pickups, (p) => !p.taken && !outside(p));
  prune(game.enemies, (e) => !e.down && (e.path || !outside(e))); // and a diver that missed; not one still coming in from the side
  prune(game.blasts, (b) => b.age < blastLife(b.kind));
  return game;
}
