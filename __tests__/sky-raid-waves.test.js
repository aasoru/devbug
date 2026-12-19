import { describe, it, expect } from 'vitest';
import { cruise } from '@/components/SkyRaid/enemies';
import { schedule } from '@/components/SkyRaid/waves';

const one = (wave) => schedule([{ at: 10, ...wave }]);
const xs = (ships) => ships.map((s) => s.x);
const times = (ships) => ships.map((s) => s.at);

describe('Sky Raid waves', () => {
  it('a line comes in all at once, side by side, centred on its x', () => {
    const ships = one({ formation: 'line', type: 'dart', count: 5, x: 1, gap: 1.5 });
    expect(new Set(times(ships))).toEqual(new Set([10]));
    expect(xs(ships)).toEqual([-2, -0.5, 1, 2.5, 4]);
  });

  it('a column comes in one behind another, on one line, its gap apart', () => {
    const ships = one({ formation: 'column', type: 'dart', count: 3, x: -2, gap: 2 });
    expect(new Set(xs(ships))).toEqual(new Set([-2]));
    const step = 2 / cruise('dart');
    times(ships).forEach((at, i) => expect(at).toBeCloseTo(10 + i * step, 9));
  });

  it('a vee: its leader first, then pairs, each further out and further back', () => {
    const ships = one({ formation: 'vee', type: 'dart', count: 5 });
    expect(ships[0]).toMatchObject({ at: 10, x: 0 });
    for (const pair of [ships.slice(1, 3), ships.slice(3, 5)]) {
      expect(pair[0].at).toBe(pair[1].at);
      expect(pair[0].x).toBe(-pair[1].x);
    }
    expect(ships[3].at).toBeGreaterThan(ships[1].at);
    expect(Math.abs(ships[3].x)).toBeGreaterThan(Math.abs(ships[1].x));
  });

  it('a diagonal slants across from its x, one after another, either way', () => {
    const right = one({ formation: 'diagonal', type: 'dart', count: 4, x: -3, dir: 1 });
    expect(xs(right)).toEqual([-3, -2, -1, 0]);
    expect(times(right)).toEqual([...times(right)].sort((a, b) => a - b));
    expect(xs(one({ formation: 'diagonal', type: 'dart', count: 3, x: 3, dir: -1 }))).toEqual([3, 2, 1]);
  });

  it('a pincer comes in down both sides at once', () => {
    const ships = one({ formation: 'pincer', type: 'diver', count: 4, spread: 4 });
    expect(xs(ships).sort()).toEqual([-4, -4, 4, 4]);
    expect(ships.filter((s) => s.x < 0).map((s) => s.at)).toEqual(ships.filter((s) => s.x > 0).map((s) => s.at));
  });

  it('an escort: its ship first, the escorts in a V behind it, all at its pace', () => {
    const ships = one({ formation: 'escort', type: 'heavy', count: 4, escort: 'weaver' });
    expect(ships[0]).toMatchObject({ at: 10, type: 'heavy', x: 0 });
    expect(ships.slice(1).every((s) => s.type === 'weaver' && s.at > 10)).toBe(true);
    expect(new Set(ships.map((s) => s.speed))).toEqual(new Set([cruise('heavy')]));
  });

  it('every ship of a wave flies at its leader’s cruising speed; several waves come out in order', () => {
    const ships = schedule([
      { at: 5, formation: 'line', type: 'weaver', count: 2 },
      { at: 0, formation: 'column', type: 'dart', count: 3 },
    ]);
    expect(times(ships)).toEqual([...times(ships)].sort((a, b) => a - b));
    expect(ships.filter((s) => s.type === 'weaver').every((s) => s.speed === cruise('weaver'))).toBe(true);
    expect(ships[0]).toMatchObject({ at: 0, type: 'dart' });
  });
});
