import { describe, it, expect } from 'vitest';
import { createGame, RULES, stepGame } from '@/components/SkyRaid/engine';
import { makeRandom } from '@/components/shooter/random';
import { HALF_H, HALF_W } from '@/components/shooter/field';
import { cruise, enemyAt, enemyFire, ENEMY_SHOT_SPEED, ENEMY_TYPES, moveEnemy, sideMargin } from '@/components/SkyRaid/enemies';

// A wave that never comes: no enemies, and (the level never over) no boss.
const NEVER = [{ at: Infinity, type: 'dart', x: 0, speed: 0 }];

const fixed = (value) => () => value; // a "random" that always returns value
const move = (enemy, player, seconds) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) moveEnemy(enemy, player, 1 / 60);
  return enemy;
};
const player = { x: 0, y: RULES.playerY };
// A new enemy of `type` just above the field at x, as a wave brings it in.
const spawn = (type, random, x = 0) => enemyAt(type, random, x, HALF_H + ENEMY_TYPES[type].radius);

describe('Sky Raid enemies', () => {
  it('a new enemy flies down at the speed it is given (a wave’s), else at one in its type’s range', () => {
    for (const type of Object.keys(ENEMY_TYPES)) {
      const [min, max] = ENEMY_TYPES[type].speed;
      expect(enemyAt(type, fixed(0.5), 1, 8, 2.5)).toMatchObject({ type, x: 1, y: 8, vy: -2.5, hp: ENEMY_TYPES[type].hp });
      expect(enemyAt(type, fixed(0), 0, 8).vy).toBe(-min);
      expect(enemyAt(type, fixed(0.999), 0, 8).vy).toBeCloseTo(-(min + 0.999 * (max - min)), 9);
      expect(cruise(type)).toBe((min + max) / 2); // a wave's: the middle of the range
    }
  });

  it('a dart flies straight down', () => {
    const enemy = move(spawn('dart', fixed(0.5)), player, 1);
    expect(enemy.x).toBeCloseTo(0, 6);
    expect(enemy.y).toBeLessThan(HALF_H);
  });

  it('a weaver swings from side to side, its whole swing on the field', () => {
    const enemy = spawn('weaver', fixed(0.5), HALF_W - sideMargin('weaver')); // as far right as a wave may bring one
    let left = Infinity;
    let right = -Infinity;
    for (let i = 0; i < 4 * 60; i++) {
      moveEnemy(enemy, player, 1 / 60);
      left = Math.min(left, enemy.x);
      right = Math.max(right, enemy.x);
    }
    expect(right - left).toBeGreaterThan(2);
    expect(right + ENEMY_TYPES.weaver.radius).toBeLessThanOrEqual(HALF_W + 1e-9);
  });

  it('a diver chases the player from the moment it shows up: slower than the plane, turning only so fast', () => {
    const enemy = spawn('diver', fixed(0.5));
    const target = { x: 3, y: RULES.playerY };
    moveEnemy(enemy, target, 1 / 60);
    expect(enemy.diving).toBe(true); // at once, still at the top
    expect(enemy.y).toBeGreaterThan(HALF_H - 0.5);
    const speed = Math.hypot(enemy.vx, enemy.vy);
    expect(speed).toBeLessThan(RULES.playerSpeed * 0.7); // the player can always outrun it
    expect(enemy.vx).toBeGreaterThan(0); // toward the player, who is to the right

    // The player breaks hard left: the diver turns after it, gradually, keeping its speed.
    const heading = () => Math.atan2(enemy.vy, enemy.vx);
    const before = heading();
    const dodge = { x: -4, y: RULES.playerY };
    moveEnemy(enemy, dodge, 1 / 60);
    expect(Math.abs(heading() - before)).toBeLessThan(0.05); // no snapping round
    move(enemy, dodge, 0.4);
    expect(enemy.vx).toBeLessThan(0); // now heading left, after the player
    expect(Math.hypot(enemy.vx, enemy.vy)).toBeCloseTo(speed, 6);
  });

  it('a diver gives up the chase after a while and flies on straight', () => {
    const enemy = spawn('diver', fixed(0.5));
    const near = { x: 0, y: RULES.playerY };
    while (!enemy.diving) moveEnemy(enemy, near, 1 / 60);
    move(enemy, near, 3.1);
    const { vx, vy } = enemy;
    move(enemy, { x: 4, y: 6 }, 0.5); // wherever the player goes now
    expect(enemy.vx).toBe(vx);
    expect(enemy.vy).toBe(vy);
  });

  it('most enemies fire straight down; a heavy aims at the player; a diver never fires', () => {
    const random = makeRandom(1);
    const dart = { ...spawn('dart', random), x: -2, y: 3, fireIn: 0.01 };
    const shot = enemyFire(dart, { x: 4, y: RULES.playerY }, 1 / 60, random, HALF_W, HALF_H);
    expect(shot).toMatchObject({ vx: 0, vy: -ENEMY_SHOT_SPEED });
    expect(dart.fireIn).toBeGreaterThan(0); // and waits for the next one

    const heavy = { ...spawn('heavy', random), x: -2, y: 3, fireIn: 0.01 };
    const aimed = enemyFire(heavy, { x: 4, y: RULES.playerY }, 1 / 60, random, HALF_W, HALF_H);
    expect(aimed.vx).toBeGreaterThan(0);
    expect(Math.hypot(aimed.vx, aimed.vy)).toBeCloseTo(ENEMY_SHOT_SPEED, 6);
    // On its line: the shot's direction points at the player.
    expect(aimed.vy / aimed.vx).toBeCloseTo((RULES.playerY - aimed.y) / (4 - aimed.x), 6);

    const diver = { ...spawn('diver', random), y: 3 };
    expect(enemyFire(diver, player, 10, random, HALF_W, HALF_H)).toBeNull();
  });

  it('nobody fires before coming onto the field', () => {
    const random = makeRandom(2);
    const dart = { ...spawn('dart', random), fireIn: 0 };
    expect(enemyFire(dart, player, 1 / 60, random, HALF_W, HALF_H)).toBeNull();
    const fromTheSide = { ...dart, x: -HALF_W - 1, y: 4 }; // still coming in along a path
    expect(enemyFire(fromTheSide, player, 1 / 60, random, HALF_W, HALF_H)).toBeNull();
  });

  it('a heavy takes several hits, flashing at each, and scores its points when it goes down', () => {
    const game = Object.assign(createGame(1), { waves: NEVER, nextShot: Infinity });
    const heavy = { ...spawn('heavy', fixed(0.5)), y: 3, vy: 0, fireIn: Infinity };
    game.enemies.push(heavy);
    game.shots.push({ x: 0, y: 2, vx: 0, vy: RULES.shotSpeed, kind: 'twin' });
    stepGame(game, {}, 1 / 60);
    expect(heavy.hp).toBe(ENEMY_TYPES.heavy.hp - 1);
    expect(heavy.flash).toBeGreaterThan(0);
    expect(game.score).toBe(0);
    for (let i = 1; i < ENEMY_TYPES.heavy.hp; i++) game.shots.push({ x: 0, y: 2 + i * 0.01, vx: 0, vy: RULES.shotSpeed, kind: 'twin' });
    stepGame(game, {}, 1 / 60);
    expect(game.enemies).toHaveLength(0);
    expect(game.score).toBe(ENEMY_TYPES.heavy.points);
  });

  it('aimed shots and divers that leave by the sides are dropped', () => {
    const game = Object.assign(createGame(1), { waves: NEVER, nextShot: Infinity });
    game.enemyShots.push({ x: HALF_W - 0.1, y: 0, vx: ENEMY_SHOT_SPEED, vy: 0, kind: 'shot' });
    game.enemies.push({ ...spawn('diver', fixed(0.5)), x: -HALF_W, y: 0, vx: -7, vy: 0, diving: true });
    for (let i = 0; i < 60; i++) stepGame(game, {}, 1 / 60);
    expect(game.enemyShots).toHaveLength(0);
    expect(game.enemies).toHaveLength(0);
  });
});
