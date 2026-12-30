import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { atlasProblems, parseAtlas } from '../../../core/atlas';
import { summarizeGlb } from '../../../core/glb';
import { ENEMIES } from '../../../core/rpg/enemies';
import { HEROES } from '../../../core/rpg/party';
import { FOE_FRAME_PX, FOE_POSES, HERO_FRAME_PX, foeFrame, heroFrame } from '../../../ui/sigilFrames';

const MAX_SHEET = 2048;
const KB = 1024;

function atlas(name: string) {
  return parseAtlas(JSON.parse(readFileSync(new URL(`../${name}.json`, import.meta.url), 'utf8')));
}

function webpBytes(name: string) {
  return statSync(new URL(`../${name}.webp`, import.meta.url)).size;
}

function model(name: string) {
  const file = readFileSync(new URL(`../../../../art/sigil/models/${name}.glb`, import.meta.url));
  return summarizeGlb(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
}

describe.each([
  { name: 'sigil-foes', bytes: 450 * KB },
  { name: 'sigil-heroes', bytes: 120 * KB },
])('$name sheet', ({ name, bytes }) => {
  const sheet = atlas(name);

  it('names its own image and has no overlapping or stray frames', () => {
    expect(sheet.image).toBe(`${name}.webp`);
    expect(atlasProblems(sheet)).toEqual([]);
  });

  it(`fits a ${MAX_SHEET} px texture and ${bytes / KB} KB`, () => {
    expect(Math.max(sheet.width, sheet.height)).toBeLessThanOrEqual(MAX_SHEET);
    expect(webpBytes(name)).toBeLessThanOrEqual(bytes);
  });
});

describe('frames the battle asks for', () => {
  const foes = atlas('sigil-foes').frames;
  const heroes = atlas('sigil-heroes').frames;

  it.each(Object.values(ENEMIES).flatMap((def) => FOE_POSES.map((pose) => [def.id, pose] as const)))(
    '%s has a square %s frame',
    (id, pose) => {
      expect(foes[foeFrame(ENEMIES[id].shape, pose)]).toMatchObject({ w: FOE_FRAME_PX, h: FOE_FRAME_PX });
    }
  );

  it.each(Object.values(HEROES).map((def) => def.id))('%s has a square portrait', (id) => {
    expect(heroes[heroFrame(id)]).toMatchObject({ w: HERO_FRAME_PX, h: HERO_FRAME_PX });
  });
});

const ICON_BYTES = 24 * KB;

describe('sigil menu icon', () => {
  it(`stays within ${ICON_BYTES / KB} KB`, () => {
    expect(webpBytes('sigil-icon')).toBeLessThanOrEqual(ICON_BYTES);
  });
});

const BOSS = { triangles: 12000, bytes: 240 * KB };
const CHARACTER = { triangles: 8000, bytes: 160 * KB };

describe.each([
  ...Object.values(ENEMIES).map((def) => ({ name: def.shape, budget: def.tier === 4 ? BOSS : CHARACTER })),
  ...Object.values(HEROES).map((def) => ({ name: def.id, budget: CHARACTER })),
])('$name.glb', ({ name, budget }) => {
  const summary = model(name);

  it('stays within its triangle and byte budget', () => {
    expect(summary.triangles).toBeGreaterThan(0);
    expect(summary.triangles).toBeLessThanOrEqual(budget.triangles);
    expect(summary.bytes).toBeLessThanOrEqual(budget.bytes);
  });

  it('is plain geometry with no textures', () => {
    expect(summary.images).toBe(0);
    expect(summary.textures).toBe(0);
  });
});
