import { describe, it, expect } from 'vitest';
import { createGame, RULES, stepGame } from '@/components/SkyRaid/engine';
import { FIELD } from '@/components/SkyRaid/field';
import { enemyAt } from '@/components/SkyRaid/enemies';
import { DAMAGE, MAX_HEALTH } from '@/components/SkyRaid/damage';
import { DROP_CHANCE, maybeDrop, PICKUP, POWER_UPS, RAPID_RATE, REPAIR, REPAIR_AT_FULL_POINTS, SHIELD_GRACE } from '@/components/SkyRaid/powerUps';

// A wave that never comes: no enemies, and (the level never over) no boss.
const NEVER = [{ at: Infinity, type: 'dart', x: 0, speed: 0 }];

const run = (game, seconds, input = {}) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) stepGame(game, input, 1 / 60);
  return game;
};
const quietGame = () => Object.assign(createGame(1), { waves: NEVER });
// A pickup of `kind` right on the plane (taken in the next step, after that step's firing).
const onPlane = (game, kind) => game.pickups.push({ x: game.player.x, y: game.player.y, kind, age: 0 });
const take = (game, kind) => {
  onPlane(game, kind);
  stepGame(game, {}, 1 / 60);
  return game;
};
// How many volleys the gun fires in `seconds` with fire held.
const volleysIn = (game, seconds) => {
  let volleys = 0;
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    stepGame(game, { fire: true }, 1 / 60);
    volleys += game.events.filter((e) => e.type === 'shot').length;
  }
  return volleys;
};

describe('Sky Raid power-ups', () => {
  it('a downed enemy sometimes drops one where it was; tougher enemies more often', () => {
    expect(maybeDrop('dart', 1, 2, () => 0)).toMatchObject({ x: 1, y: 2, age: 0 });
    expect(maybeDrop('dart', 1, 2, () => 0.99)).toBeNull();
    expect(DROP_CHANCE.heavy).toBeGreaterThan(DROP_CHANCE.dart);
    const kinds = new Set(Array.from({ length: 200 }, (_, i) => maybeDrop('heavy', 0, 0, ((n) => () => (n++ % 2 ? (i % 97) / 97 : 0))(0))?.kind));
    expect(kinds).toEqual(new Set(Object.keys(POWER_UPS)));
  });

  it('shooting an enemy down can leave a pickup that drifts down the field and away', () => {
    const game = quietGame();
    game.random = () => 0; // always drops
    game.enemies.push({ ...enemyAt('dart', () => 0.5, 0, FIELD.height / 2), x: 2, y: 3, vy: 0, fireIn: Infinity, hp: 1 }); // one hit from going down
    game.shots.push({ x: 2, y: 2.8, vx: 0, vy: RULES.shotSpeed, kind: 'twin' });
    stepGame(game, {}, 1 / 60);
    expect(game.pickups).toHaveLength(1);
    const { y } = game.pickups[0];
    run(game, 1);
    expect(game.pickups[0].y).toBeCloseTo(y - PICKUP.fall, 1);
    run(game, 10);
    expect(game.pickups).toHaveLength(0); // missed: gone off the bottom
  });

  it('flying into a pickup takes it', () => {
    const game = quietGame();
    onPlane(game, 'shield');
    stepGame(game, {}, 1 / 60);
    expect(game.pickups).toHaveLength(0);
    expect(game.power.shield).toBe(true);
    expect(game.events).toContainEqual({ type: 'power', kind: 'shield' });
  });

  it('spread adds a shot from each gun, fanning out to its own side, for a while', () => {
    const game = take(quietGame(), 'spread');
    stepGame(game, { fire: true }, 1 / 60);
    expect(game.shots).toHaveLength(4);
    const sides = game.shots.map((s) => [Math.sign(s.x - game.player.x), Math.sign(s.vx)]);
    expect(sides).toEqual(expect.arrayContaining([[-1, 0], [1, 0], [-1, -1], [1, 1]])); // never across the plane
    run(game, POWER_UPS.spread.lasts + 0.5);
    game.shots.length = 0;
    run(game, 0.3, { fire: true });
    expect(game.shots.every((s) => s.vx === 0)).toBe(true); // worn off
  });

  it('rapid fire shoots twice as often, for a while', () => {
    const normal = volleysIn(quietGame(), 2);
    const game = take(quietGame(), 'rapid');
    expect(Math.abs(volleysIn(game, 2) - normal * RAPID_RATE)).toBeLessThanOrEqual(1);
    run(game, POWER_UPS.rapid.lasts);
    expect(game.power.rapid).toBe(0);
  });

  it('timed power-ups start over when taken again, rather than add up', () => {
    const game = quietGame();
    onPlane(game, 'rapid');
    run(game, 4);
    onPlane(game, 'rapid');
    stepGame(game, {}, 1 / 60);
    expect(game.power.rapid).toBeCloseTo(POWER_UPS.rapid.lasts, 1);
  });

  it('the shield takes one whole hit instead of health, whatever its damage, and goes', () => {
    const game = quietGame();
    game.power.shield = true;
    const shotAt = (kind) => game.enemyShots.push({ x: game.player.x, y: game.player.y, vx: 0, vy: 0, kind });
    shotAt('missile');
    stepGame(game, {}, 1 / 60);
    expect(game.health).toBe(MAX_HEALTH); // none of it on health
    expect(game.power.shield).toBe(false);
    expect(game.invulnerable).toBeCloseTo(SHIELD_GRACE, 1);
    expect(game.events.map((e) => e.type)).toEqual(['shieldDown']); // its own sound, not a hit's
    run(game, SHIELD_GRACE + 0.1);
    shotAt('shot');
    stepGame(game, {}, 1 / 60);
    expect(game.health).toBe(MAX_HEALTH - DAMAGE.shot); // the next hit is on health again
    expect(game.events.map((e) => e.type)).toEqual(['hit']);
    expect(game.invulnerable).toBeCloseTo(RULES.invulnerableFor, 1);
  });

  it('a repair gives back health, never above full; at full, points instead', () => {
    const game = quietGame();
    game.health = 50;
    onPlane(game, 'repair');
    stepGame(game, {}, 1 / 60);
    expect(game.health).toBe(50 + REPAIR);
    game.health = MAX_HEALTH - 5;
    onPlane(game, 'repair');
    stepGame(game, {}, 1 / 60);
    expect(game.health).toBe(MAX_HEALTH);
    onPlane(game, 'repair');
    stepGame(game, {}, 1 / 60);
    expect(game.score).toBe(REPAIR_AT_FULL_POINTS);
  });

  it('a shield picked up while one is up repairs instead, and says so; the shield stays one hit', () => {
    const game = quietGame();
    game.power.shield = true;
    game.health = 50;
    onPlane(game, 'shield');
    stepGame(game, {}, 1 / 60);
    expect(game.health).toBe(50 + REPAIR);
    expect(game.power.shield).toBe(true);
    expect(game.events).toContainEqual({ type: 'power', kind: 'repair' }); // shown and heard as a repair
    game.health = MAX_HEALTH; // at full, like any repair: points
    onPlane(game, 'shield');
    stepGame(game, {}, 1 / 60);
    expect(game.score).toBe(REPAIR_AT_FULL_POINTS);
    // Still a single shield: one hit takes it.
    game.invulnerable = 0;
    game.enemyShots.push({ x: game.player.x, y: game.player.y, vx: 0, vy: 0, kind: 'shot' });
    stepGame(game, {}, 1 / 60);
    expect(game.power.shield).toBe(false);
    expect(game.health).toBe(MAX_HEALTH);
  });

  it('a plane that is down takes nothing', () => {
    const game = Object.assign(quietGame(), { wreck: 1 });
    onPlane(game, 'repair');
    stepGame(game, {}, 1 / 60);
    expect(game.pickups).toHaveLength(1);
  });
});
