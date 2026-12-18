import { describe, it, expect } from 'vitest';
import { createGame, FIELD, makeRandom, RULES, stepGame } from '@/components/SkyRaid/engine';
import { enemyFire, ENEMY_SHOT_SPEED, ENEMY_TYPES, makeEnemy, moveEnemy, pickType } from '@/components/SkyRaid/enemies';

const HALF_W = FIELD.width / 2;
const HALF_H = FIELD.height / 2;
const fixed = (value) => () => value; // a "random" that always returns value
const move = (enemy, player, seconds) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) moveEnemy(enemy, player, 1 / 60);
  return enemy;
};
const player = { x: 0, y: RULES.playerY };

describe('Sky Raid enemies', () => {
  it('picks among the types it is given, each as often as its weight', () => {
    const random = makeRandom(5);
    const picks = Array.from({ length: 2000 }, () => pickType(['dart', 'heavy'], random));
    expect(new Set(picks)).toEqual(new Set(['dart', 'heavy']));
    const darts = picks.filter((t) => t === 'dart').length;
    const share = ENEMY_TYPES.dart.weight / (ENEMY_TYPES.dart.weight + ENEMY_TYPES.heavy.weight);
    expect(darts / picks.length).toBeCloseTo(share, 1);
    expect(pickType(['weaver'], random)).toBe('weaver');
  });

  it('a new enemy starts just above the field, inside it from side to side', () => {
    for (const type of Object.keys(ENEMY_TYPES)) {
      for (const r of [0, 0.999]) {
        const enemy = makeEnemy(type, fixed(r), HALF_W, HALF_H);
        expect(enemy.y).toBeGreaterThan(HALF_H);
        expect(Math.abs(enemy.x) + ENEMY_TYPES[type].radius).toBeLessThanOrEqual(HALF_W);
        expect(enemy.vy).toBeLessThan(0);
        expect(enemy.hp).toBe(ENEMY_TYPES[type].hp);
      }
    }
  });

  it('a dart flies straight down', () => {
    const enemy = move(makeEnemy('dart', fixed(0.5), HALF_W, HALF_H), player, 1);
    expect(enemy.x).toBeCloseTo(0, 6);
    expect(enemy.y).toBeLessThan(HALF_H);
  });

  it('a weaver swings from side to side, its whole swing on the field', () => {
    const enemy = makeEnemy('weaver', fixed(0.999), HALF_W, HALF_H); // as far right as it starts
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
    const enemy = makeEnemy('diver', fixed(0.5), HALF_W, HALF_H);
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
    const enemy = makeEnemy('diver', fixed(0.5), HALF_W, HALF_H);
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
    const dart = { ...makeEnemy('dart', random, HALF_W, HALF_H), x: -2, y: 3, fireIn: 0.01 };
    const shot = enemyFire(dart, { x: 4, y: RULES.playerY }, 1 / 60, random, HALF_H);
    expect(shot).toMatchObject({ vx: 0, vy: -ENEMY_SHOT_SPEED });
    expect(dart.fireIn).toBeGreaterThan(0); // and waits for the next one

    const heavy = { ...makeEnemy('heavy', random, HALF_W, HALF_H), x: -2, y: 3, fireIn: 0.01 };
    const aimed = enemyFire(heavy, { x: 4, y: RULES.playerY }, 1 / 60, random, HALF_H);
    expect(aimed.vx).toBeGreaterThan(0);
    expect(Math.hypot(aimed.vx, aimed.vy)).toBeCloseTo(ENEMY_SHOT_SPEED, 6);
    // On its line: the shot's direction points at the player.
    expect(aimed.vy / aimed.vx).toBeCloseTo((RULES.playerY - aimed.y) / (4 - aimed.x), 6);

    const diver = { ...makeEnemy('diver', random, HALF_W, HALF_H), y: 3 };
    expect(enemyFire(diver, player, 10, random, HALF_H)).toBeNull();
  });

  it('nobody fires before coming onto the field', () => {
    const random = makeRandom(2);
    const dart = { ...makeEnemy('dart', random, HALF_W, HALF_H), fireIn: 0 };
    expect(enemyFire(dart, player, 1 / 60, random, HALF_H)).toBeNull();
  });

  it('a heavy takes several hits, flashing at each, and scores its points when it goes down', () => {
    const game = Object.assign(createGame(1), { nextSpawn: Infinity, nextShot: Infinity });
    const heavy = { ...makeEnemy('heavy', fixed(0.5), HALF_W, HALF_H), y: 3, vy: 0, fireIn: Infinity };
    game.enemies.push(heavy);
    game.shots.push({ x: 0, y: 2, vx: 0 });
    stepGame(game, {}, 1 / 60);
    expect(heavy.hp).toBe(ENEMY_TYPES.heavy.hp - 1);
    expect(heavy.flash).toBeGreaterThan(0);
    expect(game.score).toBe(0);
    for (let i = 1; i < ENEMY_TYPES.heavy.hp; i++) game.shots.push({ x: 0, y: 2 + i * 0.01, vx: 0 });
    stepGame(game, {}, 1 / 60);
    expect(game.enemies).toHaveLength(0);
    expect(game.score).toBe(ENEMY_TYPES.heavy.points);
  });

  it('aimed shots and divers that leave by the sides are dropped', () => {
    const game = Object.assign(createGame(1), { nextSpawn: Infinity, nextShot: Infinity });
    game.enemyShots.push({ x: HALF_W - 0.1, y: 0, vx: ENEMY_SHOT_SPEED, vy: 0, kind: 'shot' });
    game.enemies.push({ ...makeEnemy('diver', fixed(0.5), HALF_W, HALF_H), x: -HALF_W, y: 0, vx: -7, vy: 0, diving: true });
    for (let i = 0; i < 60; i++) stepGame(game, {}, 1 / 60);
    expect(game.enemyShots).toHaveLength(0);
    expect(game.enemies).toHaveLength(0);
  });
});
