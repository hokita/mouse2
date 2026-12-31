import { describe, expect, it } from 'vitest';
import { CLAM_RISE, CLAM_RISE_MS, clamPearlAt } from '../clam';
import { PEARL_RADIUS } from '../pickup';
import { PEARL_SPACING, SAND_TOP, SCENES, pearlAt } from '../scenes';
import { POND } from '../swim';
import type { Point } from '../point';
import type { PearlSpot } from '../scenes';

const inPond = (p: Point): boolean => p.x >= POND.left && p.x <= POND.right && p.y >= POND.top && p.y <= POND.bottom;
const LOOP_MS = 14000;
const STEP_MS = 100;
const catchable = (pearl: PearlSpot, t: number): Point =>
  pearl.kind === 'clam' ? clamPearlAt(pearl, 0, CLAM_RISE_MS + t) : pearlAt(pearl, t);

describe.each(SCENES.map((scene, index) => [index, scene] as const))('scene %i', (_, scene) => {
  it('puts every pearl where Axo can swim, at every point of its loop', () => {
    for (const pearl of scene.pearls) {
      for (let t = 0; t < LOOP_MS; t += STEP_MS) {
        expect(inPond(pearlAt(pearl, t))).toBe(true);
      }
    }
  });

  it('lets a clam pearl float up to where Axo can swim', () => {
    for (const pearl of scene.pearls.filter((p) => p.kind === 'clam')) {
      expect(inPond({ x: pearl.x, y: pearl.y - CLAM_RISE })).toBe(true);
    }
  });

  it('spaces pearls so one pass never grabs two by surprise', () => {
    scene.pearls.forEach((a, i) => {
      scene.pearls.slice(i + 1).forEach((b) => {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(PEARL_SPACING);
      });
    });
  });

  it('never lets two pearls, wandering or out of a clam, come close enough to be caught at once', () => {
    for (let t = 0; t < LOOP_MS; t += STEP_MS) {
      const spots = scene.pearls.map((p) => catchable(p, t));
      spots.forEach((a, i) => {
        spots.slice(i + 1).forEach((b) => {
          expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(2 * PEARL_RADIUS);
        });
      });
    }
  });

  it('sets every clam on the sand', () => {
    for (const pearl of scene.pearls.filter((p) => p.kind === 'clam')) {
      expect(pearl.y).toBeGreaterThanOrEqual(SAND_TOP);
    }
  });

  it('lets the friend come out where Axo can reach it', () => {
    expect(inPond(scene.friend.meet)).toBe(true);
  });
});

describe('scenes', () => {
  it('asks for four, then five, then six pearls', () => {
    expect(SCENES.map((s) => s.pearls.length)).toEqual([4, 5, 6]);
  });

  it('keeps the first scene plain and hides one pearl in a clam in each later scene', () => {
    expect(SCENES.map((s) => s.pearls.filter((p) => p.kind === 'clam').length)).toEqual([0, 1, 1]);
    expect(SCENES[0].pearls.every((p) => p.kind === 'still')).toBe(true);
  });

  it('gives each friend a different look', () => {
    expect(new Set(SCENES.map((s) => s.friend.look)).size).toBe(SCENES.length);
  });
});

describe('pearlAt', () => {
  it('keeps a resting pearl still', () => {
    expect(pearlAt({ x: 100, y: 500, kind: 'still' }, 1234)).toEqual({ x: 100, y: 500 });
  });

  it('keeps a clam pearl at its clam', () => {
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
