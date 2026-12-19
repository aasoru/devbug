import { describe, it, expect } from 'vitest';
import { SHAKE, shakeAt } from '@/components/SkyRaid/shake';

const still = { x: 0, y: 0, roll: 0 };

describe('Sky Raid hit shake', () => {
  it('before the first hit the plane is still, not lost (a NaN position hides it)', () => {
    expect({ ...shakeAt(Infinity, false) }).toEqual(still);
  });

  it('a hit shakes it for a moment, dying out', () => {
    const early = shakeAt(0.05, false);
    expect(Math.hypot(early.x, early.y) + Math.abs(early.roll)).toBeGreaterThan(0);
    for (const t of [0, 0.1, 0.2, 0.3, 0.4]) {
      const { x, y, roll } = shakeAt(t, false);
      expect([x, y, roll].every(Number.isFinite)).toBe(true);
      expect(Math.abs(x)).toBeLessThanOrEqual(SHAKE.amount * (1 - t / SHAKE.for) + 1e-9);
    }
    expect({ ...shakeAt(SHAKE.for, false) }).toEqual(still);
  });

  it('never with reduced motion', () => {
    expect({ ...shakeAt(0.05, true) }).toEqual(still);
  });
});
