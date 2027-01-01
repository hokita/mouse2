import { describe, expect, it } from 'vitest';
import { crossesRect, driftAt, insideRect } from '../currents';
import type { Current } from '../currents';
import { SWIM_SPEED } from '../swim';
import { BODY_RADIUS, swimThrough } from '../walls';
import type { Point } from '../point';

const FRAME_MS = 1000 / 60;
const band: Current = { left: 400, right: 500, top: 400, bottom: 1000, push: { x: -1100, y: 0 } };

function swimFor(from: Point, to: Point, ms: number, currents: readonly Current[]): Point {
  let at = from;
  for (let t = 0; t < ms; t += FRAME_MS) {
    at = swimThrough(at, to, FRAME_MS, [], currents);
  }
  return at;
}

describe('driftAt', () => {
  it('adds the push of every current the point is in, and nothing outside', () => {
    expect(driftAt({ x: 450, y: 600 }, [band])).toEqual({ x: -1100, y: 0 });
    expect(driftAt({ x: 350, y: 600 }, [band])).toEqual({ x: 0, y: 0 });
  });
});

describe('a current Axo swims into', () => {
  it('pushes back faster than Axo can swim, so it cannot be crossed head on', () => {
    expect(Math.abs(band.push.x)).toBeGreaterThan(SWIM_SPEED);
    const end = swimFor({ x: 300, y: 700 }, { x: 700, y: 700 }, 5000, [band]);
    expect(end.x).toBeLessThan(band.right);
  });

  it('sends Axo back out the way it came within half a second once the finger lets go', () => {
    const end = swimFor({ x: 420, y: 700 }, { x: 420, y: 700 }, 500, [band]);
    expect(insideRect(end, band)).toBe(false);
    expect(end.x).toBeLessThan(band.left);
  });

  it('leaves Axo swimming exactly as before outside it', () => {
    const end = swimFor({ x: 300, y: 300 }, { x: 700, y: 300 }, 2000, [band]);
    expect(end.x).toBeCloseTo(700, 0);
  });
});

describe('crossesRect', () => {
  it('tells when a straight swim passes through a rectangle', () => {
    expect(crossesRect({ x: 300, y: 700 }, { x: 700, y: 700 }, band)).toBe(true);
    expect(crossesRect({ x: 300, y: 300 }, { x: 700, y: 300 }, band)).toBe(false);
    expect(crossesRect({ x: 300, y: 350 }, { x: 700, y: 380 }, band)).toBe(false);
    expect(crossesRect({ x: 450, y: 300 }, { x: 450, y: 900 }, band)).toBe(true);
  });

  it('counts a swim that grazes the edge within body reach', () => {
    expect(crossesRect({ x: 300, y: band.top - BODY_RADIUS / 2 }, { x: 700, y: band.top - BODY_RADIUS / 2 }, band, BODY_RADIUS)).toBe(true);
  });
});
