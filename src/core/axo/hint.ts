export const HINT_BOB_MS = 6000;
export const HINT_TRAIL_MS = 12000;

export type HintLevel = 'none' | 'bob' | 'trail';

export function hintLevel(idleMs: number): HintLevel {
  if (idleMs >= HINT_TRAIL_MS) {
    return 'trail';
  }
  return idleMs >= HINT_BOB_MS ? 'bob' : 'none';
}
