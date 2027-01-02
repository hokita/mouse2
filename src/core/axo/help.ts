import type { Point } from './point';
import type { Gap } from './trek';

const HELP_SPACING = 44;

export function pushSpots(gap: Gap, count: number): Point[] {
  return Array.from({ length: count }, (_, index) => ({
    x: gap.x - 100 - Math.floor(index / 2) * HELP_SPACING,
    y: (gap.top + gap.bottom) / 2 + (index % 2 === 0 ? -1 : 1) * Math.min(26, (gap.bottom - gap.top) / 4),
  }));
}
