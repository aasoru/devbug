import { describe, it, expect } from 'vitest';
import { blastLife, createGame, RULES, stepGame } from '@/components/SkyRaid/engine';
import { makeRandom } from '@/components/shooter/random';
import { FIELD } from '@/components/SkyRaid/field';
import { DAMAGE, MAX_HEALTH, RAM_HITS } from '@/components/SkyRaid/damage';
import { enemyAt, ENEMY_TYPES } from '@/components/SkyRaid/enemies';

// A wave that never comes: no enemies, and (the level never over) no boss.
const NEVER = [{ at: Infinity, type: 'dart', x: 0, speed: 0 }];

// Runs the game for `seconds` at 60 steps a second with the same input.
const run = (game, seconds, input = {}) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) stepGame(game, input, 1 / 60);
  return game;
};
// A game with nothing coming: no spawns, so a test only sees what it sets up.
const quietGame = () => Object.assign(createGame(1), { waves: NEVER });
// A dart standing still at x, y (it may fire if fireIn is given).
const dart = (x, y, fireIn = Infinity) => ({ ...enemyAt('dart', () => 0.5, 0, FIELD.height / 2), x, y, vy: 0, fireIn });
// The same, one hit from going down.
const lastLegs = (x, y) => ({ ...dart(x, y), hp: 1 });

describe('Sky Raid', () => {
  it('the same seed plays the same game', () => {
    const a = run(createGame(42), 20, { x: 0.3, fire: true });
    const b = run(createGame(42), 20, { x: 0.3, fire: true });
    expect(b.score).toBe(a.score);
    expect(b.enemies.map((e) => e.x)).toEqual(a.enemies.map((e) => e.x));
    expect(makeRandom(7)()).toBe(makeRandom(7)());
  });

  it('with the keys the player speeds up smoothly to full speed, no faster on diagonals', () => {
    // From the left edge and the bottom left corner: room to reach full speed before an edge.
    const left = -FIELD.width / 2 + RULES.playerRadius;
    const game = quietGame();
    game.player.x = left;
    stepGame(game, { x: 1 }, 1 / 60);
    expect(game.player.x).toBeGreaterThan(left); // it answers on the first frame…
    expect(game.player.x - left).toBeLessThan(RULES.playerSpeed / 60 / 2); // …but doesn't jump to full speed
    run(game, 0.5, { x: 1 });
    expect(game.player.vx).toBeCloseTo(RULES.playerSpeed, 1);
    const diagonal = quietGame();
    Object.assign(diagonal.player, { x: left, y: -FIELD.height / 2 + RULES.playerRadius });
    run(diagonal, 0.5, { x: 1, y: 1 });
    expect(Math.hypot(diagonal.player.vx, diagonal.player.vy)).toBeCloseTo(RULES.playerSpeed, 1);
  });

  it('letting go of the keys, it glides to a stop in a moment', () => {
    const game = quietGame();
    run(game, 0.3, { x: 1 });
    const x = game.player.x;
    stepGame(game, {}, 1 / 60);
    expect(game.player.x).toBeGreaterThan(x); // still gliding
    run(game, 0.5);
    expect(Math.abs(game.player.vx)).toBeLessThan(0.05);
  });

  it('it stays on the field, and leaves an edge at once', () => {
    const game = quietGame();
    run(game, 5, { x: -1, y: -1 });
    expect(game.player.x).toBeCloseTo(-FIELD.width / 2 + RULES.playerRadius, 6);
    expect(game.player.y).toBeCloseTo(-FIELD.height / 2 + RULES.playerRadius, 6);
    stepGame(game, { x: 1 }, 1 / 60); // no leftover push into the wall to cancel first
    expect(game.player.x).toBeGreaterThan(-FIELD.width / 2 + RULES.playerRadius);
  });

  it('with a pointer or a finger it flies to that point and settles on it, without overshooting', () => {
    const game = quietGame();
    const target = { x: 2, y: -3 };
    let furthest = -Infinity;
    for (let i = 0; i < 120; i++) {
      stepGame(game, { target }, 1 / 60);
      furthest = Math.max(furthest, game.player.x);
    }
    expect(game.player.x).toBeCloseTo(target.x, 2);
    expect(game.player.y).toBeCloseTo(target.y, 2);
    expect(furthest).toBeLessThan(target.x + 0.05);
  });

  it('a pointer off the field sends it to the nearest edge, where it settles', () => {
    const game = quietGame();
    run(game, 2, { target: { x: 20, y: RULES.playerY } }); // the mouse far to the right of the game
    expect(game.player.x).toBeCloseTo(FIELD.width / 2 - RULES.playerRadius, 2);
    expect(Math.abs(game.player.vx)).toBeLessThan(0.05);
  });

  it('held keys win over a pointer resting on the field', () => {
    const game = quietGame();
    run(game, 0.5, { x: -1, target: { x: 4, y: RULES.playerY } });
    expect(game.player.x).toBeLessThan(0);
  });

  it('it fires while firing (auto fire or held), and its shots leave the field', () => {
    const game = quietGame();
    run(game, 0.6, { fire: true }); // short enough that none has left the field yet
    expect(game.shots.length).toBeGreaterThanOrEqual(2 * (Math.floor(0.6 / RULES.shotEvery) + 1));
    // Two at a time, straight ahead, one from each gun either side of the plane.
    expect(new Set(game.shots.map((s) => s.x))).toEqual(new Set([-RULES.gunX, RULES.gunX]));
    expect(game.shots.every((s) => s.vx === 0)).toBe(true);
    run(game, 2); // not firing: the shots in the air fly off, no new ones
    expect(game.shots).toHaveLength(0);
  });

  it('not firing, the gun stays ready: the first press shoots at once, then at its pace', () => {
    const game = quietGame();
    run(game, 1);
    expect(game.shots).toHaveLength(0);
    stepGame(game, { fire: true }, 1 / 60);
    expect(game.shots).toHaveLength(2); // a volley: one shot from each gun
    run(game, RULES.shotEvery * 0.8, { fire: true }); // whole 1/60 s steps: well short of the next volley
    expect(game.shots).toHaveLength(2);
    run(game, RULES.shotEvery * 0.3, { fire: true });
    expect(game.shots).toHaveLength(4);
  });

  it('each step lists what happened in it, for the sound', () => {
    const types = (game) => game.events.map((e) => e.kind ?? e.type);
    const game = quietGame();
    stepGame(game, { fire: true }, 1 / 60);
    expect(game.events).toEqual([{ type: 'shot', kind: 'twin' }]); // the weapon that fired
    stepGame(game, {}, 1 / 60);
    expect(game.events).toEqual([]); // only the last step's

    const heavy = quietGame();
    heavy.enemies.push({ ...enemyAt('heavy', () => 0.5, 0, FIELD.height / 2), y: 2, vy: 0, fireIn: Infinity });
    heavy.shots.push({ x: 0, y: 1.6, vx: 0, vy: RULES.shotSpeed, kind: 'twin' });
    stepGame(heavy, {}, 1 / 60);
    expect(types(heavy)).toEqual(['armor']);

    const hit = quietGame();
    hit.enemyShots.push({ x: 0, y: RULES.playerY, vx: 0, vy: 0, kind: 'shot' });
    stepGame(hit, {}, 1 / 60);
    expect(types(hit)).toEqual(['hit']);

    const last = Object.assign(quietGame(), { health: 1 });
    last.enemies.push(dart(0, RULES.playerY));
    stepGame(last, {}, 1 / 60);
    expect(types(last)).toEqual(['dart', 'player']); // the dart it rammed, then the plane
  });

  it('each shot that hits an enemy wears it down, flashing; the last one downs it and scores', () => {
    const game = quietGame();
    game.nextShot = Infinity;
    const target = dart(0, 2);
    game.enemies.push(target);
    expect(target.hp).toBeGreaterThan(1); // more than one shot: a miss isn't a free kill
    for (let left = ENEMY_TYPES.dart.hp - 1; left > 0; left--) {
      game.shots.push({ x: 0, y: 1.8, vx: 0, vy: RULES.shotSpeed, kind: 'twin' });
      stepGame(game, {}, 1 / 60);
      expect(target.hp).toBe(left);
      expect(target.flash).toBeGreaterThan(0);
      expect(game.events).toContainEqual({ type: 'armor' });
      expect(game.score).toBe(0);
    }
    game.shots.push({ x: 0, y: 1.8, vx: 0, vy: RULES.shotSpeed, kind: 'twin' });
    run(game, 0.5);
    expect(game.enemies).toHaveLength(0);
    expect(game.score).toBe(ENEMY_TYPES.dart.points);
  });

  it('flying into an enemy hurts both: a small one goes down (and scores), a heavy takes a dent', () => {
    const small = quietGame();
    small.nextShot = Infinity;
    small.enemies.push(dart(0, RULES.playerY));
    expect(ENEMY_TYPES.dart.hp).toBeLessThanOrEqual(RAM_HITS);
    stepGame(small, {}, 1 / 60);
    expect(small.health).toBe(MAX_HEALTH - DAMAGE.ram);
    expect(small.enemies).toHaveLength(0);
    expect(small.score).toBe(ENEMY_TYPES.dart.points); // downed is downed, however

    const tough = quietGame();
    tough.nextShot = Infinity;
    const heavy = { ...enemyAt('heavy', () => 0.5, 0, FIELD.height / 2), x: 0, y: RULES.playerY, vy: 0, fireIn: Infinity };
    tough.enemies.push(heavy);
    stepGame(tough, {}, 1 / 60);
    expect(tough.health).toBe(MAX_HEALTH - DAMAGE.ram);
    expect(heavy.hp).toBe(ENEMY_TYPES.heavy.hp - RAM_HITS);
    expect(heavy.flash).toBeGreaterThan(0);
    expect(tough.enemies).toEqual([heavy]);
    expect(tough.score).toBe(0);
    stepGame(tough, {}, 1 / 60); // still touching, but the plane is safe for a moment: no second ram
    expect(heavy.hp).toBe(ENEMY_TYPES.heavy.hp - RAM_HITS);
  });

  it('enemies come in from the top and fire downwards', () => {
    const early = run(createGame(3), 5);
    expect(early.enemies.length).toBeGreaterThan(0);
    expect(early.enemies.every((e) => e.y > -FIELD.height / 2)).toBe(true);
    const shooter = quietGame();
    shooter.nextShot = Infinity;
    shooter.enemies.push(dart(3, 5, 0.1));
    run(shooter, 0.3);
    expect(shooter.enemyShots).toHaveLength(1);
    expect(shooter.enemyShots[0].y).toBeLessThan(5);
  });

  it('a hit takes its damage from health, then the player is safe for a moment', () => {
    const game = quietGame();
    game.nextShot = Infinity;
    game.enemyShots.push({ x: 0, y: RULES.playerY + 0.3, vx: 0, vy: -6, kind: 'shot' }, { x: 0, y: RULES.playerY + 0.5, vx: 0, vy: -6, kind: 'shot' });
    stepGame(game, {}, 1 / 60);
    expect(game.health).toBe(MAX_HEALTH - DAMAGE.shot);
    expect(game.invulnerable).toBeGreaterThan(0);
    run(game, 0.2); // the second shot passes through while safe
    expect(game.health).toBe(MAX_HEALTH - DAMAGE.shot);
  });

  it('each attack does its own damage: a missile more than a shot, ramming more still', () => {
    const hitBy = (setUp) => {
      const game = quietGame();
      game.nextShot = Infinity;
      setUp(game);
      stepGame(game, {}, 1 / 60);
      return MAX_HEALTH - game.health;
    };
    const shot = hitBy((g) => g.enemyShots.push({ x: 0, y: RULES.playerY, vx: 0, vy: 0, kind: 'shot' }));
    const missile = hitBy((g) => g.enemyShots.push({ x: 0, y: RULES.playerY, vx: 0, vy: 0, kind: 'missile' }));
    const ram = hitBy((g) => g.enemies.push(dart(0, RULES.playerY)));
    expect([shot, missile, ram]).toEqual([DAMAGE.shot, DAMAGE.missile, DAMAGE.ram]);
    expect(shot).toBeLessThan(missile);
    expect(missile).toBeLessThan(ram);
    // Hit by several things at once, the worst one counts, not the sum.
    const both = hitBy((g) => {
      g.enemyShots.push({ x: 0, y: RULES.playerY, vx: 0, vy: 0, kind: 'missile' });
      g.enemies.push(dart(0, RULES.playerY));
    });
    expect(both).toBe(DAMAGE.ram);
  });

  it('a heavy fires missiles; a dart, plain shots', () => {
    const game = quietGame();
    game.nextShot = Infinity;
    game.enemies.push(dart(3, 5, 0.1), { ...enemyAt('heavy', () => 0.5, 0, FIELD.height / 2), x: -3, y: 5, vy: 0, fireIn: 0.1 });
    run(game, 0.3);
    expect(game.enemyShots.map((s) => s.kind).sort()).toEqual(['missile', 'shot']);
  });

  it('ramming an enemy also does damage, and the enemy goes', () => {
    const game = quietGame();
    game.nextShot = Infinity;
    game.enemies.push(dart(0, RULES.playerY));
    stepGame(game, {}, 1 / 60);
    expect(game.health).toBe(MAX_HEALTH - DAMAGE.ram);
    expect(game.enemies).toHaveLength(0);
  });

  it('a hit keeps the player safe for 2 s, no more', () => {
    const game = quietGame();
    game.nextShot = Infinity;
    game.enemyShots.push({ x: 0, y: RULES.playerY, vx: 0, vy: 0, kind: 'shot' });
    stepGame(game, {}, 1 / 60);
    run(game, 1.9);
    expect(game.invulnerable).toBeGreaterThan(0);
    run(game, 0.2);
    expect(game.invulnerable).toBe(0);
  });

  it('an enemy that goes down blows up where it was, and the blast fades away', () => {
    const game = quietGame();
    game.nextShot = Infinity;
    game.enemies.push(lastLegs(1, 2));
    game.shots.push({ x: 1, y: 1.8, vx: 0, vy: RULES.shotSpeed, kind: 'twin' });
    stepGame(game, {}, 1 / 60);
    expect(game.blasts).toEqual([{ x: 1, y: 2, kind: 'dart', age: 0 }]);
    run(game, blastLife('dart'));
    expect(game.blasts).toHaveLength(0);
    const rammed = quietGame();
    rammed.nextShot = Infinity;
    rammed.enemies.push(dart(0, RULES.playerY));
    stepGame(rammed, {}, 1 / 60);
    expect(rammed.blasts.map((b) => b.kind)).toEqual(['dart']);
  });

  it('at no health the plane goes down: it blows up, the game plays on a moment, then ends', () => {
    const game = quietGame();
    game.nextShot = Infinity;
    game.health = DAMAGE.shot - 1;
    game.enemyShots.push({ x: 0, y: RULES.playerY, vx: 0, vy: -6, kind: 'shot' });
    stepGame(game, {}, 1 / 60);
    expect(game.health).toBe(0); // never below
    expect(game.over).toBe(false);
    expect(game.blasts.map((b) => b.kind)).toEqual(['player']);
    game.enemies.push(dart(3, 4));
    game.enemies[0].vy = -2;
    run(game, RULES.wreckFor / 2, { x: 1 });
    expect(game.player.x).toBe(0); // down: it no longer flies…
    expect(game.shots).toHaveLength(0); // …nor fires
    expect(game.enemies[0].y).toBeLessThan(4); // while the rest plays on
    run(game, RULES.wreckFor / 2 + 0.05);
    expect(game.over).toBe(true);
    const time = game.time;
    run(game, 1, { x: 1 });
    expect(game.time).toBe(time);
    expect(game.player.x).toBe(0);
  });

  it('a long frame is cut short, so nothing jumps through anything', () => {
    const game = quietGame();
    game.nextShot = Infinity;
    game.enemies.push(lastLegs(0, 2));
    game.shots.push({ x: 0, y: 0.5, vx: 0, vy: RULES.shotSpeed, kind: 'twin' });
    for (let i = 0; i < 10; i++) stepGame(game, {}, 2); // e.g. back from a background tab
    expect(game.score).toBe(ENEMY_TYPES.dart.points);
    expect(game.time).toBeCloseTo(10 * RULES.maxStep, 6);
  });
});
