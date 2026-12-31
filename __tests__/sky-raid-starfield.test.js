import { describe, it, expect } from 'vitest';
import { makeRandom } from '@/components/SkyRaid/engine';
import { makeStars, wrap } from '@/components/SkyRaid/starfield';

describe('Sky Raid starfield', () => {
  it('spreads the stars over the area, flat on z', () => {
    const area = { width: 40, height: 30 };
    const stars = makeStars(500, area, makeRandom(3));
    expect(stars).toHaveLength(500 * 3);
    for (let i = 0; i < 500; i++) {
      expect(Math.abs(stars[i * 3])).toBeLessThanOrEqual(area.width / 2);
      expect(stars[i * 3 + 1]).toBeGreaterThanOrEqual(0);
      expect(stars[i * 3 + 1]).toBeLessThan(area.height);
      expect(stars[i * 3 + 2]).toBe(0);
    }
  });

  it('the same seed gives the same sky', () => {
    const area = { width: 10, height: 10 };
    expect(makeStars(50, area, makeRandom(8))).toEqual(makeStars(50, area, makeRandom(8)));
  });

  it('wraps a scroll distance into one cycle of the layer', () => {
    expect(wrap(0, 30)).toBe(0);
    expect(wrap(31, 30)).toBe(1);
    expect(wrap(95, 30)).toBe(5);
    expect(wrap(-1, 30)).toBe(29); // never negative
  });
});
