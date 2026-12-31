import { describe, it, expect } from 'vitest';
import { createGame, nextLevel, RULES, stepGame } from '@/components/SkyRaid/engine';
import { FIELD } from '@/components/SkyRaid/field';
import { enemyAt, ENEMY_TYPES, sideMargin } from '@/components/SkyRaid/enemies';
import { LEVEL_COUNT, levelWaves, LULL } from '@/components/SkyRaid/levels';
import { onGround } from '@/components/SkyRaid/terrain';

const run = (game, seconds) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) stepGame(game, {}, 1 / 60);
  return game;
};
// A game that can't end on the way (the plane doesn't fire: its enemies fly on and leave).
const playing = (level = 1, seed = 7) => Object.assign(createGame(seed, { level }), { health: 1e9 });
// Steps until the level's boss is on (at most `limit` s).
const untilBoss = (game, limit = 150) => {
  for (let i = 0; i < limit * 60 && !game.boss; i++) {
    game.health = 1e9;
    stepGame(game, {}, 1 / 60);
  }
  return game;
};
// Brings the boss down with one last shot right on it, once it's on the field (above it, it
// can't be hit), with any turrets already down (they shield a fortress's core).
const finishBoss = (game) => {
  while (game.boss.entering) stepGame(game, {}, 1 / 60);
  for (const turret of game.boss.turrets) turret.hp = 0;
  game.boss.hp = 1;
  game.shots.push({ x: game.boss.x, y: game.boss.y, vx: 0, vy: RULES.shotSpeed, kind: 'twin' });
  stepGame(game, {}, 1 / 60);
};
const kinds = (level, ground = false) => new Set(levelWaves(level).map((ship) => ship.type).filter((type) => ENEMY_TYPES[type].ground === ground));

describe('Sky Raid levels', () => {
  it('the campaign has ten levels; each of the first four brings in a new kind, then all of them mix', () => {
    expect(LEVEL_COUNT).toBe(10);
    expect(kinds(1)).toEqual(new Set(['dart']));
    expect(kinds(2)).toEqual(new Set(['dart', 'weaver']));
    expect(kinds(3)).toEqual(new Set(['dart', 'weaver', 'diver']));
    for (let level = 4; level <= LEVEL_COUNT; level++) expect(kinds(level), `level ${level}`).toEqual(new Set(['dart', 'weaver', 'diver', 'heavy']));
  });

  it('only the levels over land have targets on the ground: depots first, turrets too from level 4', () => {
    for (let level = 1; level <= LEVEL_COUNT; level++) {
      const expected = !onGround(level) ? [] : level === 2 ? ['depot'] : ['depot', 'turret'];
      expect(kinds(level, true), `level ${level}`).toEqual(new Set(expected));
    }
  });

  it('leaving a level halfway (debug), what stands on its ground goes with the land; the ships stay', () => {
    const game = playing(4);
    game.enemies.push(enemyAt('turret', () => 0.5, 2, 3), enemyAt('dart', () => 0.5, 0, 3));
    nextLevel(game);
    expect(game.enemies.map((e) => e.type)).toEqual(['dart']);
  });

  it('every ship of every level flies on the field, side to side', () => {
    const edge = (type) => FIELD.width / 2 - sideMargin(type) + 1e-9;
    for (let level = 1; level <= LEVEL_COUNT; level++) {
      for (const { type, x, path } of levelWaves(level)) {
        if (!path) {
          expect(Math.abs(x), `level ${level}: a ${type} at ${x}`).toBeLessThanOrEqual(edge(type));
        } else if (path.kind === 'sweep') { // crosses and leaves: its dip stays well above the plane
          expect(Math.min(...path.points.map(([, y]) => y)), `level ${level}: a sweep`).toBeGreaterThan(RULES.playerY + 2);
        } else { // it turns down where the ship then flies its own way; a loop stays on the field
          const end = path.points.at(-1)[0];
          expect(Math.abs(end), `level ${level}: a ${type}'s ${path.kind} ends at ${end}`).toBeLessThanOrEqual(edge(type));
          if (path.kind === 'loop') for (const [px] of path.points.slice(1)) expect(Math.abs(px)).toBeLessThanOrEqual(edge(type));
        }
      }
    }
  });

  it('level 1 comes in only at the top; from level 2 every level has waves coming in from the sides', () => {
    const fromTheSide = (level) => levelWaves(level).filter((ship) => ship.path);
    expect(fromTheSide(1)).toHaveLength(0);
    for (let level = 2; level <= LEVEL_COUNT; level++) expect(fromTheSide(level).length, `level ${level}`).toBeGreaterThan(0);
    const kinds = new Set(levelWaves(LEVEL_COUNT).concat(...Array.from({ length: LEVEL_COUNT }, (_, i) => levelWaves(i + 1))).filter((s) => s.path).map((s) => s.path.kind));
    expect(kinds).toEqual(new Set(['hook', 'sweep', 'loop']));
  });

  it('each level’s ships come in order, over most of a minute, and later levels send more', () => {
    for (let level = 1; level <= LEVEL_COUNT; level++) {
      const ships = levelWaves(level);
      expect(ships.every((ship, i) => i === 0 || ship.at >= ships[i - 1].at)).toBe(true);
      expect(ships.at(-1).at).toBeGreaterThan(40);
      expect(ships.at(-1).at).toBeLessThan(60);
    }
    expect(levelWaves(LEVEL_COUNT).length).toBeGreaterThan(levelWaves(1).length * 1.5);
  });

  it('plays the same every game, whatever the seed: the same ships, at the same places and times', () => {
    const arrivals = (seed) => {
      const game = playing(1, seed);
      const seen = [];
      for (let step = 0; step < 30 * 60; step++) {
        const before = new Set(game.enemies);
        stepGame(game, {}, 1 / 60);
        for (const enemy of game.enemies) if (!before.has(enemy)) seen.push([step, enemy.type, enemy.x, enemy.vy]);
      }
      return seen;
    };
    const first = arrivals(1);
    expect(first.length).toBeGreaterThan(10);
    expect(arrivals(2)).toEqual(first);
  });

  it('nothing comes in during the lull; then each ship comes in on time, just above the field', () => {
    const game = playing();
    run(game, LULL - 0.1);
    expect(game.enemies).toHaveLength(0);
    const [first] = levelWaves(1);
    run(game, 0.1 + first.at + 1 / 60);
    const enemy = game.enemies.find((e) => e.x === first.x);
    expect(enemy).toMatchObject({ type: first.type, vy: -first.speed });
    expect(enemy.y).toBeGreaterThan(FIELD.height / 2);
  });

  it('the boss comes once every ship has come and the field is clear, not before', () => {
    const game = playing();
    let arrived = false;
    for (let i = 0; i < 150 * 60 && !arrived; i++) {
      const clear = game.nextWave === game.waves.length && game.enemies.length === 0;
      stepGame(game, {}, 1 / 60);
      arrived = Boolean(game.boss);
      expect(arrived).toBe(clear);
    }
    expect(game.boss).toMatchObject({ level: 1 });
    expect(game.stage).toBe('boss');
  });

  it('down, the boss clears the level: a moment later the game waits for the player, with nothing coming', () => {
    const game = untilBoss(playing());
    run(game, 20); // left alone a while: no new level while the boss is on
    expect(game.level).toBe(1);
    finishBoss(game);
    expect(game).toMatchObject({ level: 1, stage: 'cleared', cleared: false });
    run(game, RULES.clearedFor - 0.1);
    expect(game.cleared).toBe(false); // its blast is still being seen
    run(game, 0.2);
    expect(game.cleared).toBe(true);
    run(game, 30);
    expect(game).toMatchObject({ level: 1, stage: 'cleared', boss: null, enemies: [] }); // waiting, however long
  });

  it('on to the next level: it says so and starts over with a lull and its own waves', () => {
    const game = untilBoss(playing());
    finishBoss(game);
    run(game, RULES.clearedFor + 0.1);
    nextLevel(game);
    expect(game).toMatchObject({ level: 2, stage: 'wave', stageTime: 0, nextWave: 0, waves: levelWaves(2), cleared: false });
    expect(game.events).toContainEqual({ type: 'level', level: 2 });
  });

  it('a game can start at any level, and moves up from there', () => {
    const game = playing(4);
    expect(game.waves).toBe(levelWaves(4));
    untilBoss(game);
    expect(game.boss.level).toBe(4); // its own level's boss
    finishBoss(game);
    nextLevel(game);
    expect(game.level).toBe(5);
  });

  it('beating the last level’s boss wins: nothing more comes or hurts, and the game ends a moment later', () => {
    const game = untilBoss(playing(LEVEL_COUNT));
    game.enemies.push(enemyAt('dart', () => 0.5, 2, 3)); // say a ship is still about
    finishBoss(game);
    expect(game.enemies).toHaveLength(0);
    expect(game.blasts.filter((b) => b.kind === 'dart')).toHaveLength(1); // it blew up
    expect(game).toMatchObject({ won: true, stage: 'won', boss: null, level: LEVEL_COUNT, over: false });
    expect(game.events).toContainEqual({ type: 'won' });
    game.health = 50;
    game.invulnerable = 0;
    game.enemyShots.push({ x: game.player.x, y: game.player.y, vx: 0, vy: 0, kind: 'missile' });
    run(game, RULES.victoryFor - 0.1);
    expect(game.health).toBe(50);
    expect(game.enemies).toHaveLength(0);
    expect(game.over).toBe(false);
    run(game, 0.2);
    expect(game.over).toBe(true);
  });
});
