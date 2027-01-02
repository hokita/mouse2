import { describe, expect, it } from 'vitest';
import { CLAM_RISE, CLAM_RISE_MS, clamPearlAt } from '../clam';
import { insideRect } from '../currents';
import { PEARL_RADIUS } from '../pickup';
import type { Point } from '../point';
import { CURRENTS, ENTRY, FISH_PARTY, FRIEND_SPOTS, GAPS, LOCKS, START, TREASURE, wallGaps, wallLocks } from '../stages';
import { POND } from '../swim';
import { AREA_COUNT, AREA_WIDTH, FRIENDS, PEARL_SPACING, SAND_TOP, WALL_COUNT, WALL_HALF, WORLD_WIDTH, areaOf, hasFinds, hasLamps, hasSeats, isTucked, pearlAt } from '../trek';
import type { PearlSpot } from '../trek';
import { BODY_RADIUS } from '../walls';

const HUD_BOTTOM = 160;
const LOOP_MS = 14000;
const STEP_MS = 100;
const inPond = (p: Point): boolean => p.x >= POND.left && p.x <= POND.right && p.y >= POND.top && p.y <= POND.bottom;
const clearOfWalls = (p: Point): boolean => GAPS.every((gap) => Math.abs(p.x - gap.x) > WALL_HALF + BODY_RADIUS);
const falls = LOCKS.flatMap((lock) => (lock.kind === 'roof' ? [lock.fall] : []));
const calm = (p: Point): boolean => [...CURRENTS, ...falls].every((current) => !insideRect(p, current, BODY_RADIUS));
const catchable = (pearl: PearlSpot, t: number): Point => (isTucked(pearl.kind) ? clamPearlAt(pearl, 0, CLAM_RISE_MS + t) : pearlAt(pearl, t));
const findLocks = LOCKS.filter(hasFinds);

function expectReachable(spot: Point, area: number): void {
  expect(inPond(spot)).toBe(true);
  expect(clearOfWalls(spot)).toBe(true);
  expect(calm(spot)).toBe(true);
  expect(areaOf(spot.x)).toBe(area);
}

describe('trek layout', () => {
  it('lays twenty areas side by side, one screen wide each', () => {
    expect(AREA_COUNT).toBe(20);
    expect(WALL_COUNT).toBe(19);
    expect(WORLD_WIDTH).toBe(AREA_COUNT * AREA_WIDTH);
    expect(POND.right).toBe(WORLD_WIDTH - POND.left);
  });

  it('gives every wall one lock except the two forks, which have two', () => {
    const counts = Array.from({ length: WALL_COUNT }, (_, wall) => wallLocks(wall).length);
    expect(counts.map((count, wall) => (count === 2 ? wall : null)).filter((wall) => wall !== null)).toEqual([3, 15]);
    expect(counts.every((count) => count >= 1)).toBe(true);
    expect(new Set(LOCKS.map((lock) => lock.id)).size).toBe(LOCKS.length);
    for (const lock of LOCKS) {
      expect(lock.gap.lock).toBe(lock.id);
      expect(lock.gap.x).toBe((lock.gap.wall + 1) * AREA_WIDTH);
    }
  });

  it('makes every gap wide enough for Axo and inside the swim band, and never overlaps two gaps', () => {
    for (const gap of GAPS) {
      expect(gap.bottom - gap.top).toBeGreaterThanOrEqual(4 * BODY_RADIUS);
      expect(gap.top).toBeGreaterThanOrEqual(POND.top);
      expect(gap.bottom).toBeLessThanOrEqual(POND.bottom);
    }
    for (let wall = 0; wall < WALL_COUNT; wall += 1) {
      const [a, b] = wallGaps(wall);
      if (b) {
        expect(a.bottom).toBeLessThan(b.top);
      }
    }
  });

  it('keeps every pearl and shell in the area before its lock, reachable, clear of HUD, walls and currents, at every point of its loop', () => {
    for (const lock of findLocks) {
      for (const pearl of lock.finds) {
        for (let t = 0; t < LOOP_MS; t += STEP_MS) {
          const at = catchable(pearl, t);
          expectReachable(at, lock.gap.wall);
          expect(at.y).toBeGreaterThan(HUD_BOTTOM);
        }
      }
    }
  });

  it('hides pearls in clams and weeds on the sand, and lets them float up within reach', () => {
    const tucked = findLocks.flatMap((lock) => lock.finds).filter((p) => isTucked(p.kind));
    expect(tucked.length).toBeGreaterThanOrEqual(12);
    for (const pearl of tucked) {
      expect(pearl.y).toBeGreaterThanOrEqual(SAND_TOP);
      expect(inPond({ x: pearl.x, y: pearl.y - CLAM_RISE })).toBe(true);
    }
  });

  it('spaces the pearls of a lock so one pass never grabs two by surprise', () => {
    for (const lock of findLocks) {
      const spots = lock.finds;
      spots.forEach((a, i) => spots.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(PEARL_SPACING)));
      for (let t = 0; t < LOOP_MS; t += STEP_MS) {
        const at = spots.map((p) => catchable(p, t));
        at.forEach((a, i) => at.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(2 * PEARL_RADIUS)));
      }
    }
  });

  it('puts every pad, lamp, horn and friend where Axo can reach it, in the area of the lock that needs it', () => {
    for (const lock of LOCKS) {
      const spots = [...(hasSeats(lock) ? lock.pads : []), ...(hasLamps(lock) ? lock.lamps : []), ...(lock.kind === 'fish' ? [lock.horn] : [])];
      for (const spot of spots) {
        expectReachable(spot, lock.gap.wall);
      }
    }
    for (const look of FRIENDS) {
      expect(inPond(FRIEND_SPOTS[look])).toBe(true);
      expect(clearOfWalls(FRIEND_SPOTS[look])).toBe(true);
      expect(calm(FRIEND_SPOTS[look])).toBe(true);
    }
    expectReachable(TREASURE, AREA_COUNT - 1);
    expect(areaOf(FISH_PARTY.x)).toBe(AREA_COUNT - 1);
  });

  it('pours each waterfall over its own gap and lines its roof spots up above that gap', () => {
    for (const lock of LOCKS) {
      if (lock.kind !== 'roof') {
        continue;
      }
      expect(lock.fall.top).toBeLessThan(POND.top);
      expect(lock.fall.bottom).toBeGreaterThan(POND.bottom);
      expect(lock.fall.right).toBeGreaterThanOrEqual(lock.gap.x - WALL_HALF);
      for (const spot of lock.row) {
        expect(spot.y).toBeLessThan(lock.gap.top);
        expect(spot.x).toBeGreaterThanOrEqual(lock.fall.left);
      }
    }
  });

  it('puts the sleepy fish in its gap', () => {
    const lock = LOCKS.find((l) => l.kind === 'fish');
    expect(lock?.kind === 'fish' && lock.fish.x).toBe(lock?.gap.x);
  });

  it('asks for more friends at each push, and more roof spots at the later waterfall', () => {
    const crews = LOCKS.flatMap((lock) => (lock.kind === 'push' ? [lock.crew.length] : []));
    expect(crews).toEqual([1, 2, 3, 4]);
    const roofs = LOCKS.flatMap((lock) => (lock.kind === 'roof' ? [lock.row.length] : []));
    expect(roofs).toEqual([4, 5]);
  });

  it('starts Axo off screen to the left and swims it into the first area', () => {
    expect(START.x).toBeLessThan(0);
    expect(areaOf(ENTRY.x)).toBe(0);
  });
});

describe('areaOf', () => {
  it('names the area a point is in, clamped to the pond', () => {
    expect(areaOf(-50)).toBe(0);
    expect(areaOf(429)).toBe(0);
    expect(areaOf(431)).toBe(1);
    expect(areaOf(50000)).toBe(AREA_COUNT - 1);
  });
});

describe('pearlAt', () => {
  it('keeps a resting or tucked pearl at its spot', () => {
    expect(pearlAt({ x: 100, y: 500, kind: 'still' }, 1234)).toEqual({ x: 100, y: 500 });
    expect(pearlAt({ x: 100, y: 760, kind: 'weed' }, 1234)).toEqual({ x: 100, y: 760 });
  });

  it('loops a wandering pearl around its spot, slowly', () => {
    const pearl = { x: 200, y: 500, kind: 'wander' as const };
    const path = Array.from({ length: 140 }, (_, i) => pearlAt(pearl, i * STEP_MS));
    const xs = path.map((p) => p.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(90);
    const fastest = Math.max(...path.slice(1).map((p, i) => Math.hypot(p.x - path[i].x, p.y - path[i].y) / (STEP_MS / 1000)));
    expect(fastest).toBeLessThanOrEqual(50);
  });
});


describe('later wandering pearls', () => {
  it('crosses the center of a figure-eight in the nursery', () => {
    const spot: PearlSpot = { x: 4845, y: 300, kind: 'wander' };
    const time = ((2 * Math.PI - (spot.x % (2 * Math.PI))) * 7000) / (2 * Math.PI);
    expect(pearlAt(spot, time).x).toBeCloseTo(spot.x, 5);
    expect(pearlAt(spot, time).y).toBeCloseTo(spot.y, 5);
  });
  it('keeps late weaving routes slow and within the original movement envelope', () => {
    const spots: PearlSpot[] = [{ x: 4845, y: 300, kind: 'wander' }, { x: 6560, y: 300, kind: 'wander' }, { x: 7855, y: 300, kind: 'wander' }];
    for (const spot of spots) {
      const path = Array.from({ length: 141 }, (_, i) => pearlAt(spot, i * STEP_MS));
      path.forEach((at, i) => {
        expect(Math.abs(at.x - spot.x)).toBeLessThanOrEqual(50);
        expect(Math.abs(at.y - spot.y)).toBeLessThanOrEqual(35);
        if (i > 0) expect(Math.hypot(at.x - path[i - 1].x, at.y - path[i - 1].y) / 0.1).toBeLessThan(80);
      });
    }
  });
});
