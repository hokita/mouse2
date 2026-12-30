import { describe, expect, it } from 'vitest';
import { MAX_ROLL, rollForMove, settleRoll } from '../bank';

describe('rollForMove', () => {
  it('stays level when the ship does not move sideways', () => {
    expect(rollForMove(0)).toBe(0);
  });

  it('banks right for a move right and left for a move left', () => {
    expect(rollForMove(4)).toBeGreaterThan(0);
    expect(rollForMove(-4)).toBeLessThan(0);
    expect(rollForMove(-4)).toBeCloseTo(-rollForMove(4));
  });

  it('grows with the size of the move', () => {
    expect(rollForMove(6)).toBeGreaterThan(rollForMove(2));
  });

  it('never banks past 30 degrees', () => {
    expect(MAX_ROLL).toBeCloseTo(Math.PI / 6);
    expect(rollForMove(500)).toBe(MAX_ROLL);
    expect(rollForMove(-500)).toBe(-MAX_ROLL);
  });
});

describe('settleRoll', () => {
  it('eases toward level', () => {
    const next = settleRoll(MAX_ROLL, 16);
    expect(next).toBeGreaterThan(0);
    expect(next).toBeLessThan(MAX_ROLL);
  });

  it('settles at the same speed at 30 fps and 60 fps', () => {
    let at60 = MAX_ROLL;
    for (let i = 0; i < 6; i += 1) {
      at60 = settleRoll(at60, 1000 / 60);
    }
    let at30 = MAX_ROLL;
    for (let i = 0; i < 3; i += 1) {
      at30 = settleRoll(at30, 1000 / 30);
    }
    expect(at30).toBeCloseTo(at60, 10);
  });

  it('is nearly level a third of a second after the thumb stops', () => {
    expect(Math.abs(settleRoll(-MAX_ROLL, 330))).toBeLessThan(MAX_ROLL * 0.06);
  });
});
