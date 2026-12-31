import { describe, expect, it } from 'vitest';
import { buy, debrief, MAX_BOMBS, newPilot, priceOf, readPilot, saleValue, sell } from '@/components/Kestrel/pilot';
import { FULL, MAX_EXTRA } from '@/components/Kestrel/shield';

const rich = (change) => ({ ...newPilot(), credits: 10_000_000, ...change });

describe('Kestrel pilot', () => {
  it('buys a weapon once, and it comes selected if it can be', () => {
    const one = buy(rich(), 'interceptor');
    expect(one).toMatchObject({ credits: 10_000_000 - priceOf('interceptor'), weapons: ['interceptor'], selected: 'interceptor' });
    expect(buy(one, 'interceptor')).toBeNull();
    expect(buy(one, 'micro').selected).toBe('interceptor'); // it fires on its own
  });

  it('buys nothing it cannot pay for or carry', () => {
    expect(buy(newPilot(), 'energy')).toBeNull();
    expect(buy(rich(), 'energy')).toBeNull(); // full already
    expect(buy(rich({ bombs: MAX_BOMBS }), 'bomb')).toBeNull();
    expect(buy(rich({ extra: MAX_EXTRA * FULL - 1 }), 'extra')).toBeNull();
    expect(buy({ ...newPilot(), credits: priceOf('beam') - 1 }, 'beam')).toBeNull();
  });

  it('energy comes in packs, never over the top', () => {
    expect(buy(rich({ energy: 50 }), 'energy').energy).toBe(75);
    expect(buy(rich({ energy: 90 }), 'energy').energy).toBe(FULL);
  });

  it('sells at half price, whole things only', () => {
    const armed = rich({ weapons: ['interceptor', 'striker'], selected: 'striker', bombs: 1, extra: 150 });
    expect(saleValue('striker')).toBe(priceOf('striker') / 2);
    expect(sell(armed, 'striker')).toMatchObject({ credits: 10_000_000 + saleValue('striker'), weapons: ['interceptor'], selected: 'interceptor' });
    expect(sell(armed, 'bomb').bombs).toBe(0);
    expect(sell(armed, 'extra').extra).toBe(50);
    expect(sell(sell(armed, 'extra'), 'extra')).toBeNull(); // only a worn one left
    expect(sell(armed, 'energy')).toBeNull();
    expect(sell(armed, 'beam')).toBeNull();
  });

  it('comes back from a mission with what is left of the plane, paid if it was completed', () => {
    const flown = { won: true, earned: 5_000, energy: 41.6, extra: 80.2, bombs: 3, weapons: ['micro'], selected: null };
    expect(debrief(rich(), flown)).toMatchObject({ credits: 10_005_000, energy: 42, extra: 80, bombs: 3, weapons: ['micro'], flown: 1 });
    expect(debrief(rich(), { ...flown, energy: 0.2 }).energy).toBe(1);
  });

  it('reads back what it stored, and a new pilot in place of anything broken', () => {
    const pilot = rich({ weapons: ['micro', 'tracker'], selected: 'tracker', energy: 60, bombs: 4, flown: 2 });
    expect(readPilot(JSON.stringify(pilot))).toEqual(pilot);
    expect(readPilot(null)).toEqual(newPilot());
    expect(readPilot('{oops')).toEqual(newPilot());
    expect(readPilot(JSON.stringify({ credits: -5, energy: 0, bombs: 99, extra: 'lots', weapons: ['guns', 'nuke'], selected: 'nuke' }))).toEqual(newPilot());
    expect(readPilot(JSON.stringify({ weapons: ['striker'], selected: 'beam' })).selected).toBe('striker');
  });
});
