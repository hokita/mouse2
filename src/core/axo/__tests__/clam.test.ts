import { describe, expect, it } from 'vitest';
import { CLAM_REACH, CLAM_RISE, CLAM_RISE_MS, clamPearlAt, clamPearlOut, opensClam } from '../clam';

const clam = { x: 200, y: 780 };

describe('opensClam', () => {
  it('opens when Axo touches the clam', () => {
    expect(opensClam({ x: 200 + CLAM_REACH - 1, y: 780 }, clam)).toBe(true);
  });

  it('stays shut when Axo only swims past nearby', () => {
    expect(opensClam({ x: 200 + CLAM_REACH + 1, y: 780 }, clam)).toBe(false);
  });
});

describe('clamPearlAt', () => {
  it('keeps the pearl inside a shut clam', () => {
    expect(clamPearlAt(clam, null, 5000)).toEqual(clam);
  });

  it('floats the pearl up out of the clam once it opens', () => {
    const halfway = clamPearlAt(clam, 1000, 1000 + CLAM_RISE_MS / 2);
    expect(halfway.y).toBeLessThan(clam.y);
    expect(halfway.y).toBeGreaterThan(clam.y - CLAM_RISE);
  });

  it('lets the pearl wait above the clam, bobbing gently', () => {
    for (let t = CLAM_RISE_MS; t < CLAM_RISE_MS + 5000; t += 100) {
      const at = clamPearlAt(clam, 0, t);
      expect(at.x).toBe(clam.x);
      expect(Math.abs(at.y - (clam.y - CLAM_RISE))).toBeLessThanOrEqual(6);
    }
  });
});

describe('clamPearlOut', () => {
  it('only counts the pearl as out once it has finished rising', () => {
    expect(clamPearlOut(null, 9000)).toBe(false);
    expect(clamPearlOut(1000, 1000 + CLAM_RISE_MS - 1)).toBe(false);
    expect(clamPearlOut(1000, 1000 + CLAM_RISE_MS)).toBe(true);
  });
});
