import { describe, expect, it } from 'vitest';
import { FRIENDS } from '../trek';
import { FOLLOW_GAP, TRAIL_STEP, extendTrail, spotBehind } from '../follow';
import type { Point } from '../point';

function walk(points: readonly Point[]): Point[] {
  return points.reduce<Point[]>((trail, p) => extendTrail(trail, p), []);
}

const line = (fromX: number, toX: number, y: number): Point[] =>
  Array.from({ length: Math.abs(toX - fromX) + 1 }, (_, i) => ({ x: fromX + Math.sign(toX - fromX) * i, y }));

describe('extendTrail', () => {
  it('drops a crumb every few pixels, newest first', () => {
    const trail = walk(line(0, 60, 100));
    expect(trail[0]).toEqual({ x: 60, y: 100 });
    expect(trail[1].x).toBe(60 - TRAIL_STEP);
  });

  it('keeps only as much trail as the last follower needs', () => {
    const trail = walk(line(0, 3000, 100));
    expect(trail.length * TRAIL_STEP).toBeLessThan((FRIENDS.length + 2) * FOLLOW_GAP);
  });
});

describe('spotBehind', () => {
  it('puts each follower one gap further back along the path', () => {
    const trail = walk(line(0, 400, 100));
    expect(spotBehind(trail, 1)?.x).toBeCloseTo(400 - FOLLOW_GAP, -1);
    expect(spotBehind(trail, 2)?.x).toBeCloseTo(400 - 2 * FOLLOW_GAP, -1);
  });

  it('follows the path round a corner instead of cutting it', () => {
    const trail = walk([...line(0, 300, 100), ...Array.from({ length: 300 }, (_, i) => ({ x: 300, y: 101 + i }))]);
    const spot = spotBehind(trail, 3);
    expect(spot?.x).toBeCloseTo(300, 0);
  });

  it('has no spot yet when the trail is too short', () => {
    expect(spotBehind(walk(line(0, 30, 100)), 1)).toBeNull();
  });
  it('keeps a spot for every friend in the pond, all six in line', () => {
    let trail: Point[] = [];
    for (let x = 0; x <= 1000; x += 2) {
      trail = extendTrail(trail, { x, y: 0 });
    }
    expect(spotBehind(trail, FRIENDS.length)).not.toBeNull();
  });
});
