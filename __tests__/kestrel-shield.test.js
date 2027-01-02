import { describe, expect, it } from 'vitest';
import { CRITICAL, extraShields, FULL, recharge, takeDamage } from '@/components/Kestrel/shield';

const plane = (state) => ({ energy: FULL, extra: 0, weapons: [], selected: null, ...state });

describe('Kestrel shield', () => {
  it('extra shields go first, and what they do not stop gets to the plane', () => {
    const state = plane({ extra: 10 });
    takeDamage(state, 25);
    expect(state).toMatchObject({ extra: 0, energy: FULL - 15 });
  });

  it('when critical, a hit costs the selected weapon, then the others', () => {
    const state = plane({ energy: CRITICAL - 1, weapons: ['micro', 'interceptor', 'tracker'], selected: 'tracker' });
    expect(takeDamage(state, 1)).toBe('tracker');
    expect(state).toMatchObject({ weapons: ['micro', 'interceptor'], selected: 'interceptor' });
    expect(takeDamage(state, 1)).toBe('interceptor');
    expect(state.selected).toBeNull();
    expect(takeDamage(state, 1)).toBe('micro');
    expect(takeDamage(state, 1)).toBeNull(); // the guns can't be lost
  });

  it('weapons are safe until then, behind an extra shield, and from a mere graze', () => {
    const weapons = ['striker'];
    expect(takeDamage(plane({ energy: CRITICAL, weapons, selected: 'striker' }), 5)).toBeNull();
    expect(takeDamage(plane({ energy: 5, extra: 50, weapons, selected: 'striker' }), 5)).toBeNull();
    expect(takeDamage(plane({ energy: 5, weapons, selected: 'striker' }), 1, false)).toBeNull();
    expect(weapons).toEqual(['striker']);
  });

  it('energy fills the plane first, then mends an extra shield, but never adds one', () => {
    const worn = plane({ energy: 90, extra: 130 });
    recharge(worn, 25);
    expect(worn).toMatchObject({ energy: FULL, extra: 145 });
    const none = plane({ energy: 90 });
    recharge(none, 25);
    expect(none).toMatchObject({ energy: FULL, extra: 0 });
  });

  it('counts the one being worn down', () => {
    expect([0, 1, 100, 101, 500].map((extra) => extraShields({ extra }))).toEqual([0, 1, 1, 2, 5]);
  });
});
