import { describe, expect, it } from 'vitest';
import { atlasProblems, parseAtlas } from '../atlas';

function entry(x: number, y: number, w: number, h: number) {
  return {
    frame: { x, y, w, h },
    rotated: false,
    trimmed: false,
    spriteSourceSize: { x: 0, y: 0, w, h },
    sourceSize: { w, h },
  };
}

function sheet(frames: Record<string, ReturnType<typeof entry>>, w = 64, h = 32) {
  return { frames, meta: { image: 'car.webp', format: 'RGBA8888', size: { w, h }, scale: '1' } };
}

describe('parseAtlas', () => {
  it('reads the sheet size, image and every frame rectangle', () => {
    const atlas = parseAtlas(sheet({ a: entry(0, 0, 30, 32), b: entry(32, 0, 30, 32) }));

    expect(atlas).toEqual({
      image: 'car.webp',
      width: 64,
      height: 32,
      frames: { a: { x: 0, y: 0, w: 30, h: 32 }, b: { x: 32, y: 0, w: 30, h: 32 } },
    });
  });

  it('rejects a document without meta', () => {
    expect(() => parseAtlas({ frames: {} })).toThrow('atlas meta');
  });

  it('rejects a frame whose rectangle is not whole pixels', () => {
    expect(() => parseAtlas(sheet({ a: entry(0, 0, 30.5, 32) }))).toThrow('frame a');
  });

  it('rejects a rotated frame, which Phaser would draw sideways', () => {
    expect(() => parseAtlas(sheet({ a: { ...entry(0, 0, 30, 32), rotated: true } }))).toThrow('frame a');
  });
});

describe('atlasProblems', () => {
  it('finds nothing wrong with frames that sit apart inside the sheet', () => {
    expect(atlasProblems(parseAtlas(sheet({ a: entry(0, 0, 30, 32), b: entry(32, 0, 30, 32) })))).toEqual([]);
  });

  it('reports a frame that runs past the sheet edge', () => {
    expect(atlasProblems(parseAtlas(sheet({ a: entry(40, 0, 30, 32) })))).toEqual(['a runs past the sheet edge']);
  });

  it('reports frames that overlap', () => {
    expect(atlasProblems(parseAtlas(sheet({ a: entry(0, 0, 30, 32), b: entry(20, 0, 30, 32) })))).toEqual([
      'a overlaps b',
    ]);
  });
});
