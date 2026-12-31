import { describe, expect, it } from 'vitest';
import { PEARL_SPACING, SCENES, pearlAt } from '../scenes';
import { POND } from '../swim';

const inPond = (p: { x: number; y: number }): boolean =>
  p.x >= POND.left && p.x <= POND.right && p.y >= POND.top && p.y <= POND.bottom;

describe.each(SCENES.map((scene, index) => [index, scene] as const))('scene %i', (_, scene) => {
  it('puts every pearl where Axo can swim, at every point of its drift', () => {
    for (const pearl of scene.pearls) {
      for (let t = 0; t < 8000; t += 250) {
        expect(inPond(pearlAt(pearl, t))).toBe(true);
      }
    }
  });

  it('spaces pearls so one pass never grabs two by surprise', () => {
    scene.pearls.forEach((a, i) => {
      scene.pearls.slice(i + 1).forEach((b) => {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(PEARL_SPACING);
      });
    });
  });

  it('lets the friend come out where Axo can reach it', () => {
    expect(inPond(scene.friend.meet)).toBe(true);
  });
});

describe('pearlAt', () => {
  it('keeps a resting pearl still', () => {
    const pearl = { x: 100, y: 500, drift: 0 };
    expect(pearlAt(pearl, 1234)).toEqual({ x: 100, y: 500 });
  });

  it('bobs a drifting pearl up and down around its spot', () => {
    const pearl = { x: 100, y: 500, drift: 40 };
    const ys = Array.from({ length: 40 }, (_, i) => pearlAt(pearl, i * 100).y);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(60);
    expect(Math.max(...ys)).toBeLessThanOrEqual(540);
  });

  it('gives each friend a different look', () => {
    expect(new Set(SCENES.map((s) => s.friend.look)).size).toBe(SCENES.length);
  });
});
