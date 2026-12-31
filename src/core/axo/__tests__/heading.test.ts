import { describe, expect, it } from 'vitest';
import { HEAD_REACH, MAX_PITCH, headOf, spriteAngle, tailBeat, touchPoints, turn } from '../heading';
import type { Pose } from '../heading';

const FRAME_MS = 1000 / 60;
const level: Pose = { facing: 1, pitch: 0 };
const deg = (radians: number): number => (radians * 180) / Math.PI;

function turnFor(pose: Pose, vx: number, vy: number, ms: number): Pose {
  let next = pose;
  for (let t = 0; t < ms; t += FRAME_MS) {
    next = turn(next, { x: vx, y: vy }, FRAME_MS);
  }
  return next;
}

describe('turn', () => {
  it('noses up when swimming up and to the right', () => {
    const pose = turnFor(level, 300, -300, 1000);
    expect(pose.facing).toBe(1);
    expect(deg(pose.pitch)).toBeCloseTo(-40, 0);
  });

  it('never tilts past the limit, even swimming straight down', () => {
    expect(turnFor(level, 0, 500, 1000).pitch).toBeCloseTo(MAX_PITCH, 5);
  });

  it('eases into a tilt instead of snapping to it', () => {
    const pose = turn(level, { x: 300, y: 300 }, FRAME_MS);
    expect(pose.pitch).toBeGreaterThan(0);
    expect(pose.pitch).toBeLessThan(MAX_PITCH / 2);
  });

  it('is nearly done turning a fifth of a second in', () => {
    expect(turnFor(level, 300, 300, 200).pitch).toBeGreaterThan(MAX_PITCH * 0.9);
  });

  it('levels out once Axo stops', () => {
    expect(turnFor({ facing: 1, pitch: MAX_PITCH }, 0, 0, 1000).pitch).toBeCloseTo(0, 2);
  });

  it('turns around when swimming the other way with purpose', () => {
    expect(turn(level, { x: -60, y: 0 }, FRAME_MS).facing).toBe(-1);
  });

  it('ignores a small backwards wiggle', () => {
    expect(turn(level, { x: -30, y: 0 }, FRAME_MS).facing).toBe(1);
  });

  it('noses up when swimming up and to the left too', () => {
    const pose = turnFor(level, -300, -300, 1000);
    expect(pose.facing).toBe(-1);
    expect(deg(pose.pitch)).toBeCloseTo(-40, 0);
  });
});

describe('spriteAngle', () => {
  it('rotates a right-facing sprite by its pitch', () => {
    expect(spriteAngle({ facing: 1, pitch: 0.5 })).toBeCloseTo(deg(0.5), 5);
  });

  it('mirrors the rotation for a flipped sprite so the nose still points the same way up or down', () => {
    expect(spriteAngle({ facing: -1, pitch: 0.5 })).toBeCloseTo(-deg(0.5), 5);
  });
});

describe('headOf', () => {
  it('sits ahead of the body on the side it faces', () => {
    expect(headOf({ x: 200, y: 400 }, level)).toEqual({ x: 200 + HEAD_REACH, y: 400 });
    expect(headOf({ x: 200, y: 400 }, { facing: -1, pitch: 0 })).toEqual({ x: 200 - HEAD_REACH, y: 400 });
  });

  it('follows the nose up when Axo tilts', () => {
    const head = headOf({ x: 200, y: 400 }, { facing: -1, pitch: -Math.PI / 6 });
    expect(head.x).toBeCloseTo(200 - HEAD_REACH * Math.cos(Math.PI / 6), 5);
    expect(head.y).toBeCloseTo(400 - HEAD_REACH / 2, 5);
  });
});

describe('touchPoints', () => {
  it('counts the head and the middle of the body', () => {
    const body = { x: 200, y: 400 };
    expect(touchPoints(body, level)).toEqual([headOf(body, level), body]);
  });
});

describe('tailBeat', () => {
  it('idles slowly when Axo is still', () => {
    expect(tailBeat(0)).toBeCloseTo(0.35, 5);
  });

  it('beats at the normal rate at cruising speed', () => {
    expect(tailBeat(260)).toBeCloseTo(1, 5);
  });

  it('beats faster on a quick swipe, up to a limit', () => {
    expect(tailBeat(500)).toBeCloseTo(1.8, 5);
    expect(tailBeat(900)).toBeCloseTo(1.8, 5);
  });
});
