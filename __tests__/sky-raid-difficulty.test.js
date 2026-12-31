import { describe, it, expect } from 'vitest';
import { bossRules } from '@/components/SkyRaid/boss';
import { interval, MISSILE_SPEED } from '@/components/SkyRaid/bossWeapons';
import { BASE, DEFAULT_DIFFICULTY, DIFFICULTIES } from '@/components/SkyRaid/difficulty';
import { createGame, RULES, startLevel, stepGame } from '@/components/SkyRaid/engine';
import { ENEMY_TYPES } from '@/components/SkyRaid/enemies';
import { LEVEL_COUNT, levelWaves } from '@/components/SkyRaid/levels';

const NAMES = Object.keys(DIFFICULTIES);
const NEVER = [{ at: Infinity }];
const empty = (difficulty) => Object.assign(createGame(1, { difficulty }), { waves: NEVER, nextShot: Infinity, health: 1e9 });

describe('Sky Raid difficulty', () => {
  it('goes from the base up, each harder than the one before; a new player starts at normal', () => {
    expect(NAMES).toEqual(['easy', 'normal', 'hard']);
    expect(DIFFICULTIES[BASE]).toEqual({ speed: 1, fire: 1 });
    expect(DEFAULT_DIFFICULTY).toBe('normal');
    for (let i = 1; i < NAMES.length; i++) {
      expect(DIFFICULTIES[NAMES[i]].speed).toBeGreaterThan(DIFFICULTIES[NAMES[i - 1]].speed);
      expect(DIFFICULTIES[NAMES[i]].fire).toBeGreaterThan(DIFFICULTIES[NAMES[i - 1]].fire);
    }
  });

  it('nothing outruns the plane, in any of them', () => {
    const fastest = Math.max(MISSILE_SPEED, ...Object.values(ENEMY_TYPES).map(({ speed }) => speed[1]));
    for (const name of NAMES) expect(fastest * DIFFICULTIES[name].speed, name).toBeLessThan(RULES.playerSpeed);
  });

  it('enemies and their shots move faster; the plane’s shots don’t', () => {
    const moved = (difficulty) => {
      const game = empty(difficulty);
      const dart = { type: 'dart', x: 3, y: 5, vx: 0, vy: -3, age: 0, hp: 3, flash: 0, fireIn: Infinity, path: null };
      const theirs = { x: -3, y: 5, vx: 0, vy: -6, kind: 'shot' };
      const mine = { x: -1, y: 0, vx: 0, vy: RULES.shotSpeed, kind: 'twin' };
      game.enemies.push(dart);
      game.enemyShots.push(theirs);
      game.shots.push(mine);
      stepGame(game, {}, 1 / 60);
      return { dart: 5 - dart.y, theirs: 5 - theirs.y, mine: mine.y };
    };
    const base = moved('easy');
    for (const name of NAMES) {
      expect(moved(name).dart).toBeCloseTo(base.dart * DIFFICULTIES[name].speed, 9);
      expect(moved(name).theirs).toBeCloseTo(base.theirs * DIFFICULTIES[name].speed, 9);
      expect(moved(name).mine).toBe(base.mine);
    }
  });

  it('every level sends the same ships, and a formation keeps its distances', () => {
    for (let level = 1; level <= LEVEL_COUNT; level++) {
      const count = (name) => levelWaves(level, name).map((ship) => ship.type).sort();
      for (const name of NAMES) expect(count(name)).toEqual(count(BASE));
    }
    // Level 1's second wave: a column of darts, one behind another.
    const apart = (name) => {
      const [first, second] = levelWaves(1, name).filter((ship) => ship.at >= 4);
      return (second.at - first.at) * first.speed * DIFFICULTIES[name].speed;
    };
    for (const name of NAMES) expect(apart(name)).toBeCloseTo(apart(BASE), 9);
    expect(levelWaves(1, 'hard').find((ship) => ship.at >= 4).at).toBe(4); // the waves still come when the script says
  });

  it('lasts the whole game, from level to level', () => {
    const game = createGame(1, { difficulty: 'hard' });
    expect(game.waves).toBe(levelWaves(1, 'hard'));
    startLevel(game, 2);
    expect(game.waves).toBe(levelWaves(2, 'hard'));
  });

  it('a boss rests less between attacks, but no attack is cut short nor starts again before it ends', () => {
    for (let level = 1; level <= LEVEL_COUNT; level++) {
      for (const gun of bossRules(level).guns) {
        const lasts = (gun.warn ?? 0) + (gun.lasts ?? 0) + (gun.burst ?? 0) * (gun.gap ?? 0);
        expect(interval(gun, 1)).toBeCloseTo(gun.every, 9);
        const hard = interval(gun, DIFFICULTIES.hard.fire);
        expect(hard, `level ${level}: ${gun.type}`).toBeGreaterThanOrEqual(lasts);
        if (gun.type === 'launch') expect(hard).toBe(gun.every); // no more ships, so no more credits
        else expect(hard).toBeLessThan(gun.every);
      }
    }
  });
});
