import { distance } from './point';
import type { Point } from './point';

const WAKE_STEP = 24;
const TAIL_OFFSET = 48;

export function wakeStep(previous: Point, at: Point, reduced: boolean): Point | null {
  const span = distance(previous, at);
  if (reduced || span < WAKE_STEP) {
    return null;
  }
  return { x: at.x - ((at.x - previous.x) / span) * TAIL_OFFSET, y: at.y - ((at.y - previous.y) / span) * TAIL_OFFSET };
}
