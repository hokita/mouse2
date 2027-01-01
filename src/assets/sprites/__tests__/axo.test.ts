import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { atlasProblems, parseAtlas } from '../../../core/atlas';
import { TREK_FRAMES, allAxoFrames } from '../../../core/axo/axoSprites';
import { summarizeGlb } from '../../../core/glb';

const PROP_FRAMES = ['pearl', 'bubble', 'shell', 'clam', 'stone', 'weed', 'weedTall'];
const SHEETS = {
  axo: { frames: allAxoFrames(), bytes: 350 * 1024, side: 2048 },
  'axo-props': { frames: PROP_FRAMES, bytes: 120 * 1024, side: 1024 },
  'axo-trek': { frames: TREK_FRAMES, bytes: 200 * 1024, side: 2048 },
} as const;
const BACKDROP_BYTES = 160 * 1024;
const MODELS = {
  axo: { triangles: 8000, bytes: 160 * 1024 },
  pearl: { triangles: 1500, bytes: 48 * 1024 },
  bubble: { triangles: 1500, bytes: 48 * 1024 },
  shell: { triangles: 2500, bytes: 64 * 1024 },
  clam: { triangles: 2500, bytes: 64 * 1024 },
  stone: { triangles: 2000, bytes: 48 * 1024 },
  weed: { triangles: 1500, bytes: 48 * 1024 },
  weedTall: { triangles: 1500, bytes: 48 * 1024 },
  wall: { triangles: 12000, bytes: 320 * 1024 },
  door: { triangles: 2500, bytes: 64 * 1024 },
  boulder: { triangles: 6000, bytes: 160 * 1024 },
  fishAwake: { triangles: 4000, bytes: 96 * 1024 },
  conch: { triangles: 2500, bytes: 64 * 1024 },
  lampLit: { triangles: 2500, bytes: 64 * 1024 },
  treasure: { triangles: 8000, bytes: 200 * 1024 },
  pad: { triangles: 2500, bytes: 48 * 1024 },
  gate: { triangles: 4000, bytes: 96 * 1024 },
  glowShell: { triangles: 3000, bytes: 64 * 1024 },
  gateBlock: { triangles: 4000, bytes: 96 * 1024 },
} as const;

describe.each(Object.keys(SHEETS) as (keyof typeof SHEETS)[])('%s sprite sheet', (name) => {
  const sheet = SHEETS[name];
  const atlas = parseAtlas(JSON.parse(readFileSync(new URL(`../${name}.json`, import.meta.url), 'utf8')));

  it('has exactly the frames the game asks for', () => {
    expect(Object.keys(atlas.frames).sort()).toEqual([...sheet.frames].sort());
  });

  it('lays its frames out without overlaps or overruns', () => {
    expect(atlasProblems(atlas)).toEqual([]);
  });

  it('stays within its size and byte budget', () => {
    expect(atlas.image).toBe(`${name}.webp`);
    expect(Math.max(atlas.width, atlas.height)).toBeLessThanOrEqual(sheet.side);
    expect(statSync(new URL(`../${name}.webp`, import.meta.url)).size).toBeLessThanOrEqual(sheet.bytes);
  });
});

describe('axo frames', () => {
  const atlas = parseAtlas(JSON.parse(readFileSync(new URL('../axo.json', import.meta.url), 'utf8')));

  it('bakes every look at one size, so a friend never jumps when it turns', () => {
    const sizes = new Set(allAxoFrames().map((frame) => `${atlas.frames[frame].w}x${atlas.frames[frame].h}`));
    expect(sizes.size).toBe(1);
  });
});

it(`keeps the pond backdrop under ${BACKDROP_BYTES} bytes`, () => {
  expect(statSync(new URL('../axo-pond.webp', import.meta.url)).size).toBeLessThanOrEqual(BACKDROP_BYTES);
});

describe.each(Object.keys(MODELS) as (keyof typeof MODELS)[])('%s.glb', (name) => {
  const budget = MODELS[name];
  const file = readFileSync(new URL(`../../../../art/axo/${name}.glb`, import.meta.url));
  const summary = summarizeGlb(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));

  it(`stays within ${budget.triangles} triangles and ${budget.bytes} bytes`, () => {
    expect(summary.triangles).toBeGreaterThan(0);
    expect(summary.triangles).toBeLessThanOrEqual(budget.triangles);
    expect(summary.bytes).toBeLessThanOrEqual(budget.bytes);
  });
});
