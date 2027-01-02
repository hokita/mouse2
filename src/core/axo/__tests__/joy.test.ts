import { describe, expect, it } from 'vitest';
import { HAPPY_MS, joyPose, celebrates } from '../joy';

describe('pond joy', () => {
  it('returns to the idle pose after a finite celebration', () => {
    expect(joyPose(2300, 2, HAPPY_MS)).toEqual(joyPose(2300, 2, -1));
    expect(joyPose(2300, 2, 0)).toEqual(joyPose(2300, 2, -1));
  });
  it('bounds the happy stretch and roll and keeps each idle distinct', () => {
    for (let age = 0; age <= HAPPY_MS; age += 16) {
      const pose = joyPose(age, 1, age);
      expect(Math.abs(pose.angle)).toBeLessThanOrEqual(15);
      expect(pose.stretch).toBeGreaterThanOrEqual(0.86);
      expect(pose.stretch).toBeLessThanOrEqual(1.14);
    }
    expect(joyPose(1000, 0, -1)).not.toEqual(joyPose(1000, 1, -1));
  });
  it('celebrates completed work and a new friend, never bumps or repeat flickers', () => {
    for (const kind of ['opened', 'join', 'push', 'horn', 'padsPassed', 'roofPassed']) expect(celebrates(kind)).toBe(true);
    for (const kind of ['bump', 'flicker', 'find', 'seat', 'lamp', 'roofUp', 'treasure']) expect(celebrates(kind)).toBe(false);
  });
  it('removes decorative motion completely when reduced motion is requested', () => {
    expect(joyPose(300, 1, 300, true)).toEqual({ angle: 0, stretch: 1 });
  });
});
