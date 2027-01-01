import { describe, expect, it } from 'vitest';
import { GAPS } from '../stages';
import { WALL_COUNT, WALL_HALF } from '../trek';
import { BODY_RADIUS, gapRect, keepOut, swimThrough, touchesRect, wallRects } from '../walls';
import type { Rect } from '../walls';
import type { Point } from '../point';

const FRAME_MS = 1000 / 60;
const shut = wallRects(GAPS, () => false);
const open = wallRects(GAPS, () => true);

const overlaps = (p: Point, rect: Rect): boolean => {
  const nx = Math.min(rect.right, Math.max(rect.left, p.x));
  const ny = Math.min(rect.bottom, Math.max(rect.top, p.y));
  return Math.hypot(p.x - nx, p.y - ny) < BODY_RADIUS - 0.01;
};

function swimFor(from: Point, to: Point, ms: number, rects: readonly Rect[], stepMs = FRAME_MS): Point {
  let at = from;
  for (let t = 0; t < ms; t += stepMs) {
    at = swimThrough(at, to, stepMs, rects);
  }
  return at;
}

describe('wallRects', () => {
  it('builds a column above and below each gap, and fills the gap while it is shut', () => {
    expect(shut).toHaveLength(GAPS.length * 2 + WALL_COUNT);
    expect(open).toHaveLength(GAPS.length + WALL_COUNT);
    expect(open[0]).toMatchObject({ left: GAPS[0].x - WALL_HALF, right: GAPS[0].x + WALL_HALF });
  });

  it('opens only the gaps it is told are open', () => {
    const firstOpen = wallRects(GAPS, (gap) => gap.lock === 'shallows');
    expect(firstOpen).toHaveLength(GAPS.length * 2 + WALL_COUNT - 1);
  });

  it('leaves rock between the two gaps of the fork wall, and around both', () => {
    const fork = GAPS.filter((gap) => gap.wall === 3);
    const columns = open.filter((rect) => rect.left === fork[0].x - WALL_HALF);
    expect(columns.map((rect) => [rect.top, rect.bottom])).toEqual([
      [-4000, fork[0].top],
      [fork[0].bottom, fork[1].top],
      [fork[1].bottom, 4000],
    ]);
  });
});

describe('swimThrough', () => {
  it('stops Axo at a shut gap, however it is aimed', () => {
    for (const y of [200, 520, 700, 830]) {
      const end = swimFor({ x: 200, y }, { x: 700, y }, 3000, shut);
      expect(end.x).toBeLessThanOrEqual(GAPS[0].x - WALL_HALF - BODY_RADIUS + 0.5);
    }
  });

  it('never leaves Axo inside rock, even on a one-second frame', () => {
    const targets = [{ x: 900, y: 520 }, { x: 430, y: 300 }, { x: 600, y: 900 }];
    for (const to of targets) {
      for (const stepMs of [FRAME_MS, 100, 1000]) {
        const end = swimFor({ x: 200, y: 520 }, to, 3000, shut, stepMs);
        expect(shut.some((rect) => overlaps(end, rect))).toBe(false);
      }
    }
  });

  it('lets Axo through an open gap', () => {
    const end = swimFor({ x: 300, y: 520 }, { x: 600, y: 520 }, 2000, open);
    expect(end.x).toBeCloseTo(600, 0);
  });

  it('slides along a wall toward a point beside the gap', () => {
    const end = swimFor({ x: 300, y: 300 }, { x: 420, y: 520 }, 2000, open);
    expect(end.y).toBeCloseTo(520, 0);
  });
});

describe('keepOut', () => {
  it('pushes a body out of a rectangle by the shortest way', () => {
    const rect = { left: 100, right: 160, top: 0, bottom: 400 };
    expect(keepOut({ x: 90, y: 200 }, BODY_RADIUS, [rect]).x).toBeCloseTo(100 - BODY_RADIUS);
    expect(keepOut({ x: 130, y: 410 }, BODY_RADIUS, [rect]).y).toBeCloseTo(400 + BODY_RADIUS);
  });
});

describe('touchesRect', () => {
  it('tells when any touch point is within reach of a lock', () => {
    const rect = gapRect(GAPS[1]);
    expect(touchesRect([{ x: rect.left - 10, y: (rect.top + rect.bottom) / 2 }], rect, 12)).toBe(true);
    expect(touchesRect([{ x: rect.left - 40, y: rect.top }], rect, 12)).toBe(false);
  });
});
