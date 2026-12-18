import { describe, it, expect } from 'vitest';
import { createGame, stepGame } from '@/components/SkyRaid/engine';
import { ENEMY_TYPES } from '@/components/SkyRaid/enemies';
import { FASTEST_SPAWN, LEVEL_LENGTH, LEVELS, levelAt, levelRules, LULL } from '@/components/SkyRaid/levels';

const run = (game, seconds) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) stepGame(game, {}, 1 / 60);
  return game;
};

describe('Sky Raid levels', () => {
  it('a new level every minute', () => {
    expect(levelAt(0)).toBe(1);
    expect(levelAt(LEVEL_LENGTH - 0.01)).toBe(1);
    expect(levelAt(LEVEL_LENGTH)).toBe(2);
    expect(levelAt(5 * LEVEL_LENGTH + 1)).toBe(6);
  });

  it('each level sends at least the kinds the one before did, and more often', () => {
    for (let level = 2; level <= LEVELS.length + 3; level++) {
      const before = levelRules(level - 1);
      const now = levelRules(level);
      expect(before.types.every((t) => now.types.includes(t))).toBe(true);
      expect(now.spawnEvery).toBeLessThan(before.spawnEvery);
    }
    expect(levelRules(1).types).toEqual(['dart']);
    expect(new Set(LEVELS.flatMap((l) => l.types))).toEqual(new Set(Object.keys(ENEMY_TYPES))); // every type shows up
    expect(levelRules(1000).spawnEvery).toBe(FASTEST_SPAWN); // faster for ever, down to a floor
  });

  it('the game moves up a level each minute, says so, and starts it with a lull', () => {
    const game = Object.assign(createGame(7), { lives: 1e6 }); // it must not end before the minute
    run(game, LEVEL_LENGTH - 1 / 60);
    expect(game.level).toBe(1);
    stepGame(game, {}, 1 / 60);
    stepGame(game, {}, 1 / 60);
    expect(game.level).toBe(2);
    expect(game.events).toContainEqual({ type: 'level', level: 2 });
    expect(game.nextSpawn).toBeGreaterThan(LULL - 0.1);

    const seen = new Set(); // kinds that come in during the lull, then during the next 20 s
    const spawnedIn = (seconds) => {
      const types = new Set();
      for (let i = 0; i < Math.round(seconds * 60); i++) {
        const before = new Set(game.enemies);
        stepGame(game, {}, 1 / 60);
        for (const enemy of game.enemies) if (!before.has(enemy)) types.add(enemy.type);
      }
      return types;
    };
    expect(spawnedIn(LULL - 0.2).size).toBe(0); // nothing new during the lull
    for (const type of spawnedIn(20)) seen.add(type);
    expect(seen).toEqual(new Set(['dart', 'weaver'])); // level 2's kinds
  });

  it('a game can start at any level, and moves up from there', () => {
    expect(levelAt(0, 3)).toBe(3);
    expect(levelAt(LEVEL_LENGTH + 1, 3)).toBe(4);
    const game = createGame(5, { level: 4 });
    expect(game.level).toBe(4);
    run(game, 10);
    expect(game.level).toBe(4); // no level change (nor lull) at the start
    expect(game.enemies.length).toBeGreaterThan(0);
  });

  it('a level only sends its own kinds of enemy', () => {
    const game = run(createGame(11), 30);
    expect(game.enemies.every((e) => e.type === 'dart')).toBe(true);
  });
});
