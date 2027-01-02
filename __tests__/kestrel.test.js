import { describe, expect, it } from 'vitest';
import { bossArrives, boss, createGame, stepGame } from '@/components/Kestrel/engine';
import { ENEMIES, enemyAt } from '@/components/Kestrel/enemies';
import { BOMB, PLAYER } from '@/components/Kestrel/firing';
import { MISSIONS, shoreAt } from '@/components/Kestrel/missions';
import { newPilot } from '@/components/Kestrel/pilot';
import { FULL } from '@/components/Kestrel/shield';

const DT = 1 / 60;
const fly = (game, seconds, input = {}) => {
  for (let i = 0; i < seconds * 60; i++) stepGame(game, input, DT);
};
// A game with nothing coming, for what each test puts in it.
const empty = (pilot = {}) => {
  const game = createGame(1, { ...newPilot(), extra: 0, ...pilot });
  game.mission = { shore: 1e6, waves: [{ at: Infinity }] };
  return game;
};
// An enemy that stays put and doesn't fire.
const target = (game, type, x, y, change = {}) => {
  const enemy = { ...enemyAt(type, () => 0.5, x, y, 0), fireIn: ENEMIES[type].guns.map(() => Infinity), ...change };
  game.enemies.push(enemy);
  return enemy;
};
const shotAt = (game, kind) => game.enemyShots.push({ x: game.player.x, y: game.player.y, vx: 0, vy: 0, kind });

describe('Kestrel engine', () => {
  it('fires only while the trigger is held', () => {
    const game = empty();
    fly(game, 0.5);
    expect(game.shots).toHaveLength(0);
    fly(game, 0.5, { fire: true });
    expect(game.shots.length).toBeGreaterThan(8);
    expect(new Set(game.shots.map((shot) => shot.kind))).toEqual(new Set(['guns']));
  });

  it('the always-on weapons fire along with the one selected, and only that one', () => {
    const game = empty({ weapons: ['micro', 'interceptor', 'striker'], selected: 'striker' });
    fly(game, 0.5, { fire: true });
    expect(new Set(game.shots.map((shot) => shot.kind))).toEqual(new Set(['guns', 'micro', 'striker']));
  });

  it('a missile made for planes flies over what is on the ground', () => {
    const game = empty();
    const tank = target(game, 'tank', 0, 0);
    game.shots.push({ x: 0, y: -0.5, vx: 0, vy: 15, kind: 'interceptor' });
    fly(game, 0.2);
    expect(tank.hp).toBe(ENEMIES.tank.hp);
    expect(game.shots).toHaveLength(1);
    game.shots[0] = { x: 0, y: tank.y, vx: 0, vy: 12, kind: 'striker' };
    fly(game, 0.05);
    expect(tank.down).toBe(true);
    expect(game.earned).toBe(ENEMIES.tank.pay);
  });

  it('the turret aims on its own at the nearest thing it can hit', () => {
    const game = empty({ weapons: ['tracker'], selected: 'tracker' });
    fly(game, 0.1, { fire: true });
    expect(game.shots.some((shot) => shot.kind === 'tracker')).toBe(false); // nothing to aim at
    const scout = target(game, 'scout', 3, -5);
    target(game, 'silo', -1, -5); // nearer, but a building
    fly(game, 0.4, { fire: true });
    expect(scout.down).toBe(true);
  });

  it('the ray goes through everything above the plane', () => {
    const game = empty({ weapons: ['beam'], selected: 'beam' });
    const inLine = [target(game, 'bomber', 0, 0), target(game, 'bomber', 0, 4)];
    const aside = target(game, 'bomber', 3, 2);
    fly(game, 0.25, { fire: true });
    for (const enemy of inLine) expect(enemy.hp).toBeLessThan(ENEMIES.bomber.hp - 15);
    expect(aside.hp).toBe(ENEMIES.bomber.hp);
  });

  it('select changes weapon', () => {
    const game = empty({ weapons: ['interceptor', 'striker'], selected: 'interceptor' });
    stepGame(game, { select: 1 }, DT);
    expect(game.selected).toBe('striker');
    expect(game.events).toContainEqual({ type: 'select' });
  });

  it('a bomb hits everything in sight and wipes out the shots, one every few seconds', () => {
    const game = empty({ bombs: 2 });
    const hangar = target(game, 'hangar', 3, 3, { hp: BOMB.damage + 10 });
    target(game, 'scout', -3, 2);
    game.enemyShots.push({ x: 2, y: 2, vx: 0, vy: 0, kind: 'shot' });
    stepGame(game, { bomb: true }, DT);
    expect(game.enemies).toEqual([hangar]);
    expect(hangar.hp).toBe(10);
    expect(game.enemyShots).toHaveLength(0);
    stepGame(game, { bomb: true }, DT);
    expect(game.bombs).toBe(1); // not yet
    fly(game, BOMB.every);
    stepGame(game, { bomb: true }, DT);
    expect(game.bombs).toBe(0);
  });

  it('the shield comes back slowly, and only while the guns are quiet', () => {
    const game = empty({ energy: 50 });
    fly(game, 5, { fire: true });
    expect(game.energy).toBe(50);
    fly(game, 5);
    expect(game.energy).toBeGreaterThan(54);
    expect(game.energy).toBeLessThan(60);
    fly(game, 60);
    expect(game.energy).toBe(FULL);
  });

  it('every hit counts: there is no safe moment after one', () => {
    const game = empty();
    shotAt(game, 'shot');
    stepGame(game, {}, DT);
    shotAt(game, 'missile');
    stepGame(game, {}, DT);
    expect(game.energy).toBe(FULL - 15);
  });

  it('flying into a plane costs both; what is on the ground passes underneath', () => {
    const game = empty();
    target(game, 'hangar', 0, PLAYER.y);
    fly(game, 0.2);
    expect(game.energy).toBe(FULL);
    target(game, 'scout', 0, PLAYER.y);
    fly(game, 0.1);
    expect(game.energy).toBe(FULL - ENEMIES.scout.ram);
    expect(game.earned).toBe(ENEMIES.scout.pay);
  });

  it('it goes on for a moment after the plane goes down, then it is over', () => {
    const game = empty({ energy: 3 });
    shotAt(game, 'shot');
    stepGame(game, {}, DT);
    expect(game).toMatchObject({ stage: 'down', over: false });
    fly(game, 3);
    expect(game).toMatchObject({ over: true, won: false });
  });

  it('beating the boss completes the mission', () => {
    const game = empty();
    bossArrives(game);
    fly(game, 6);
    expect(boss(game).y).toBeCloseTo(ENEMIES.boss.hovers);
    game.enemyShots.push({ x: 0, y: 0, vx: 0, vy: 0, kind: 'shot' });
    boss(game).hp = 1;
    boss(game).x = 0;
    game.shots.push({ x: 0, y: ENEMIES.boss.hovers, vx: 0, vy: 0, kind: 'guns' });
    stepGame(game, {}, DT);
    expect(game).toMatchObject({ stage: 'won', over: false });
    expect(game.enemyShots).toHaveLength(0);
    fly(game, 5);
    expect(game).toMatchObject({ over: true, won: true, earned: ENEMIES.boss.pay });
  });

  it('the same seed plays the same game', () => {
    const [a, b] = [7, 7].map((seed) => {
      const game = createGame(seed, newPilot());
      fly(game, 40, { fire: true, x: 0.2 });
      return JSON.stringify(game);
    });
    expect(a).toBe(b);
  });
});

describe('Kestrel missions', () => {
  it.each(MISSIONS.map((mission, i) => [i + 1, mission]))('mission %i keeps boats at sea and everything else on land', (_, mission) => {
    for (const { type, at, y } of mission.waves) {
      if (ENEMIES[type].surface === 'air') continue;
      expect(y > shoreAt(mission, at) ? 'land' : 'sea', `${type} at ${at} s`).toBe(type === 'boat' ? 'sea' : 'land');
    }
  });

  it('nobody but the boss waits around: the boss always gets to come', () => {
    const game = createGame(3, { ...newPilot() });
    for (let i = 0; i < 150 * 60 && !boss(game); i++) {
      game.energy = FULL;
      stepGame(game, {}, DT);
    }
    expect(boss(game)).not.toBeNull();
    expect(game.nextWave).toBe(MISSIONS[0].waves.length);
  });
});
