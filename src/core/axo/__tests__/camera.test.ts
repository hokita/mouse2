import { describe, expect, it } from 'vitest';
import { cameraGoal, easeCamera } from '../camera';

const VIEW = 430;

describe('cameraGoal', () => {
  it('centres Axo', () => {
    expect(cameraGoal(1000, 2150, VIEW)).toBe(1000 - VIEW / 2);
  });

  it('stops at the left end of the pond', () => {
    expect(cameraGoal(50, 2150, VIEW)).toBe(0);
  });

  it('stops at the edge of the open part of the pond', () => {
    expect(cameraGoal(400, 430, VIEW)).toBe(0);
    expect(cameraGoal(800, 860, VIEW)).toBe(430);
  });
});

describe('easeCamera', () => {
  it('moves most of the way in a fifth of a second and never overshoots', () => {
    let x = 0;
    for (let t = 0; t < 200; t += 1000 / 60) {
      x = easeCamera(x, 430, 1000 / 60);
      expect(x).toBeLessThanOrEqual(430);
    }
    expect(x).toBeGreaterThan(300);
  });
});
