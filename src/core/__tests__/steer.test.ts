import { describe, expect, it } from 'vitest';
import { steerFrameIndex } from '../steer';

const MAX_LEAN = 0.2;
const FRAMES = 7;

describe('steerFrameIndex', () => {
  it('shows the straight-on frame when the car is not leaning', () => {
    expect(steerFrameIndex(0, MAX_LEAN, FRAMES)).toBe(3);
  });

  it('shows the hardest right turn at full right lean and the hardest left at full left lean', () => {
    expect(steerFrameIndex(MAX_LEAN, MAX_LEAN, FRAMES)).toBe(6);
    expect(steerFrameIndex(-MAX_LEAN, MAX_LEAN, FRAMES)).toBe(0);
  });

  it('steps one frame per third of the lean', () => {
    expect(steerFrameIndex(MAX_LEAN / 3, MAX_LEAN, FRAMES)).toBe(4);
    expect(steerFrameIndex((-2 * MAX_LEAN) / 3, MAX_LEAN, FRAMES)).toBe(1);
  });

  it('holds the end frames past full lean', () => {
    expect(steerFrameIndex(1, MAX_LEAN, FRAMES)).toBe(6);
    expect(steerFrameIndex(-1, MAX_LEAN, FRAMES)).toBe(0);
  });
});
