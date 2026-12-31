import { describe, it, expect } from 'vitest';
import { BASE_PLANE, createGame, nextLevel, stepGame } from '@/components/SkyRaid/engine';
import { LEVEL_COUNT } from '@/components/SkyRaid/levels';
import {
  bank, buy, creditsFor, fit, newProgress, planeFor, POINTS_PER_CREDIT, priceOf, readProgress, repairCost, REPAIR_PRICE, spend, UPGRADES,
} from '@/components/SkyRaid/progress';
import { WEAPONS } from '@/components/SkyRaid/weapons';

const NEVER = [{ at: Infinity, type: 'dart', x: 0, speed: 0 }]; // no enemies, no boss
const rich = (credits = 1e6) => ({ ...newProgress(), credits });
const volleysIn = (game, seconds) => {
  let volleys = 0;
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    stepGame(game, { fire: true }, 1 / 60);
    volleys += game.events.filter((e) => e.type === 'shot').length;
  }
  return volleys;
};

describe('Sky Raid progress', () => {
  it('a save from before there were weapons keeps everything and has the first one fitted', () => {
    expect(readProgress('{"credits":50,"reached":2,"upgrades":{"armor":1}}')).toMatchObject({ credits: 50, reached: 2, weapons: [], weapon: 'twin' });
  });

  it('a weapon is bought once and fitted; the ones owned are fitted for nothing', () => {
    const { price } = WEAPONS.homing;
    expect(fit(rich(price - 1), 'homing')).toBeNull();
    const bought = fit(rich(price + 5), 'homing');
    expect(bought).toMatchObject({ credits: 5, weapons: ['homing'], weapon: 'homing' });
    expect(planeFor(bought).weapon).toBe('homing');
    const back = fit(bought, 'twin');
    expect(back).toMatchObject({ credits: 5, weapons: ['homing'], weapon: 'twin' });
    expect(fit(back, 'homing')).toEqual(bought);
  });

  it('reads back what was saved, and starts over from anything broken', () => {
    expect(readProgress(null)).toEqual(newProgress());
    expect(readProgress('not json')).toEqual(newProgress());
    const saved = { credits: 1234, reached: 6, upgrades: { armor: 2, firepower: 1, shield: 1 }, weapons: ['homing'], weapon: 'homing' };
    expect(readProgress(JSON.stringify(saved))).toEqual(saved);
    const broken = { credits: -5, reached: LEVEL_COUNT + 1, upgrades: { armor: 9, firepower: 1.5, shield: 'yes', laser: 2 }, weapons: ['twin', 'toString', 7], weapon: 'homing' };
    expect(readProgress(JSON.stringify(broken))).toEqual(newProgress());
  });

  it('credits come with points, apart from them', () => {
    expect(creditsFor(0)).toBe(0);
    expect(creditsFor(POINTS_PER_CREDIT * 12 + 3)).toBe(12);
  });

  it('banks credits and the level reached, which never goes back nor past the last', () => {
    const progress = bank(newProgress(), 150, 4);
    expect(progress).toMatchObject({ credits: 150, reached: 4 });
    expect(bank(progress, 10, 2).reached).toBe(4);
    expect(bank(progress, 0, LEVEL_COUNT + 1).reached).toBe(LEVEL_COUNT);
    expect(bank(progress, 5)).toMatchObject({ credits: 155, reached: 4 }); // just credits (a lost game)
  });

  it('upgrades are bought step by step, each dearer, while there are credits for them', () => {
    let progress = rich();
    const [first, second] = UPGRADES.armor.prices;
    expect(priceOf(progress, 'armor')).toBe(first);
    progress = buy(progress, 'armor');
    expect(progress).toMatchObject({ credits: 1e6 - first, upgrades: { armor: 1 } });
    expect(priceOf(progress, 'armor')).toBe(second);
    for (const _ of UPGRADES.armor.prices.slice(1)) progress = buy(progress, 'armor');
    expect(priceOf(progress, 'armor')).toBeNull(); // all bought
    expect(buy(progress, 'armor')).toBeNull();
    expect(buy(rich(first - 1), 'armor')).toBeNull(); // too dear
    expect(buy(newProgress(), 'shield')).toBeNull();
  });

  it('spending and repairs: never more than there is; a repair costs by the health it gives back', () => {
    expect(spend(rich(100), 40).credits).toBe(60);
    expect(spend(rich(100), 101)).toBeNull();
    expect(repairCost(70, 100)).toBe(30 * REPAIR_PRICE);
    expect(repairCost(100, 100)).toBe(0);
  });

  it('the upgrades make the plane: more health, faster fire, a shield every level', () => {
    expect(planeFor(newProgress())).toEqual(BASE_PLANE);
    const plane = planeFor({ ...newProgress(), upgrades: { armor: 2, firepower: 3, shield: 1 } });
    expect(plane.maxHealth).toBe(BASE_PLANE.maxHealth + 2 * UPGRADES.armor.step);
    expect(plane.fireRate).toBeCloseTo(1 + 3 * UPGRADES.firepower.step, 9);
    expect(plane.shieldEachLevel).toBe(true);
  });

  it('an upgraded plane starts with more health, fires faster, and has its shield up every level', () => {
    const plane = planeFor({ ...newProgress(), upgrades: { armor: 1, firepower: 3, shield: 1 } });
    const game = Object.assign(createGame(1, { plane }), { waves: NEVER });
    expect(game.health).toBe(plane.maxHealth);
    expect(game.power.shield).toBe(true);
    const plain = Object.assign(createGame(1), { waves: NEVER });
    expect(volleysIn(game, 3) / volleysIn(plain, 3)).toBeCloseTo(plane.fireRate, 1);
    game.power.shield = false;
    nextLevel(game);
    expect(game.power.shield).toBe(true); // up again on the next level
  });

  it('a repair power-up mends up to the upgraded full bar', () => {
    const plane = planeFor({ ...newProgress(), upgrades: { armor: 2, firepower: 0, shield: 0 } });
    const game = Object.assign(createGame(1, { plane }), { waves: NEVER, health: plane.maxHealth - 10 });
    game.pickups.push({ x: game.player.x, y: game.player.y, kind: 'repair', age: 0 });
    stepGame(game, {}, 1 / 60);
    expect(game.health).toBe(plane.maxHealth);
  });
});
