import { distance } from './point';
import type { Point } from './point';
import { FRIENDS } from './trek';

export const TRAIL_STEP = 6;
export const FOLLOW_GAP = 70;
const TRAIL_LENGTH = Math.ceil((FRIENDS.length * FOLLOW_GAP) / TRAIL_STEP) + 2;

export function extendTrail(trail: readonly Point[], at: Point): Point[] {
  if (trail.length > 0 && distance(trail[0], at) < TRAIL_STEP) {
    return [...trail];
  }
  return [{ x: at.x, y: at.y }, ...trail].slice(0, TRAIL_LENGTH);
}

export function spotBehind(trail: readonly Point[], place: number): Point | null {
  let left = place * FOLLOW_GAP;
  for (let i = 1; i < trail.length; i += 1) {
    const span = distance(trail[i - 1], trail[i]);
    if (span >= left) {
      const t = left / span;
      return { x: trail[i - 1].x + (trail[i].x - trail[i - 1].x) * t, y: trail[i - 1].y + (trail[i].y - trail[i - 1].y) * t };
    }
    left -= span;
  }
  return null;
}
