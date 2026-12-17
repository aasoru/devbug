import { describe, it, expect } from 'vitest';
import { createGame, FIELD, RULES, stepGame } from '@/components/SkyRaid/engine';
import { makeEnemy } from '@/components/SkyRaid/enemies';
import { DROP_CHANCE, LIFE_AT_CAP_POINTS, maybeDrop, MAX_LIVES, PICKUP, POWER_UPS, RAPID_RATE, SHIELD_GRACE } from '@/components/SkyRaid/powerUps';

const run = (game, seconds, input = {}) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) stepGame(game, input, 1 / 60);
  return game;
};
const quietGame = () => Object.assign(createGame(1), { nextSpawn: Infinity });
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
    game.enemies.push({ ...makeEnemy('dart', () => 0.5, FIELD.width / 2, FIELD.height / 2), x: 2, y: 3, vy: 0, fireIn: Infinity });
    game.shots.push({ x: 2, y: 2.8, vx: 0 });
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

  it('triple fires three shots fanning out, for a while', () => {
    const game = take(quietGame(), 'triple');
    stepGame(game, { fire: true }, 1 / 60);
    expect(game.shots.map((s) => Math.sign(s.vx)).sort()).toEqual([-1, 0, 1]);
    run(game, POWER_UPS.triple.lasts + 0.5);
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

  it('the shield takes a hit instead of a life, then the plane is safe for a moment', () => {
    const game = quietGame();
    game.power.shield = true;
    game.enemyShots.push({ x: 0, y: RULES.playerY, vx: 0, vy: 0 });
    stepGame(game, {}, 1 / 60);
    expect(game.lives).toBe(RULES.lives);
    expect(game.power.shield).toBe(false);
    expect(game.invulnerable).toBeCloseTo(SHIELD_GRACE, 1);
    expect(game.events).toContainEqual({ type: 'shield' });
    run(game, SHIELD_GRACE + 0.1);
    game.enemyShots.push({ x: game.player.x, y: game.player.y, vx: 0, vy: 0 });
    stepGame(game, {}, 1 / 60);
    expect(game.lives).toBe(RULES.lives - 1); // the next hit costs a life again
  });

  it('an extra life, up to a cap; at the cap, points instead', () => {
    const game = quietGame();
    onPlane(game, 'life');
    stepGame(game, {}, 1 / 60);
    expect(game.lives).toBe(RULES.lives + 1);
    game.lives = MAX_LIVES;
    onPlane(game, 'life');
    stepGame(game, {}, 1 / 60);
    expect(game.lives).toBe(MAX_LIVES);
    expect(game.score).toBe(LIFE_AT_CAP_POINTS);
  });

  it('a plane that is down takes nothing', () => {
    const game = Object.assign(quietGame(), { wreck: 1 });
    onPlane(game, 'life');
    stepGame(game, {}, 1 / 60);
    expect(game.pickups).toHaveLength(1);
  });
});
