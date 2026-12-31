import { describe, expect, it } from 'vitest';
import { canHit, selectable, selectFrom, SURFACES, WEAPONS } from '@/components/Kestrel/weapons';

describe('Kestrel weapons', () => {
  it('each one hits only the surfaces it is made for, and together they cover them all', () => {
    expect(canHit('interceptor', 'air')).toBe(true);
    expect(canHit('interceptor', 'ground')).toBe(false);
    expect(canHit('striker', 'air')).toBe(false);
    expect(canHit('striker', 'structure')).toBe(true);
    for (const surface of SURFACES) expect(canHit('guns', surface)).toBe(true); // the plane is never helpless
  });

  it('changing weapon goes round the selectable ones owned, both ways', () => {
    const owned = ['beam', 'micro', 'interceptor', 'tracker'];
    expect(selectFrom(owned, 'interceptor')).toBe('tracker');
    expect(selectFrom(owned, 'beam')).toBe('interceptor');
    expect(selectFrom(owned, 'interceptor', -1)).toBe('beam');
    expect(selectFrom(['interceptor'], 'interceptor')).toBe('interceptor');
  });

  it('with none selected it takes the first, and with none to select, none', () => {
    expect(selectFrom(['tracker', 'striker'], null)).toBe('striker');
    expect(selectFrom(['micro'], null)).toBeNull(); // it fires on its own: there's nothing to select
    expect(Object.keys(WEAPONS).filter((weapon) => !selectable(weapon))).toEqual(['guns', 'micro']);
  });
});
