import { describe, expect, it } from 'vitest';
import { SPIN_COLUMNS, SPIN_FRAMES, SPIN_PERIOD_MS, spinCell, spinFrameAt } from '../spinSheet';

describe('spinFrameAt', () => {
  it('starts on the shard\'s own start frame', () => {
    expect(spinFrameAt(0, 5)).toBe(5);
  });

  it('steps one frame per slice of the period and wraps around', () => {
    const slice = SPIN_PERIOD_MS / SPIN_FRAMES;
    expect(spinFrameAt(slice, 0)).toBe(1);
    expect(spinFrameAt(slice * (SPIN_FRAMES - 1), 3)).toBe(2);
    expect(spinFrameAt(SPIN_PERIOD_MS * 7, 9)).toBe(9);
  });

  it('stays in range for any start frame and time', () => {
    for (const start of [0, 15, 16, 31, -1]) {
      for (const t of [0, 123, 99_999]) {
        const frame = spinFrameAt(t, start);
        expect(frame).toBeGreaterThanOrEqual(0);
        expect(frame).toBeLessThan(SPIN_FRAMES);
        expect(Number.isInteger(frame)).toBe(true);
      }
    }
  });
});

describe('spinCell', () => {
  it('lays frames out row by row', () => {
    expect(spinCell(0)).toEqual({ column: 0, row: 0 });
    expect(spinCell(SPIN_COLUMNS - 1)).toEqual({ column: SPIN_COLUMNS - 1, row: 0 });
    expect(spinCell(SPIN_COLUMNS)).toEqual({ column: 0, row: 1 });
    expect(spinCell(SPIN_FRAMES - 1).row).toBe(SPIN_FRAMES / SPIN_COLUMNS - 1);
  });
});
