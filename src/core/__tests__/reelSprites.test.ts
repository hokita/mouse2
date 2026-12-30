import { describe, expect, it } from 'vitest';
import { bobberFrameFor, boatFrameFor, readRodTips } from '../reelSprites';

function frame(rodTip?: unknown) {
  return { frame: { x: 0, y: 0, w: 420, h: 252 }, rotated: false, ...(rodTip === undefined ? {} : { rodTip }) };
}

describe('readRodTips', () => {
  it('reads the rod tip of every boat pose', () => {
    const tips = readRodTips({
      frames: { 'boat-idle': frame({ x: 378, y: 18 }), 'boat-cast': frame({ x: 378, y: 18.4 }), 'boat-reel': frame({ x: 377.6, y: 18 }), hook: frame() },
    });
    expect(tips).toEqual({ 'boat-idle': { x: 378, y: 18 }, 'boat-cast': { x: 378, y: 18.4 }, 'boat-reel': { x: 377.6, y: 18 } });
  });

  it('rejects a boat pose without a rod tip', () => {
    expect(() => readRodTips({ frames: { 'boat-idle': frame(), 'boat-cast': frame({ x: 1, y: 1 }), 'boat-reel': frame({ x: 1, y: 1 }) } })).toThrow(
      'boat-idle has no rod tip'
    );
  });

  it('rejects a rod tip that is not a pair of numbers', () => {
    expect(() =>
      readRodTips({ frames: { 'boat-idle': frame({ x: '1', y: 1 }), 'boat-cast': frame({ x: 1, y: 1 }), 'boat-reel': frame({ x: 1, y: 1 }) } })
    ).toThrow('boat-idle has no rod tip');
  });
});

describe('reel poses', () => {
  it.each([
    ['idle', 'boat-idle', 'bobber'],
    ['casting', 'boat-cast', 'bobber'],
    ['waiting', 'boat-idle', 'bobber'],
    ['fighting', 'boat-reel', 'bobber-dip'],
    ['resolving', 'boat-idle', 'bobber'],
    ['done', 'boat-idle', 'bobber'],
  ] as const)('in %s the angler is %s and the float is %s', (phase, boat, bobber) => {
    expect(boatFrameFor(phase)).toBe(boat);
    expect(bobberFrameFor(phase)).toBe(bobber);
  });
});
