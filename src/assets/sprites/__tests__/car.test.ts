import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { atlasProblems, parseAtlas } from '../../../core/atlas';
import { summarizeGlb } from '../../../core/glb';
import {
  ART_DETAIL,
  CAR_ART_HEIGHT,
  CAR_ART_WIDTH,
  PALM_ART_HEIGHT,
  PALM_ART_WIDTH,
  PALM_FRAMES,
  STEER_FRAMES,
  TRAFFIC_LIVERIES,
  playerFrame,
  trafficFrame,
} from '../../../scenes/car/carSprites';

const SHEET_BYTES = 220 * 1024;
const MAX_SIDE = 2048;
const MODEL_BUDGETS = {
  car: { triangles: 12000, bytes: 256 * 1024 },
  'palm-0': { triangles: 4000, bytes: 96 * 1024 },
  'palm-1': { triangles: 4000, bytes: 96 * 1024 },
} as const;

const atlas = parseAtlas(JSON.parse(readFileSync(new URL('../car.json', import.meta.url), 'utf8')));

function model(name: keyof typeof MODEL_BUDGETS) {
  const file = readFileSync(new URL(`../../../../art/car/${name}.glb`, import.meta.url));
  return summarizeGlb(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
}

describe('car sprite sheet', () => {
  it('packs its frames apart and inside the sheet', () => {
    expect(atlasProblems(atlas)).toEqual([]);
    expect(atlas.image).toBe('car.webp');
  });

  it('has the player at every steer angle, one straight frame per traffic livery, and both palms', () => {
    const wanted = [
      ...Array.from({ length: STEER_FRAMES }, (_, i) => playerFrame(i)),
      ...TRAFFIC_LIVERIES.map(trafficFrame),
      ...PALM_FRAMES,
    ];
    expect(Object.keys(atlas.frames).sort()).toEqual(wanted.sort());
  });

  it('turns the player through at least 13 poses so steering does not step', () => {
    expect(STEER_FRAMES).toBeGreaterThanOrEqual(13);
    expect(STEER_FRAMES % 2).toBe(1);
  });

  it('draws every car and palm frame at the art size the game shows it at, times the detail', () => {
    for (const frame of [playerFrame(0), ...TRAFFIC_LIVERIES.map(trafficFrame)]) {
      expect(atlas.frames[frame]).toMatchObject({ w: CAR_ART_WIDTH * ART_DETAIL, h: CAR_ART_HEIGHT * ART_DETAIL });
    }
    for (const palm of PALM_FRAMES) {
      expect(atlas.frames[palm]).toMatchObject({ w: PALM_ART_WIDTH * ART_DETAIL, h: PALM_ART_HEIGHT * ART_DETAIL });
    }
  });

  it(`stays within ${MAX_SIDE} px a side and ${SHEET_BYTES} bytes`, () => {
    expect(Math.max(atlas.width, atlas.height)).toBeLessThanOrEqual(MAX_SIDE);
    expect(statSync(new URL('../car.webp', import.meta.url)).size).toBeLessThanOrEqual(SHEET_BYTES);
  });
});

describe.each(Object.keys(MODEL_BUDGETS) as (keyof typeof MODEL_BUDGETS)[])('art/car/%s.glb', (name) => {
  it('stays within its triangle and byte budget', () => {
    const summary = model(name);
    expect(summary.triangles).toBeGreaterThan(0);
    expect(summary.triangles).toBeLessThanOrEqual(MODEL_BUDGETS[name].triangles);
    expect(summary.bytes).toBeLessThanOrEqual(MODEL_BUDGETS[name].bytes);
  });
});
