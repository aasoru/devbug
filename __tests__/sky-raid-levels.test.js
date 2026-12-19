import { describe, it, expect } from 'vitest';
import { createGame, stepGame } from '@/components/SkyRaid/engine';
import { ENEMY_TYPES } from '@/components/SkyRaid/enemies';
import { FASTEST_SPAWN, LEVEL_LENGTH, LEVELS, levelRules, LULL } from '@/components/SkyRaid/levels';

const run = (game, seconds) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) stepGame(game, {}, 1 / 60);
  return game;
};
// Brings the boss down with one last shot right on it, once it's on the field (above it, it
// can't be hit), with any turrets already down (they shield a fortress's core).
const finishBoss = (game) => {
  while (game.boss.entering) stepGame(game, {}, 1 / 60);
  for (const turret of game.boss.turrets) turret.hp = 0;
  game.boss.hp = 1;
  game.shots.push({ x: game.boss.x, y: game.boss.y, vx: 0 });
  stepGame(game, {}, 1 / 60);
};

describe('Sky Raid levels', () => {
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

  it('after a minute comes the boss; the game moves up a level once it is down, says so, and starts it with a lull', () => {
    const game = Object.assign(createGame(7), { health: 1e6 }); // it must not end on the way
    run(game, LEVEL_LENGTH + 30); // a minute of waves, and half a minute of boss left alone
    expect(game.level).toBe(1); // no new level while the boss is on, however long it takes
    finishBoss(game);
    expect(game.level).toBe(2);
    expect(game.stage).toBe('wave');
    expect(game.stageTime).toBe(0); // the level's minute starts over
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
    const game = Object.assign(createGame(5, { level: 4 }), { health: 1e6 });
    expect(game.level).toBe(4);
    run(game, 10);
    expect(game.level).toBe(4); // no level change (nor lull) at the start
    expect(game.enemies.length).toBeGreaterThan(0);
    run(game, LEVEL_LENGTH - 10 + 0.1); // whole 1/60 s steps add up to a hair under the minute
    expect(game.boss.level).toBe(4); // its own level's boss
    finishBoss(game);
    expect(game.level).toBe(5);
  });

  it('a level only sends its own kinds of enemy', () => {
    const game = run(createGame(11), 30);
    expect(game.enemies.every((e) => e.type === 'dart')).toBe(true);
  });
});
