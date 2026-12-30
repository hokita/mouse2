import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { atlasProblems, parseAtlas } from '../../../core/atlas';
import { summarizeGlb } from '../../../core/glb';
import { POND_FRAMES } from '../../../core/pondSprites';

const SHEET_BYTES = 120 * 1024;
const MODELS = {
  can: { triangles: 1500, bytes: 48 * 1024 },
  lily: { triangles: 3000, bytes: 96 * 1024 },
  reeds: { triangles: 1500, bytes: 48 * 1024 },
} as const;

describe('pond sprite sheet', () => {
  const atlas = parseAtlas(JSON.parse(readFileSync(new URL('../pond.json', import.meta.url), 'utf8')));

  it('has the can, every lily pad and the reeds', () => {
    expect(Object.keys(atlas.frames).sort()).toEqual([POND_FRAMES.can, POND_FRAMES.reeds, ...POND_FRAMES.lilies].sort());
  });

  it('lays its frames out without overlaps or overruns', () => {
    expect(atlasProblems(atlas)).toEqual([]);
  });

  it(`fits 1024 x 512 and ${SHEET_BYTES} bytes`, () => {
    expect(atlas.image).toBe('pond.webp');
    expect(atlas.width).toBeLessThanOrEqual(1024);
    expect(atlas.height).toBeLessThanOrEqual(512);
    expect(statSync(new URL('../pond.webp', import.meta.url)).size).toBeLessThanOrEqual(SHEET_BYTES);
  });

  it('bakes the can in the proportions of its tap target', () => {
    const can = atlas.frames[POND_FRAMES.can];
    expect(can.w / can.h).toBeCloseTo(44 / 56, 2);
  });
});

describe.each(Object.keys(MODELS) as (keyof typeof MODELS)[])('%s.glb', (name) => {
  const budget = MODELS[name];
  const file = readFileSync(new URL(`../../../../art/pond/${name}.glb`, import.meta.url));
  const summary = summarizeGlb(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));

  it(`stays within ${budget.triangles} triangles and ${budget.bytes} bytes`, () => {
    expect(summary.triangles).toBeGreaterThan(0);
    expect(summary.triangles).toBeLessThanOrEqual(budget.triangles);
    expect(summary.bytes).toBeLessThanOrEqual(budget.bytes);
  });
});
