import { describe, expect, it } from 'vitest';
import { FLICK_CYCLE_MS, FLICK_FPS, FLICK_FRAMES } from '../pondSprites';

describe('fish tail flick', () => {
  it('swings through at least 6 poses so the tail does not step', () => {
    expect(FLICK_FRAMES).toBeGreaterThanOrEqual(6);
  });

  it('plays there and back in the same 667 ms it took with 4 poses at 9 fps', () => {
    const yoyoSteps = 2 * (FLICK_FRAMES - 1);
    expect(FLICK_CYCLE_MS).toBeCloseTo((2 * 3 * 1000) / 9, 0);
    expect((yoyoSteps / FLICK_FPS) * 1000).toBeCloseTo(FLICK_CYCLE_MS, 6);
  });
});
