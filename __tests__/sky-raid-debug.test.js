import { describe, it, expect } from 'vitest';
import { bossNow, defaultCheats, readCheats, setHealth, skipLevel, snapshot } from '@/components/SkyRaid/debug/cheats';
import { MAX_HEALTH } from '@/components/SkyRaid/damage';
import { createGame, RULES, stepGame } from '@/components/SkyRaid/engine';
import { LULL } from '@/components/SkyRaid/levels';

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
    const stored = { invulnerable: true, speed: 0.5, spawnRate: 0, types: ['heavy', 'dart'], hitboxes: true, stats: false, seed: 42 };
    expect(readCheats(JSON.stringify(stored))).toEqual({ ...stored, types: ['dart', 'heavy'] });
    const broken = { invulnerable: 'yes', speed: 3, spawnRate: -1, types: ['dragon', 'diver'], seed: -5 };
    expect(readCheats(JSON.stringify(broken))).toEqual({ ...defaultCheats(), types: ['diver'] });
  });

  it('a real game has no cheats', () => {
    expect(createGame(1).cheats).toBeNull();
  });

  it('invulnerable: hits still land, but take no health', () => {
    const game = cheating({ invulnerable: true });
    game.nextSpawn = Infinity;
    game.enemyShots.push({ x: 0, y: RULES.playerY, vx: 0, vy: 0, kind: 'missile' });
    stepGame(game, {}, 1 / 60);
    expect(game.health).toBe(MAX_HEALTH);
    expect(game.events.map((e) => e.type)).toEqual(['hit']); // still seen and heard
  });

  it('enemies: only the kinds picked, as often as asked, or none', () => {
    expect(new Set(spawnedIn(cheating({ types: ['heavy'] }), 20))).toEqual(new Set(['heavy']));
    expect(spawnedIn(cheating({ spawnRate: 0 }), 20)).toHaveLength(0);
    const normal = spawnedIn(cheating({}), 30).length;
    const double = spawnedIn(cheating({ spawnRate: 2 }), 30).length;
    expect(double).toBeGreaterThan(normal * 1.7);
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
    expect([game.level, game.stage, game.nextSpawn]).toEqual([2, 'wave', LULL]);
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
