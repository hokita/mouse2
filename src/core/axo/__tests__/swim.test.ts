import { describe, expect, it } from 'vitest';
import { FINGER_LIFT, POND, SWIM_SPEED, clampToPond, fingerTarget, swimToward } from '../swim';
import { PEARL_RADIUS } from '../pickup';
import type { Point } from '../point';

const FRAME_MS = 1000 / 60;

function swimFor(from: Point, to: Point, ms: number): Point {
  let at = from;
  for (let t = 0; t < ms; t += FRAME_MS) {
    at = swimToward(at, to, FRAME_MS);
  }
  return at;
}

function msToSettle(from: Point, to: Point, within: number): number {
  let at = from;
  let t = 0;
  while (Math.hypot(to.x - at.x, to.y - at.y) > within) {
    at = swimToward(at, to, FRAME_MS);
    t += FRAME_MS;
  }
  return t;
}

function dragLag(fingerSpeed: number): { lag: number; settleMs: number } {
  let finger = { x: 100, y: 500 };
  let axo = finger;
  let lag = 0;
  while (finger.x < 340) {
    finger = { x: finger.x + (fingerSpeed * FRAME_MS) / 1000, y: 500 };
    axo = swimToward(axo, finger, FRAME_MS);
    lag = Math.max(lag, finger.x - axo.x);
  }
  return { lag, settleMs: msToSettle(axo, finger, 0.5) };
}

describe('swimToward', () => {
  it('reaches a tap 200 px away within a third of a second', () => {
    expect(msToSettle({ x: 100, y: 500 }, { x: 300, y: 500 }, 10)).toBeLessThanOrEqual(350);
  });

  it('keeps up with a quick finger instead of trailing far behind it', () => {
    expect(dragLag(600).lag).toBeLessThan(40);
  });

  it('stops almost at once when the finger lets go', () => {
    expect(dragLag(600).settleMs).toBeLessThanOrEqual(300);
  });

  it('never swims faster than the top speed', () => {
    const next = swimToward({ x: 50, y: 500 }, { x: 380, y: 500 }, 100);
    expect(next.x - 50).toBeCloseTo(SWIM_SPEED / 10, 5);
  });

  it('never overshoots the target', () => {
    const next = swimToward({ x: 200, y: 400 }, { x: 204, y: 400 }, 1000);
    expect(next.x).toBeLessThanOrEqual(204);
  });

  it('settles exactly on the target once it is a hair away', () => {
    expect(swimToward({ x: 200, y: 400 }, { x: 200.2, y: 400.1 }, FRAME_MS)).toEqual({ x: 200.2, y: 400.1 });
  });

  it('stays inside the pond when the target is outside it', () => {
    expect(swimFor({ x: 200, y: 400 }, { x: -500, y: 2000 }, 5000)).toEqual({ x: POND.left, y: POND.bottom });
  });
});

describe('fingerTarget', () => {
  const press = { x: 200, y: 600 };

  it('goes exactly where the finger tapped', () => {
    expect(fingerTarget(press, press)).toEqual(press);
  });

  it('rises above the fingertip as the finger drags, so the hand does not cover Axo', () => {
    expect(fingerTarget({ x: 240, y: 600 }, press)).toEqual({ x: 240, y: 600 - 20 });
    expect(fingerTarget({ x: 200, y: 400 }, press)).toEqual({ x: 200, y: 400 - FINGER_LIFT });
  });

  it('never rises more than the lift, however far the finger drags', () => {
    expect(fingerTarget({ x: 380, y: 300 }, { x: 60, y: 800 })).toEqual({ x: 380, y: 300 - FINGER_LIFT });
  });

  it('keeps the aim inside the pond near its edges', () => {
    expect(fingerTarget({ x: 10, y: 120 }, { x: 10, y: 400 })).toEqual({ x: POND.left, y: POND.top });
    expect(fingerTarget({ x: 200, y: 930 }, { x: 200, y: 930 })).toEqual({ x: 200, y: POND.bottom });
  });
});

describe('a tap on a pearl', () => {
  it('brings Axo close enough to catch it from wherever Axo rests', () => {
    const pearl = { x: 110, y: 520 };
    const rest = swimFor({ x: 120, y: 400 }, fingerTarget(pearl, pearl), 2000);
    expect(Math.hypot(rest.x - pearl.x, rest.y - pearl.y)).toBeLessThan(PEARL_RADIUS);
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
