import { describe, expect, it } from 'vitest';
import { pushSpots } from '../help';
import { LOCKS } from '../stages';

describe('pushing as a team', () => {
  it('gives every required helper a reachable place behind its boulder', () => {
    for (const lock of LOCKS) {
      if (lock.kind !== 'push') continue;
      const spots = pushSpots(lock.gap, lock.crew.length);
      expect(spots).toHaveLength(lock.crew.length);
      expect(new Set(spots.map((at) => `${at.x},${at.y}`)).size).toBe(spots.length);
      spots.forEach((at) => {
        expect(at.x).toBeLessThan(lock.gap.x - 34);
        expect(at.x).toBeGreaterThan(lock.gap.x - 240);
        expect(at.y).toBeGreaterThan(lock.gap.top);
        expect(at.y).toBeLessThan(lock.gap.bottom);
      });
    }
  });
});
