import { describe, it, expect } from 'vitest';
import { createGame, RULES, stepGame } from '@/components/SkyRaid/engine';
import { FIELD, HALF_H, HALF_W } from '@/components/SkyRaid/field';
import { cruise, enemyAt, ENEMY_TYPES, moveEnemy, sideMargin } from '@/components/SkyRaid/enemies';
import { makePath, pathPoint, PATHS } from '@/components/shooter/paths';
import { schedule } from '@/components/SkyRaid/waves';

const fixed = (value) => () => value;
const player = { x: 0, y: RULES.playerY };
const at = (path, distance) => pathPoint(path, distance, {});
const onPath = (type, path, speed = cruise(type)) => enemyAt(type, fixed(0.5), ...path.points[0], speed, path);
// Steps an enemy until it has left its path (at most `limit` s); → the seconds it took.
const ride = (enemy, limit = 30) => {
  let steps = 0;
  while (enemy.path && steps < limit * 60) {
    moveEnemy(enemy, player, 1 / 60);
    steps += 1;
  }
  return steps / 60;
};

describe('Sky Raid side entries', () => {
  it('every path starts off the field on its side, and one from the right is the mirror of one from the left', () => {
    expect(PATHS).toEqual(['hook', 'sweep', 'loop']);
    for (const kind of PATHS) {
      const left = makePath(kind, { from: 'left', x: -1 }, FIELD);
      const right = makePath(kind, { from: 'right', x: 1 }, FIELD);
      expect(left.points[0][0]).toBeLessThan(-HALF_W - 1);
      expect(left.points[0][1]).toBeLessThan(HALF_H);
      expect(right.points.map(([x, y]) => [-x, y])).toEqual(left.points.map(([x, y]) => [x + 0, y]));
      expect(right.length).toBeCloseTo(left.length, 9);
    }
  });

  it('a hook and a loop end flying down the field; a sweep dips to its lowest point and leaves by the other side', () => {
    const hook = makePath('hook', { from: 'left', x: 2 }, FIELD);
    expect(at(hook, hook.length).x).toBe(2);
    expect(at(hook, hook.length).dy).toBe(-1); // exactly down: it flies on that way

    const loop = makePath('loop', { from: 'right', x: 1 }, FIELD); // round its centre at x 1, out by its left side
    const end = at(loop, loop.length);
    expect(end.x).toBeCloseTo(1 - 1.6, 9);
    expect(end.dy).toBe(-1);

    const sweep = makePath('sweep', { from: 'left', low: 2 }, FIELD);
    expect(Math.min(...sweep.points.map(([, y]) => y))).toBeCloseTo(2, 2);
    expect(sweep.points.at(-1)[0]).toBeGreaterThan(HALF_W + 1);
  });

  it('a point along a path is that far along it, in a straight line between its samples', () => {
    const path = makePath('loop', { x: 0 }, FIELD);
    expect(at(path, 0)).toMatchObject({ x: path.points[0][0], y: path.points[0][1], dx: 1, dy: 0 });
    expect(at(path, -1)).toEqual(at(path, 0));
    expect(at(path, path.length + 5)).toEqual(at(path, path.length));
    let previous = at(path, 0);
    for (let d = 0.1; d < path.length; d += 0.1) {
      const point = at(path, d);
      expect(Math.hypot(point.x - previous.x, point.y - previous.y)).toBeLessThanOrEqual(0.1 + 1e-9); // never a jump
      expect(Math.hypot(point.dx, point.dy)).toBeCloseTo(1, 9);
      previous = point;
    }
  });

  it('a side wave sends its ships one behind another on one path, from its start, at the leader’s speed', () => {
    const ships = schedule([{ at: 3, path: 'hook', from: 'right', type: 'dart', count: 3, x: 1, gap: 1.5 }]);
    const speed = cruise('dart');
    expect(ships.map((ship) => ship.at)).toEqual([3, 3 + 1.5 / speed, 3 + 3 / speed]);
    expect(new Set(ships.map((ship) => ship.path)).size).toBe(1);
    const [x, y] = ships[0].path.points[0];
    for (const ship of ships) expect(ship).toMatchObject({ type: 'dart', x, y, speed });
    const [top] = schedule([{ at: 0, formation: 'line', type: 'dart', count: 1 }]);
    expect(top.path).toBeNull();
  });

  it('a ship on a path keeps its speed along it, pointing the way it goes, and leaves it at the end', () => {
    const path = makePath('loop', { x: 0 }, FIELD);
    const dart = onPath('dart', path);
    expect(dart.vx).toBeCloseTo(cruise('dart'), 9); // in from the left: heading right
    const took = ride(dart);
    expect(took).toBeCloseTo(path.length / cruise('dart'), 1);
    expect(dart.path).toBeNull();
    expect(dart.x).toBeCloseTo(1.6, 6);
    // Then it flies its own way: a dart straight down.
    const x = dart.x;
    moveEnemy(dart, player, 0.5);
    expect(dart.x).toBeCloseTo(x, 2);
    expect(dart.vy).toBeLessThan(0);
  });

  it('a weaver swings to either side of its path from the start, and goes on swinging after it without a jerk', () => {
    const hook = makePath('hook', { from: 'left', x: -1 }, FIELD);
    for (const path of [hook, makePath('loop', { from: 'right', x: 1 }, FIELD)]) {
      const weaver = onPath('weaver', path);
      let furthest = 0;
      while (weaver.y > -HALF_H) {
        const before = { ...weaver };
        moveEnemy(weaver, player, 1 / 60);
        // Never faster than its flight and its swing together, with some room for the turn: no jump.
        expect(Math.hypot(weaver.x - before.x, weaver.y - before.y) * 60).toBeLessThan(6);
        if (weaver.path) {
          const { x, y } = at(path, weaver.along);
          furthest = Math.max(furthest, Math.hypot(weaver.x - x, weaver.y - y));
        }
      }
      expect(furthest).toBeCloseTo(sideMargin('weaver') - ENEMY_TYPES.weaver.radius, 1); // its whole swing
    }
    const weaver = onPath('weaver', hook);
    ride(weaver);
    expect(weaver.centre).toBeCloseTo(-1, 6);
    expect(weaver.vy).toBeCloseTo(-cruise('weaver'), 6);
  });

  it('at the end of its path a diver starts chasing', () => {
    const diver = onPath('diver', makePath('hook', { from: 'right', x: 2 }, FIELD));
    ride(diver);
    expect(diver.diving).toBe(false);
    moveEnemy(diver, { x: -4, y: RULES.playerY }, 1 / 60);
    expect(diver.diving).toBe(true);
    expect(diver.vx).toBeLessThan(0); // off after the plane, to its left
  });

  it('in a game, a ship coming in from the side isn’t taken off the field nor fires before it’s over it', () => {
    const path = makePath('sweep', { from: 'left' }, FIELD);
    const game = Object.assign(createGame(3), { waves: [{ at: 0, type: 'dart', x: path.points[0][0], y: path.points[0][1], speed: cruise('dart'), path }], health: 1e9 });
    let seen = false;
    let fired = 0;
    for (let step = 0; step < 20 * 60; step++) {
      const before = new Set(game.enemyShots);
      stepGame(game, {}, 1 / 60);
      for (const shot of game.enemyShots) {
        if (before.has(shot)) continue;
        fired += 1;
        expect(Math.abs(shot.x)).toBeLessThan(HALF_W); // fired from over the field
      }
      const dart = game.enemies[0];
      if (!dart && seen) break;
      if (dart) seen = true; // (none yet: the level's lull)
    }
    expect(seen).toBe(true);
    expect(fired).toBeGreaterThan(0);
    expect(game.enemies).toHaveLength(0); // it crossed and left by the other side
  });
});
