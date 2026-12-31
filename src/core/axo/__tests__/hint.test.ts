import { describe, expect, it } from 'vitest';
import { HINT_BOB_MS, HINT_TRAIL_MS, hintLevel } from '../hint';

describe('hintLevel', () => {
  it('stays quiet while the child is making progress', () => {
    expect(hintLevel(HINT_BOB_MS - 1)).toBe('none');
  });

  it('makes the goal bob after a short wait', () => {
    expect(hintLevel(HINT_BOB_MS)).toBe('bob');
  });

  it('adds a bubble trail after a longer wait', () => {
    expect(HINT_TRAIL_MS).toBeGreaterThan(HINT_BOB_MS);
    expect(hintLevel(HINT_TRAIL_MS)).toBe('trail');
  });
});
