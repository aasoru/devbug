import { describe, it, expect } from 'vitest';
import { bossArrives, createGame, BASE_PLANE, RULES, stepGame } from '@/components/SkyRaid/engine';
import { enemyAt, ENEMY_TYPES, moveEnemy } from '@/components/SkyRaid/enemies';
import { HALF_H } from '@/components/shooter/field';
import { homeIn, WEAPONS } from '@/components/SkyRaid/weapons';

const NEVER = [{ at: Infinity }];
const armed = (weapon) => Object.assign(createGame(1, { plane: { ...BASE_PLANE, weapon } }), { waves: NEVER, health: 1e9 });
const still = (x, y, more) => ({ type: 'dart', x, y, vx: 0, vy: 0, age: 0, hp: 1e6, flash: 0, fireIn: Infinity, path: null, ...more });
const shotAt = (x, y) => ({ x, y, vx: 0, vy: RULES.shotSpeed, kind: 'homing' });
const volleysIn = (game, seconds) => {
  let volleys = 0;
  for (let i = 0; i < seconds * 60; i++) {
    stepGame(game, { fire: true }, 1 / 60);
    volleys += game.events.filter((e) => e.type === 'shot').length;
  }
  return volleys;
};

describe('Sky Raid weapons', () => {
  it('the guns fire the weapon fitted, homing shots more slowly', () => {
    const [twin, homing] = [armed('twin'), armed('homing')];
    expect(volleysIn(homing, 10) / volleysIn(twin, 10)).toBeCloseTo(WEAPONS.homing.rate, 1);
    expect(new Set(twin.shots.map((s) => s.kind))).toEqual(new Set(['twin']));
    expect(new Set(homing.shots.map((s) => s.kind))).toEqual(new Set(['homing']));
  });

  it('a piercing bolt goes through every ship in its way, hitting each of them once, and harder', () => {
    const game = armed('piercing');
    const line = [1, 2.4, 3.8].map((y) => still(0, y));
    game.enemies.push(...line);
    game.nextShot = Infinity;
    game.shots.push({ x: 0, y: -1, vx: 0, vy: RULES.shotSpeed, kind: 'piercing', struck: [] });
    for (let i = 0; i < 60; i++) stepGame(game, {}, 1 / 60);
    for (const ship of line) expect(1e6 - ship.hp).toBe(WEAPONS.piercing.hits);
    // A twin shot stops at the first.
    const plain = armed('twin');
    const pair = [1, 2.4].map((y) => still(0, y));
    plain.enemies.push(...pair);
    plain.nextShot = Infinity;
    plain.shots.push({ x: 0, y: -1, vx: 0, vy: RULES.shotSpeed, kind: 'twin' });
    for (let i = 0; i < 60; i++) stepGame(plain, {}, 1 / 60);
    expect(pair.map((ship) => 1e6 - ship.hp)).toEqual([1, 0]);
  });

  const missileAt = (game, x, y) => {
    const missile = { x, y, vx: 0, vy: 0, kind: 'missiles', struck: [] };
    game.shots.push(missile);
    return missile;
  };

  it('a missile bursts where it strikes: every ship around is hit once, no further, and it goes', () => {
    const game = armed('missiles');
    const { hits, blast } = WEAPONS.missiles;
    const [struck, beside, far] = [still(0, 1), still(1.5, 1), still(3, 1)];
    game.enemies.push(beside, struck, far);
    missileAt(game, 0, 0.6);
    stepGame(game, {}, 1 / 60);
    expect([struck, beside, far].map((ship) => 1e6 - ship.hp)).toEqual([hits, blast.hits, 0]);
    expect(game.shots).toEqual([]);
    expect(game.blasts.map((b) => b.kind)).toEqual(['burst']);
  });

  it('ships downed by the same blast each score once, whatever their order, though another missile lands with it', () => {
    for (const xs of [[0, 0.9, -0.9], [0.9, -0.9, 0]]) {
      const game = armed('missiles');
      game.enemies.push(...xs.map((x) => still(x, 1, { hp: 1 })));
      missileAt(game, 0, 0.6);
      missileAt(game, 0.1, 0.6);
      stepGame(game, {}, 1 / 60);
      expect(game.score).toBe(3 * ENEMY_TYPES.dart.points);
      expect(game.enemies).toEqual([]);
      expect(game.shots.length).toBe(1); // nothing left for the second: it flies on
    }
  });

  it('a missile that strikes a boss takes off only its own hits, and still bursts among its escort', () => {
    const game = armed('missiles');
    bossArrives(game, 'gunship');
    while (game.boss.entering) stepGame(game, {}, 1 / 60);
    const { boss } = game;
    const { hp } = boss;
    const escort = still(boss.x + 1, boss.y - 1);
    game.enemies.push(escort);
    game.enemyShots.length = 0;
    missileAt(game, boss.x, boss.y);
    stepGame(game, {}, 1 / 60);
    expect(hp - boss.hp).toBe(WEAPONS.missiles.hits);
    expect(1e6 - escort.hp).toBe(WEAPONS.missiles.blast.hits);
  });

  it('missiles fly slower, and spread fans them out at the same angle', () => {
    const angleAndSpeed = (weapon) => {
      const game = armed(weapon);
      game.power.spread = 10;
      stepGame(game, { fire: true }, 1 / 60);
      const side = game.shots.find((s) => s.vx > 0);
      return [Math.atan2(side.vx, side.vy), Math.hypot(side.vx, side.vy)];
    };
    const [[plainAngle, plainSpeed], [angle, speed]] = [angleAndSpeed('twin'), angleAndSpeed('missiles')];
    expect(angle).toBeCloseTo(plainAngle, 9);
    expect(speed / plainSpeed).toBeCloseTo(WEAPONS.missiles.speed, 9);
  });

  it('on a single ship no weapon beats the twin guns', () => {
    const { twin, ...others } = WEAPONS;
    for (const [name, { rate, hits }] of Object.entries(others)) expect(rate * hits, name).toBeLessThan(twin.rate * twin.hits);
  });

  it('a bolt stops at a boss, and takes no more off a turret than it had left', () => {
    const game = armed('piercing');
    bossArrives(game, 'fortress');
    while (game.boss.entering) stepGame(game, {}, 1 / 60);
    const [turret] = game.boss.turrets;
    turret.hp = 1;
    const { hp } = game.boss;
    const bolt = { x: game.boss.x + turret.dx, y: game.boss.y + turret.dy, vx: 0, vy: RULES.shotSpeed, kind: 'piercing', struck: [] };
    game.shots.push(bolt);
    stepGame(game, {}, 1 / 60);
    expect(bolt.spent).toBe(true);
    expect(turret.hp).toBe(0);
    expect(game.boss.hp).toBe(hp - 1);
  });

  it('a homing shot reaches an enemy off to the side; a twin one flies past', () => {
    const hits = (weapon) => {
      const game = armed(weapon);
      const dart = still(3, 3);
      game.enemies.push(dart);
      volleysIn(game, 3);
      return 1e6 - dart.hp;
    };
    expect(hits('twin')).toBe(0);
    expect(hits('homing')).toBeGreaterThan(5);
  });

  it('it goes for the nearest enemy ahead, keeps its speed and turns only so fast', () => {
    const shot = shotAt(0, 0);
    const game = { enemies: [still(-4, 6), still(2, 4)], boss: null };
    homeIn(shot, game, 1 / 60);
    expect(shot.vx).toBeGreaterThan(0); // the near one, on the right
    expect(Math.atan2(shot.vx, shot.vy)).toBeLessThan(0.11); // no more than a step's turn
    expect(Math.hypot(shot.vx, shot.vy)).toBeCloseTo(RULES.shotSpeed, 9);
  });

  it('it never turns back for what it has passed, nor for what is down or still off the field: it flies on', () => {
    const shot = shotAt(0, 0);
    homeIn(shot, { enemies: [still(1, -1), still(1, 3, { down: true }), still(1, HALF_H + 0.5), still(-6, 3)], boss: null }, 1 / 60);
    expect(shot).toMatchObject({ x: 0, vx: 0, vy: RULES.shotSpeed });
  });

  it('it follows a weaver through its swing', () => {
    const weaver = enemyAt('weaver', () => 0.5, 0, 5);
    const shot = shotAt(-2, -5);
    let closest = Infinity;
    while (shot.y < weaver.y) {
      moveEnemy(weaver, { x: 0, y: -5 }, 1 / 60);
      homeIn(shot, { enemies: [weaver], boss: null }, 1 / 60);
      closest = Math.min(closest, Math.hypot(shot.x - weaver.x, shot.y - weaver.y));
    }
    expect(closest).toBeLessThan(0.5);
  });

  it('it can bring down any boss, the fortress too: its turrets first, few shots wasted on the shield', () => {
    for (const kind of ['gunship', 'fortress']) {
      for (const x of [-4, 0, 4]) {
        const game = armed('homing');
        game.player.x = x;
        bossArrives(game, kind);
        let deflected = 0;
        let seconds = 0;
        while (game.boss && seconds < 120) {
          game.health = 1e9;
          game.enemyShots.length = 0;
          stepGame(game, { fire: true, target: { x, y: RULES.playerY } }, 1 / 60);
          deflected += game.events.filter((e) => e.type === 'deflected').length;
          seconds += 1 / 60;
        }
        expect(game.boss, `${kind} from ${x}`).toBeNull();
        expect(deflected, `${kind} from ${x}`).toBeLessThan(20);
      }
    }
  }, 20000);
});
