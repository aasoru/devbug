import { describe, it, expect } from 'vitest';
import { BOSS, bossRules, makeBoss, touchingBoss } from '@/components/SkyRaid/boss';
import { DAMAGE } from '@/components/SkyRaid/damage';
import { createGame, FIELD, RULES, stepGame } from '@/components/SkyRaid/engine';
import { LEVEL_LENGTH } from '@/components/SkyRaid/levels';

const run = (game, seconds, input = {}) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) stepGame(game, input, 1 / 60);
  return game;
};
// A game whose boss has just come in, the player safe out of the way (it must not end).
const withBoss = (level = 1) => {
  const game = Object.assign(createGame(3, { level }), { health: 1e6 });
  game.stageTime = LEVEL_LENGTH;
  stepGame(game, {}, 1 / 60);
  return game;
};
// The boss already at its place, nothing else on the field.
const settled = (level = 1) => {
  const game = withBoss(level);
  run(game, 4);
  game.enemies.length = 0;
  game.enemyShots.length = 0;
  return game;
};

describe('Sky Raid boss', () => {
  it('gets tougher each level, within limits', () => {
    for (let level = 2; level <= 20; level++) {
      const before = bossRules(level - 1);
      const now = bossRules(level);
      expect(now.hp).toBeGreaterThan(before.hp);
      expect(now.points).toBeGreaterThan(before.points);
      expect(now.fanShots).toBeGreaterThanOrEqual(before.fanShots);
      expect(now.fanEvery).toBeLessThanOrEqual(before.fanEvery);
      expect(now.aimedEvery).toBeLessThanOrEqual(before.aimedEvery);
      expect(now.sweep).toBeGreaterThanOrEqual(before.sweep);
    }
    expect(bossRules(100).fanShots).toBe(11); // a fan stays dodgeable
    expect(bossRules(100).fanEvery).toBe(1.3);
  });

  it('comes in after a minute of waves, and no more enemies come while it is on', () => {
    const game = Object.assign(createGame(3), { health: 1e6 });
    run(game, LEVEL_LENGTH - 0.1);
    expect(game.boss).toBeNull();
    const events = [];
    for (let i = 0; i < 12; i++) {
      stepGame(game, {}, 1 / 60);
      events.push(...game.events);
    }
    expect(game.stage).toBe('boss');
    expect(game.boss.level).toBe(1);
    expect(events).toContainEqual({ type: 'boss' });
    const before = new Set(game.enemies);
    run(game, 20);
    expect(game.enemies.filter((e) => !before.has(e))).toHaveLength(0);
  });

  it('comes down to the top of the field and stays there, sliding from side to side within it', () => {
    const game = withBoss();
    const xs = [];
    let lowest = Infinity;
    for (let i = 0; i < 30 * 60; i++) {
      stepGame(game, {}, 1 / 60);
      lowest = Math.min(lowest, game.boss.y);
      if (!game.boss.entering) xs.push(game.boss.x);
    }
    expect(lowest).toBe(BOSS.hoverY); // never lower
    expect(Math.max(...xs) + BOSS.rx).toBeLessThanOrEqual(FIELD.width / 2);
    expect(Math.min(...xs) - BOSS.rx).toBeGreaterThanOrEqual(-FIELD.width / 2);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(FIELD.width / 2); // it really crosses
  });

  it('holds its fire on the way down, then fires fans down the field and shots at the player', () => {
    const game = withBoss();
    game.player.x = 3; // off to one side: the aimed shot heads there
    while (game.boss.entering) {
      stepGame(game, {}, 1 / 60);
      expect(game.enemyShots.filter((s) => s.y > BOSS.hoverY - 2)).toHaveLength(0);
    }
    game.enemies.length = 0;
    game.enemyShots.length = 0;
    run(game, BOSS.firstFan + 0.05);
    const { fanShots } = bossRules(1);
    expect(game.enemyShots).toHaveLength(fanShots);
    expect(game.enemyShots.every((s) => s.vy < 0 && s.kind === 'shot')).toBe(true); // plain shots, all down the field…
    expect(new Set(game.enemyShots.map((s) => Math.round(s.vx * 100))).size).toBe(fanShots); // …each its own way
    game.enemyShots.length = 0;
    run(game, BOSS.firstAimed - BOSS.firstFan);
    const aimed = game.enemyShots.find((s) => Math.hypot(s.vx, s.vy) > BOSS.aimedSpeed - 0.01);
    expect(aimed.kind).toBe('missile');
    const toPlayer = Math.atan2(game.player.y - aimed.y, game.player.x - aimed.x);
    expect(Math.atan2(aimed.vy, aimed.vx)).toBeCloseTo(toPlayer, 0);
  });

  it('wears down hit by hit; a triple volley still makes one sound', () => {
    const game = settled();
    const { hp } = game.boss;
    for (const dx of [-0.5, 0, 0.5]) game.shots.push({ x: game.boss.x + dx, y: game.boss.y, vx: 0 });
    stepGame(game, {}, 1 / 60);
    expect(game.boss.hp).toBe(hp - 3);
    expect(game.events.filter((e) => e.type === 'armor')).toHaveLength(1);
    expect(game.boss.flash).toBeGreaterThan(0);
    // Its wings count: a shot near the tip hits, one past it doesn't.
    expect(touchingBoss(game.boss, { x: game.boss.x + BOSS.rx - 0.1, y: game.boss.y }, RULES.shotRadius)).toBe(true);
    expect(touchingBoss(game.boss, { x: game.boss.x + BOSS.rx + 0.3, y: game.boss.y }, RULES.shotRadius)).toBe(false);
  });

  it('down, it scores, blows up, leaves a power-up, and the next level starts', () => {
    const game = settled(2);
    const score = game.score;
    const { x, y } = game.boss;
    game.boss.hp = 1;
    game.shots.push({ x, y, vx: 0 });
    stepGame(game, {}, 1 / 60);
    expect(game.boss).toBeNull();
    expect(game.score).toBe(score + bossRules(2).points);
    expect(game.events).toContainEqual({ type: 'blast', kind: 'boss' });
    expect(game.blasts.some((b) => b.kind === 'boss')).toBe(true);
    expect(game.pickups).toHaveLength(1);
    expect(game.level).toBe(3);
    expect(game.stage).toBe('wave');
  });

  it('flying into it does damage, and the boss is none the worse', () => {
    const game = settled();
    const { health } = game;
    const { hp } = game.boss;
    Object.assign(game.player, { x: game.boss.x, y: game.boss.y - BOSS.ry - 0.2 });
    game.boss.aimedIn = game.boss.fanIn = Infinity; // only the ramming counts
    stepGame(game, {}, 1 / 60);
    expect(game.health).toBe(health - DAMAGE.bossRam);
    expect(game.boss.hp).toBe(hp);
  });

  it('a new boss starts above the field, at full life', () => {
    const boss = makeBoss(3, FIELD.height / 2);
    expect(boss.y - BOSS.ry).toBeGreaterThan(FIELD.height / 2);
    expect(boss.hp).toBe(bossRules(3).hp);
    expect(boss.entering).toBe(true);
  });
});
