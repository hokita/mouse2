import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { atlasProblems, parseAtlas } from '../../../core/atlas';
import { summarizeGlb } from '../../../core/glb';
import {
  BOAT_FRAMES,
  BOAT_HEIGHT,
  BOAT_WIDTH,
  BOBBER_HEIGHT,
  BOBBER_WIDTH,
  HOOK_HEIGHT,
  HOOK_WIDTH,
  REEL_FRAMES,
  ROD_TIP_X,
  ROD_TIP_Y,
  readRodTips,
} from '../../../core/reelSprites';

const SHEET_BYTES = 120 * 1024;
const MODELS = {
  boat: { triangles: 8000, bytes: 256 * 1024 },
  bobber: { triangles: 2000, bytes: 64 * 1024 },
  hook: { triangles: 2000, bytes: 64 * 1024 },
} as const;

const json: unknown = JSON.parse(readFileSync(new URL('../reel.json', import.meta.url), 'utf8'));

describe('reel sprite sheet', () => {
  const atlas = parseAtlas(json);

  it('has every boat pose, both bobber frames and the hook', () => {
    expect(Object.keys(atlas.frames).sort()).toEqual([...REEL_FRAMES].sort());
  });

  it('lays its frames out without overlaps or overruns', () => {
    expect(atlasProblems(atlas)).toEqual([]);
  });

  it(`fits 1024 x 512 and ${SHEET_BYTES} bytes`, () => {
    expect(atlas.image).toBe('reel.webp');
    expect(atlas.width).toBeLessThanOrEqual(1024);
    expect(atlas.height).toBeLessThanOrEqual(512);
    expect(statSync(new URL('../reel.webp', import.meta.url)).size).toBeLessThanOrEqual(SHEET_BYTES);
  });

  it.each([
    ['boat-idle', BOAT_WIDTH, BOAT_HEIGHT],
    ['bobber', BOBBER_WIDTH, BOBBER_HEIGHT],
    ['hook', HOOK_WIDTH, HOOK_HEIGHT],
  ])('bakes %s at three times its on-screen size', (name, width, height) => {
    expect(atlas.frames[name]).toMatchObject({ w: width * 3, h: height * 3 });
  });
});

describe('rod tip', () => {
  const atlas = parseAtlas(json);
  const tips = readRodTips(json);

  it.each([...BOAT_FRAMES])('sits at ROD_TIP_X, ROD_TIP_Y in %s, where the line is tied', (frame) => {
    const { w, h } = atlas.frames[frame];
    const scale = w / BOAT_WIDTH;
    expect(tips[frame].x).toBeCloseTo(w / 2 + ROD_TIP_X * scale, -0.5);
    expect(tips[frame].y).toBeCloseTo(h / 2 + ROD_TIP_Y * scale, -0.5);
  });
});

describe.each(Object.keys(MODELS) as (keyof typeof MODELS)[])('%s.glb', (name) => {
  const budget = MODELS[name];
  const file = readFileSync(new URL(`../../../../art/boat/${name}.glb`, import.meta.url));
  const summary = summarizeGlb(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));

  it(`stays within ${budget.triangles} triangles and ${budget.bytes} bytes`, () => {
    expect(summary.triangles).toBeGreaterThan(0);
    expect(summary.triangles).toBeLessThanOrEqual(budget.triangles);
    expect(summary.bytes).toBeLessThanOrEqual(budget.bytes);
  });
});
