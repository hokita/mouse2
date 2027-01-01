import { describe, expect, it } from 'vitest';
import { CLAM_RISE, CLAM_RISE_MS, clamPearlAt } from '../clam';
import { PEARL_RADIUS } from '../pickup';
import { AREA_COUNT, AREA_WIDTH, GAPS, PEARL_SPACING, SAND_TOP, TREK, WALL_HALF, WORLD_WIDTH, areaOf, pearlAt, routeToward } from '../trek';
import type { PearlSpot } from '../trek';
import { BODY_RADIUS } from '../walls';
import { POND } from '../swim';
import type { Point } from '../point';

const HUD_BOTTOM = 160;
const LOOP_MS = 14000;
const STEP_MS = 100;
const inPond = (p: Point): boolean => p.x >= POND.left && p.x <= POND.right && p.y >= POND.top && p.y <= POND.bottom;
const clearOfWalls = (p: Point): boolean => GAPS.every((gap) => Math.abs(p.x - gap.x) > WALL_HALF + BODY_RADIUS);
const catchable = (pearl: PearlSpot, t: number): Point =>
  pearl.kind === 'clam' ? clamPearlAt(pearl, 0, CLAM_RISE_MS + t) : pearlAt(pearl, t);

describe('trek layout', () => {
  it('lays five areas side by side, one screen wide each', () => {
    expect(AREA_COUNT).toBe(5);
    expect(WORLD_WIDTH).toBe(AREA_COUNT * AREA_WIDTH);
    expect(POND.right).toBe(WORLD_WIDTH - POND.left);
  });

  it('puts one gap in each wall between areas, in order door, boulder, fish, cave door', () => {
    expect(GAPS.map((gap) => gap.lock)).toEqual(['door', 'boulder', 'fish', 'caveDoor']);
    expect(GAPS.map((gap) => gap.x)).toEqual([1, 2, 3, 4].map((k) => k * AREA_WIDTH));
  });

  it('makes every gap wide enough for Axo and inside the swim band', () => {
    for (const gap of GAPS) {
      expect(gap.bottom - gap.top).toBeGreaterThanOrEqual(4 * BODY_RADIUS);
      expect(gap.top).toBeGreaterThanOrEqual(POND.top);
      expect(gap.bottom).toBeLessThanOrEqual(POND.bottom);
    }
  });

  it('keeps every pearl in the first area, where Axo can swim, clear of the HUD and walls, at every point of its loop', () => {
    for (const pearl of TREK.pearls) {
      for (let t = 0; t < LOOP_MS; t += STEP_MS) {
        const at = catchable(pearl, t);
        expect(inPond(at)).toBe(true);
        expect(areaOf(at.x)).toBe(0);
        expect(at.y).toBeGreaterThan(HUD_BOTTOM);
        expect(clearOfWalls(at)).toBe(true);
      }
    }
  });

  it('hides one of the three pearls in a clam on the sand and lets it float up within reach', () => {
    expect(TREK.pearls).toHaveLength(3);
    const clams = TREK.pearls.filter((p) => p.kind === 'clam');
    expect(clams).toHaveLength(1);
    expect(clams[0].y).toBeGreaterThanOrEqual(SAND_TOP);
    expect(inPond({ x: clams[0].x, y: clams[0].y - CLAM_RISE })).toBe(true);
  });

  it('spaces pearls so one pass never grabs two by surprise', () => {
    TREK.pearls.forEach((a, i) => {
      TREK.pearls.slice(i + 1).forEach((b) => {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(PEARL_SPACING);
      });
    });
    for (let t = 0; t < LOOP_MS; t += STEP_MS) {
      const spots = TREK.pearls.map((p) => catchable(p, t));
      spots.forEach((a, i) => spots.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(2 * PEARL_RADIUS)));
    }
  });

  it('puts each key in the area before its lock, and every thing Axo must touch where Axo can reach it', () => {
    const reachable = [TREK.gold, TREK.horn, TREK.sky, TREK.treasure, ...TREK.lamps];
    for (const spot of reachable) {
      expect(inPond(spot)).toBe(true);
      expect(clearOfWalls(spot)).toBe(true);
    }
    expect(areaOf(TREK.gold.x)).toBe(1);
    expect(areaOf(TREK.horn.x)).toBe(2);
    expect(TREK.lamps.map((lamp) => areaOf(lamp.x))).toEqual([3, 3, 3]);
    expect(areaOf(TREK.sky.x)).toBe(3);
    expect(areaOf(TREK.treasure.x)).toBe(4);
    expect(areaOf(TREK.mint.x)).toBe(4);
    expect(areaOf(TREK.fishParty.x)).toBe(4);
  });

  it('puts the sleepy fish in the fish gap', () => {
    const gap = GAPS[2];
    expect(TREK.fish.x).toBe(gap.x);
    expect(TREK.fish.y).toBeGreaterThan(gap.top);
    expect(TREK.fish.y).toBeLessThan(gap.bottom);
  });

  it('starts Axo off screen to the left and swims it into the first area', () => {
    expect(TREK.start.x).toBeLessThan(0);
    expect(areaOf(TREK.entry.x)).toBe(0);
  });
});

describe('areaOf', () => {
  it('names the area a point is in, clamped to the pond', () => {
    expect(areaOf(-50)).toBe(0);
    expect(areaOf(429)).toBe(0);
    expect(areaOf(431)).toBe(1);
    expect(areaOf(5000)).toBe(AREA_COUNT - 1);
  });
});

describe('pearlAt', () => {
  it('keeps a resting pearl still and a clam pearl at its clam', () => {
    expect(pearlAt({ x: 100, y: 500, kind: 'still' }, 1234)).toEqual({ x: 100, y: 500 });
    expect(pearlAt({ x: 100, y: 760, kind: 'clam' }, 1234)).toEqual({ x: 100, y: 760 });
  });

  it('loops a wandering pearl around its spot, slowly', () => {
    const pearl = { x: 200, y: 500, kind: 'wander' as const };
    const path = Array.from({ length: 140 }, (_, i) => pearlAt(pearl, i * STEP_MS));
    const xs = path.map((p) => p.x);
    const ys = path.map((p) => p.y);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(90);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(60);
    const fastest = Math.max(...path.slice(1).map((p, i) => Math.hypot(p.x - path[i].x, p.y - path[i].y) / (STEP_MS / 1000)));
    expect(fastest).toBeLessThanOrEqual(50);
  });
});

describe('routeToward', () => {
  it('heads straight for a goal in the same area', () => {
    expect(routeToward({ x: 100, y: 300 }, { x: 300, y: 800 })).toEqual({ x: 300, y: 800 });
  });

  it('heads for the middle of the next gap when the goal is in a later area', () => {
    const gap = GAPS[0];
    expect(routeToward({ x: 100, y: 800 }, { x: 1500, y: 800 })).toEqual({ x: gap.x, y: (gap.top + gap.bottom) / 2 });
  });

  it('heads back through the gap behind when the goal is in an earlier area', () => {
    const gap = GAPS[1];
    expect(routeToward({ x: 1000, y: 300 }, { x: 100, y: 300 })).toEqual({ x: gap.x, y: (gap.top + gap.bottom) / 2 });
  });
});
