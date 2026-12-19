import { describe, it, expect } from 'vitest';
import { bossNow, defaultCheats, nextWaveNow, readCheats, setHealth, skipLevel, snapshot } from '@/components/SkyRaid/debug/cheats';
import { MAX_HEALTH } from '@/components/SkyRaid/damage';
import { createGame, RULES, stepGame } from '@/components/SkyRaid/engine';
import { LEVEL_COUNT, levelWaves, LULL } from '@/components/SkyRaid/levels';

// A wave that never comes: no enemies, and (the level never over) no boss.
const NEVER = [{ at: Infinity, type: 'dart', x: 0, speed: 0 }];

const run = (game, seconds) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) stepGame(game, {}, 1 / 60);
  return game;
};
const cheating = (cheats, level = 1) => createGame(9, { level, cheats: { ...defaultCheats(), ...cheats } });
const spawnedIn = (game, seconds) => {
  const types = [];
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    const before = new Set(game.enemies);
    stepGame(game, {}, 1 / 60);
    for (const enemy of game.enemies) if (!before.has(enemy)) types.push(enemy.type);
  }
  return types;
};

describe('Sky Raid debug', () => {
  it('reads back stored settings, and falls back to the defaults for anything broken', () => {
    expect(readCheats(null)).toEqual(defaultCheats());
    expect(readCheats('not json')).toEqual(defaultCheats());
    const stored = { invulnerable: true, speed: 0.5, waves: false, hitboxes: true, stats: false, seed: 42 };
    expect(readCheats(JSON.stringify(stored))).toEqual(stored);
    const broken = { invulnerable: 'yes', speed: 3, waves: 0, seed: -5, spawnRate: 2 }; // spawnRate: an old setting
    expect(readCheats(JSON.stringify(broken))).toEqual(defaultCheats());
  });

  it('a real game has no cheats', () => {
    expect(createGame(1).cheats).toBeNull();
  });

  it('invulnerable: hits still land, but take no health', () => {
    const game = cheating({ invulnerable: true });
    game.waves = NEVER;
    game.enemyShots.push({ x: 0, y: RULES.playerY, vx: 0, vy: 0, kind: 'missile' });
    stepGame(game, {}, 1 / 60);
    expect(game.health).toBe(MAX_HEALTH);
    expect(game.events.map((e) => e.type)).toEqual(['hit']); // still seen and heard
  });

  it('waves off: no enemies come, yet the level moves on to its boss as it would have', () => {
    expect(spawnedIn(cheating({}), 20).length).toBeGreaterThan(0);
    const game = cheating({ waves: false });
    expect(spawnedIn(game, 2 * LULL + levelWaves(1).at(-1).at)).toHaveLength(0);
    expect(game.boss).not.toBeNull();
  });

  it('next wave now: the next ship comes at once, and those after keep their timing', () => {
    const game = cheating({});
    const [first, second] = levelWaves(1);
    nextWaveNow(game);
    stepGame(game, {}, 1 / 60);
    expect(game.enemies.map((e) => e.x)).toContain(first.x);
    expect(game.stageTime - LULL).toBeCloseTo(first.at + 1 / 60, 6);
    run(game, second.at - first.at);
    expect(game.nextWave).toBeGreaterThanOrEqual(2);
  });

  it('boss now brings the boss during the waves; next level skips ahead, boss or not', () => {
    const game = cheating({});
    bossNow(game);
    expect(game.stage).toBe('boss');
    const boss = game.boss;
    bossNow(game); // already on: nothing
    expect(game.boss).toBe(boss);
    skipLevel(game);
    expect(game.boss).toBeNull();
    expect(game).toMatchObject({ level: 2, stage: 'wave', nextWave: 0, waves: levelWaves(2) });
    const last = cheating({}, LEVEL_COUNT);
    skipLevel(last); // past the last level: the game is won
    expect(last.won).toBe(true);
  });

  it('any boss can be brought at any level, in place of the one on', () => {
    const game = cheating({});
    bossNow(game, 'fortress');
    expect(game.boss).toMatchObject({ kind: 'fortress', level: 1 });
    bossNow(game, 'laser');
    expect(game.boss.kind).toBe('laser');
    expect(snapshot(game).boss).toBe(`laser ${game.boss.hp}/${game.boss.maxHp}`);
  });

  it('health can be set between 1 and full', () => {
    const game = cheating({});
    setHealth(game, 50);
    expect(game.health).toBe(50);
    setHealth(game, 0);
    expect(game.health).toBe(1);
    setHealth(game, 500);
    expect(game.health).toBe(MAX_HEALTH);
  });

  it('a fixed seed plays the same game; the stats show it', () => {
    const cheats = { ...defaultCheats(), invulnerable: true }; // health stays put for the stats check
    const a = run(createGame(42, { cheats }), 10);
    const b = run(createGame(42, { cheats }), 10);
    expect(b.enemies.map((e) => e.x)).toEqual(a.enemies.map((e) => e.x));
    expect(snapshot(a)).toMatchObject({ seed: 42, level: 1, stage: 'wave', boss: '—', health: MAX_HEALTH });
  });
});
