// Sky Raid's debug settings and actions, without React or the browser. Development only: the
// game loads the debug tools behind a constant the build fills in (Game.js), so none of this
// reaches the published site. The engine reads the settings it needs from game.cheats.

import { MAX_HEALTH } from '../damage';
import { ENEMY_TYPES } from '../enemies';
import { bossArrives, startLevel } from '../engine';

export const DEBUG_KEY = 'sky-raid:debug';
export const SPEEDS = [0.25, 0.5, 1, 2]; // times the normal game speed
export const SPAWN_RATES = [0, 0.25, 0.5, 1, 2, 4]; // times as often as the level sends (0: none)
const TYPES = Object.keys(ENEMY_TYPES);

export const defaultCheats = () => ({
  invulnerable: false, // hits still land (and look and sound like it), but take no health
  speed: 1,
  spawnRate: 1,
  types: [], // the kinds of enemy to send; none picked: the level's own
  hitboxes: false, // draw the real hit areas over the models
  stats: true, // FPS, how many of everything, the game's state
  seed: null, // a whole number: every game plays the same; null: a new one each time
});

// The settings kept from an earlier session (JSON, or null): anything missing or broken falls
// back to its default.
export function readCheats(stored) {
  const cheats = defaultCheats();
  let saved;
  try {
    saved = JSON.parse(stored);
  } catch {
    return cheats;
  }
  if (!saved || typeof saved !== 'object') return cheats;
  for (const key of ['invulnerable', 'hitboxes', 'stats']) if (typeof saved[key] === 'boolean') cheats[key] = saved[key];
  if (SPEEDS.includes(saved.speed)) cheats.speed = saved.speed;
  if (SPAWN_RATES.includes(saved.spawnRate)) cheats.spawnRate = saved.spawnRate;
  if (Array.isArray(saved.types)) cheats.types = TYPES.filter((type) => saved.types.includes(type));
  if (Number.isSafeInteger(saved.seed) && saved.seed >= 0) cheats.seed = saved.seed;
  return cheats;
}

// The level's boss comes in now (during the waves; nothing if it's already on). Or a `kind` of
// boss, whatever the level, in place of any that's on: to try each one.
export function bossNow(game, kind) {
  if (kind || game.stage === 'wave') bossArrives(game, kind);
}

// On to the next level, boss or no boss.
export const skipLevel = (game) => startLevel(game, game.level + 1);

// Sets the plane's health, between 1 and full (0 would be a crash, not a setting).
export function setHealth(game, health) {
  game.health = Math.min(MAX_HEALTH, Math.max(1, Math.round(health)));
}

// What the debug stats show of a game, as plain values.
export function snapshot(game) {
  return {
    level: game.level,
    stage: game.stage,
    stageTime: game.stageTime,
    boss: game.boss ? `${game.boss.kind} ${game.boss.hp}/${game.boss.maxHp}` : '—',
    health: game.health,
    shield: game.power.shield,
    seed: game.seed,
    enemies: game.enemies.length,
    shots: game.shots.length,
    enemyShots: game.enemyShots.length,
    blasts: game.blasts.length,
    pickups: game.pickups.length,
  };
}
