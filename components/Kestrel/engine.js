// Kestrel's rules, without React or 3D: one mission, from takeoff to its boss's end or the plane's.
// stepGame advances it by dt seconds, changing the game in place (60 times a second: new objects
// every frame would only feed the garbage collector); the scene only draws it. Randomness comes
// from a seeded generator, so a game can be replayed exactly in tests. Each step lists what
// happened in it (game.events), for the sound and the effects.

import { prune, touching } from '@/components/shooter/bodies';
import { FIELD, HALF_H, HALF_W } from './field';
import { movePlayer } from '@/components/shooter/flight';
import { makeRandom } from '@/components/shooter/random';
import { blastLife, hurtEnemy, hurtPlayer, onField } from './damage';
import { ENEMIES, enemyAt, fireGuns, inTheAir, moveEnemy } from './enemies';
import { burn, dropBomb, fire, PLAYER, shootEnemies, SHOT_RADIUS } from './firing';
import { MISSIONS } from './missions';
import { MAX_BOMBS } from './pilot';
import { recharge } from './shield';
import { selectFrom, WEAPONS } from './weapons';

export const FLIGHT = { speed: 13, response: 0.08, arrive: 2.5, radius: PLAYER.radius, field: FIELD };
const DAMAGE = { shot: 4, missile: 11 }; // the enemies' shots
// Flying into something: it costs its `ram` at once, and then, while they grind together, this much
// a second each way (the plane is a weapon too: small ones don't last a frame).
const GRIND = { plane: 32, enemy: 350 };
const PICKUPS = { credits: 5_000, energy: 25 }; // what each is worth; a bomb is a bomb
const PICKUP = { radius: 0.45, fall: 1.5 };
const MAX_STEP = 1 / 30; // longer steps (a slow frame) are cut, so nothing tunnels
const MARGIN = 1.5; // how far off the field things are forgotten (twice that beyond the top, where they come from)

// pilot: what the plane takes off with (pilot.js); mission: its index in MISSIONS.
export function createGame(seed, pilot, mission = 0) {
  return {
    random: makeRandom(seed),
    mission: MISSIONS[mission],
    time: 0,
    nextWave: 0, // the first of the mission's ships still to come
    stage: 'waves', // then 'boss', then 'won' or 'down' (the plane), and it ends
    bossAt: null, // s: when the boss came in
    ending: 0, // s left of the last stage
    won: false,
    over: false, // finished, either way
    earned: 0,
    player: { x: 0, y: PLAYER.y, vx: 0, vy: 0 },
    energy: pilot.energy,
    extra: pilot.extra,
    bombs: pilot.bombs,
    weapons: [...pilot.weapons],
    selected: pilot.selected,
    lost: null, // the last weapon the shield failed to save: { weapon, at (s) }
    cooling: Object.fromEntries(Object.keys(WEAPONS).map((weapon) => [weapon, 0])), // s to each one's next volley
    quiet: 0, // s since the guns last fired
    beam: 0, // s left of the ray being fired
    bombIn: 0, // s to when another bomb can go
    shots: [], // the plane's: { x, y, vx, vy, kind (a weapon) }
    enemyShots: [], // { x, y, vx, vy, kind (DAMAGE) }
    enemies: [],
    blasts: [], // { x, y, kind, age }
    pickups: [], // { x, y, kind, age }
    events: [], // { type, kind? }
  };
}

const flying = (game) => game.stage !== 'down' && !game.over;
export const boss = (game) => game.enemies.find((enemy) => enemy.type === 'boss') ?? null;

function selectNext(game, step) {
  const next = selectFrom(game.weapons, game.selected, step);
  if (next !== game.selected) game.events.push({ type: 'select' });
  game.selected = next;
}

// The mission's boss comes in, with whatever was still to come called off.
export function bossArrives(game) {
  game.stage = 'boss';
  game.bossAt = game.time;
  game.nextWave = game.mission.waves.length;
  game.enemies.push(enemyAt('boss', game.random, 0, HALF_H + ENEMIES.boss.radius));
  game.events.push({ type: 'boss' });
}

function sendWaves(game) {
  const { waves } = game.mission;
  while (game.nextWave < waves.length && waves[game.nextWave].at <= game.time) {
    const { type, x, y, speed, path } = waves[game.nextWave++];
    game.enemies.push(enemyAt(type, game.random, x, y, speed, path));
  }
  if (game.nextWave === waves.length && game.enemies.length === 0) bossArrives(game);
}

function moveAll(game, dt) {
  for (const list of [game.shots, game.enemyShots]) {
    for (const shot of list) {
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
    }
  }
  for (const pickup of game.pickups) {
    pickup.y -= PICKUP.fall * dt;
    pickup.age += dt;
  }
  for (const enemy of game.enemies) {
    moveEnemy(enemy, game.player, dt);
    if (flying(game)) fireGuns(enemy, game.player, dt, game.random, onField(enemy), game.enemyShots);
  }
}

function hitPlayer(game, dt) {
  const { player } = game;
  let damage = 0;
  let wear = 0;
  for (const shot of game.enemyShots) {
    if (!touching(shot, SHOT_RADIUS, player, PLAYER.radius)) continue;
    shot.spent = true;
    damage += DAMAGE[shot.kind];
  }
  for (const enemy of game.enemies) {
    if (enemy.down || !inTheAir(enemy) || !touching(enemy, ENEMIES[enemy.type].radius, player, PLAYER.radius)) continue;
    if (enemy.rammed) wear += GRIND.plane * dt;
    else damage += ENEMIES[enemy.type].ram;
    enemy.rammed = true;
    hurtEnemy(game, enemy, GRIND.enemy * dt);
  }
  if (damage + wear > 0 && game.stage !== 'won') hurtPlayer(game, damage + wear, damage > 0);
}

function collectPickups(game) {
  for (const pickup of game.pickups) {
    if (!touching(pickup, PICKUP.radius, game.player, PLAYER.radius)) continue;
    pickup.taken = true;
    const { kind } = pickup;
    if (kind === 'credits') game.earned += PICKUPS.credits;
    else if (kind === 'energy') recharge(game, PICKUPS.energy);
    else game.bombs = Math.min(MAX_BOMBS, game.bombs + 1);
    game.events.push({ type: 'pickup' });
  }
}

const near = ({ x, y }) => Math.abs(x) <= HALF_W + MARGIN && y >= -HALF_H - MARGIN && y <= HALF_H + 2 * MARGIN;

function clearAway(game) {
  prune(game.shots, (shot) => !shot.spent && near(shot));
  prune(game.enemyShots, (shot) => !shot.spent && near(shot));
  prune(game.pickups, (pickup) => !pickup.taken && near(pickup));
  prune(game.enemies, (enemy) => !enemy.down && (enemy.path || near(enemy)));
  prune(game.blasts, (blast) => blast.age < blastLife(blast.kind));
}

// input: { x, y } keyboard axes and/or { target } (shooter/flight.js); fire: whether the trigger is
// held; select: ±1 to change weapon, forwards or back; bomb: whether to drop one.
export function stepGame(game, input = {}, rawDt = 0) {
  if (game.over) return;
  game.events.length = 0;
  const dt = Math.min(rawDt, MAX_STEP);
  game.time += dt;
  game.bombIn = Math.max(0, game.bombIn - dt);
  for (const blast of game.blasts) blast.age += dt;

  if (game.stage === 'won' || game.stage === 'down') {
    game.ending -= dt;
    if (game.ending <= 0) {
      game.over = true;
      game.won = game.stage === 'won';
      return;
    }
  }
  if (flying(game)) {
    movePlayer(game.player, input, dt, FLIGHT);
    if (input.select) selectNext(game, input.select);
    if (input.bomb) dropBomb(game);
    fire(game, Boolean(input.fire), dt);
  }
  if (game.stage === 'waves') sendWaves(game);
  moveAll(game, dt);
  shootEnemies(game);
  burn(game, dt);
  if (flying(game)) {
    collectPickups(game);
    hitPlayer(game, dt);
  }
  clearAway(game);
}
