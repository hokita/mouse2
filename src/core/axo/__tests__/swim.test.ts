import { describe, expect, it } from 'vitest';
import { HEAD_REACH, POND, SWIM_SPEED, clampToPond, headOf, swimToward, touchPoints } from '../swim';

const start = { x: 200, y: 400, facing: 1 as const };

describe('swimToward', () => {
  it('never moves faster than the swim speed', () => {
    const next = swimToward(start, { x: 400, y: 400 }, 100);
    expect(next.x - start.x).toBeCloseTo(SWIM_SPEED / 10, 5);
  });

  it('slows down near the target instead of overshooting it', () => {
    const next = swimToward(start, { x: 204, y: 400 }, 1000);
    expect(next.x).toBeGreaterThan(200);
    expect(next.x).toBeLessThanOrEqual(204);
  });

  it('settles on the target once it is a hair away', () => {
    const next = swimToward(start, { x: 200.2, y: 400.1 }, 16);
    expect(next).toMatchObject({ x: 200.2, y: 400.1 });
  });

  it('turns to face the way it swims', () => {
    expect(swimToward(start, { x: 100, y: 400 }, 16).facing).toBe(-1);
    expect(swimToward({ ...start, facing: -1 }, { x: 300, y: 400 }, 16).facing).toBe(1);
  });

  it('keeps its facing when the target is straight above', () => {
    expect(swimToward({ ...start, facing: -1 }, { x: 201, y: 200 }, 16).facing).toBe(-1);
  });

  it('stays inside the pond when the finger is outside it', () => {
    const next = swimToward(start, { x: -500, y: 2000 }, 60_000);
    expect(next.x).toBe(POND.left);
    expect(next.y).toBe(POND.bottom);
  });
});

describe('clampToPond', () => {
  it('leaves a point inside the pond alone', () => {
    expect(clampToPond({ x: 200, y: 400 })).toEqual({ x: 200, y: 400 });
  });

  it('pulls a point above the pond down below the top bar', () => {
    expect(clampToPond({ x: 200, y: 10 }).y).toBe(POND.top);
  });
});

describe('headOf', () => {
  it('sits ahead of the body on the side it faces', () => {
    expect(headOf({ x: 200, y: 400, facing: 1 })).toEqual({ x: 200 + HEAD_REACH, y: 400 });
    expect(headOf({ x: 200, y: 400, facing: -1 })).toEqual({ x: 200 - HEAD_REACH, y: 400 });
  });
});

describe('touchPoints', () => {
  it('counts both the head and the middle of the body', () => {
    const swimmer = { x: 200, y: 400, facing: -1 as const };
    expect(touchPoints(swimmer)).toEqual([headOf(swimmer), { x: 200, y: 400 }]);
  });
});
