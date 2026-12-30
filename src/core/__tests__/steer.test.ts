import { describe, expect, it } from 'vitest';
import { LEAN_ATTACK_MS, type LeanState, stepLean, steerFrameIndex } from '../steer';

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

const FRAME_MS = 1000 / 60;

function holdLean(target: number, frames: number): LeanState {
  let state: LeanState = { target: 0, shown: 0 };
  for (let i = 0; i < frames; i++) {
    state = stepLean({ ...state, target }, FRAME_MS, MAX_LEAN);
  }
  return state;
}

describe('stepLean', () => {
  it('turns in over several frames instead of snapping to full lock', () => {
    const first = holdLean(MAX_LEAN, 1);
    expect(first.shown).toBeGreaterThan(0);
    expect(first.shown).toBeLessThan(MAX_LEAN * 0.4);
  });

  it('reaches full lock within the attack time while the steer is held', () => {
    const frames = Math.ceil(LEAN_ATTACK_MS / FRAME_MS);
    expect(holdLean(MAX_LEAN, frames).shown).toBeCloseTo(MAX_LEAN, 2);
    expect(holdLean(-MAX_LEAN, frames).shown).toBeCloseTo(-MAX_LEAN, 2);
  });

  it('never turns past the lean it is chasing', () => {
    let state: LeanState = { target: MAX_LEAN / 4, shown: 0 };
    for (let i = 0; i < 30; i++) {
      state = stepLean(state, FRAME_MS, MAX_LEAN);
      expect(state.shown).toBeLessThanOrEqual(MAX_LEAN / 4);
      expect(state.shown).toBeGreaterThanOrEqual(0);
    }
  });

  it('settles back to straight once the steering stops', () => {
    let state = holdLean(MAX_LEAN, 10);
    for (let i = 0; i < 40; i++) {
      state = stepLean(state, FRAME_MS, MAX_LEAN);
    }
    expect(Math.abs(state.target)).toBeLessThan(0.001);
    expect(Math.abs(state.shown)).toBeLessThan(0.001);
  });
});
