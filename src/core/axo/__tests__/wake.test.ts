import { describe, expect, it } from 'vitest';
import { wakeStep } from '../wake';

describe('wake spacing', () => {
  it('does not emit at rest or before 24 pixels', () => {
    expect(wakeStep({ x: 100, y: 400 }, { x: 100, y: 400 }, false)).toBeNull();
    expect(wakeStep({ x: 100, y: 400 }, { x: 123, y: 400 }, false)).toBeNull();
  });
  it('places a wake behind the direction of travel', () => {
    expect(wakeStep({ x: 100, y: 400 }, { x: 124, y: 400 }, false)).toEqual({ x: 76, y: 400 });
    expect(wakeStep({ x: 100, y: 400 }, { x: 100, y: 424 }, false)).toEqual({ x: 100, y: 376 });
  });
  it('disables optional wake movement in reduced motion', () => {
    expect(wakeStep({ x: 100, y: 400 }, { x: 200, y: 400 }, true)).toBeNull();
  });
});
