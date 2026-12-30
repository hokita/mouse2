import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { summarizeGlb } from '../../../core/glb';
import { SHIP_BONES, SHIP_CLIPS } from '../../../scenes/dodger/modelSpec';

const BUDGETS = {
  ship: { triangles: 6000, bytes: 160 * 1024 },
  shard: { triangles: 800, bytes: 32 * 1024 },
  boss: { triangles: 6000, bytes: 120 * 1024 },
} as const;

function load(name: keyof typeof BUDGETS) {
  const file = readFileSync(new URL(`../${name}.glb`, import.meta.url));
  return summarizeGlb(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
}

const MODELS = ['ship', 'shard', 'boss'] as const;

describe.each(MODELS)('%s.glb', (name) => {
    const budget = BUDGETS[name];
    const summary = load(name);

    it(`stays within ${budget.triangles} triangles`, () => {
      expect(summary.triangles).toBeGreaterThan(0);
      expect(summary.triangles).toBeLessThanOrEqual(budget.triangles);
    });

    it(`stays within ${budget.bytes} bytes`, () => {
      expect(summary.bytes).toBeLessThanOrEqual(budget.bytes);
    });

    it('carries no textures or images', () => {
      expect(summary.images).toBe(0);
      expect(summary.textures).toBe(0);
    });
});

describe('ship.glb rig', () => {
  const summary = load('ship');

  it('has the clips the game plays', () => {
    expect(summary.animations).toEqual(expect.arrayContaining(Object.values(SHIP_CLIPS)));
  });

  it('has the bones the game reads', () => {
    expect(summary.nodes).toEqual(expect.arrayContaining(Object.values(SHIP_BONES)));
  });
});

describe('shard.glb crystal', () => {
  const summary = load('shard');

  it('shades its facets from a dark core to bright tips with vertex colours', () => {
    expect(summary.vertexColored).toBe(true);
  });

  it('has a clear coat so the facets catch sharp highlights', () => {
    expect(summary.materialExtensions).toContain('KHR_materials_clearcoat');
  });
});
