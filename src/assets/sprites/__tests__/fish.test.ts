import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { atlasProblems, parseAtlas } from '../../../core/atlas';
import { summarizeGlb } from '../../../core/glb';
import { allFishFrames } from '../../../core/pondSprites';

const SHEET_BYTES = 300 * 1024;
const ICON_BYTES = 16 * 1024;
const MODEL = { triangles: 5000, bytes: 200 * 1024 };
const MAX_SIDE = 2048;

function bytes(path: string): number {
  return statSync(new URL(path, import.meta.url)).size;
}

describe('fish sprite sheet', () => {
  const atlas = parseAtlas(JSON.parse(readFileSync(new URL('../fish.json', import.meta.url), 'utf8')));

  it('has a frame for every look, water and tail flick the games ask for', () => {
    expect(Object.keys(atlas.frames).sort()).toEqual([...allFishFrames()].sort());
  });

  it('lays its frames out without overlaps or overruns', () => {
    expect(atlasProblems(atlas)).toEqual([]);
  });

  it(`fits a ${MAX_SIDE} px texture and ${SHEET_BYTES} bytes`, () => {
    expect(atlas.image).toBe('fish.webp');
    expect(Math.max(atlas.width, atlas.height)).toBeLessThanOrEqual(MAX_SIDE);
    expect(bytes('../fish.webp')).toBeLessThanOrEqual(SHEET_BYTES);
  });

  it('bakes every fish frame at one size, so a look change never resizes the fish', () => {
    const sizes = new Set(Object.values(atlas.frames).map((f) => `${f.w}x${f.h}`));
    expect([...sizes]).toEqual(['228x156']);
  });
});

describe('fish menu icon', () => {
  it(`stays within ${ICON_BYTES} bytes`, () => {
    expect(bytes('../fish-icon.webp')).toBeLessThanOrEqual(ICON_BYTES);
  });
});

describe('fish.glb', () => {
  const file = readFileSync(new URL('../../../../art/fish/fish.glb', import.meta.url));
  const summary = summarizeGlb(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));

  it(`stays within ${MODEL.triangles} triangles and ${MODEL.bytes} bytes`, () => {
    expect(summary.triangles).toBeGreaterThan(0);
    expect(summary.triangles).toBeLessThanOrEqual(MODEL.triangles);
    expect(summary.bytes).toBeLessThanOrEqual(MODEL.bytes);
  });

  it('carries the tail rig and the flick clip the frames were baked from', () => {
    expect(summary.nodes).toEqual(expect.arrayContaining(['Body', 'Tail', 'Fin']));
    expect(summary.animations).toEqual(['Flick']);
  });
});
