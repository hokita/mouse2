import type { Point } from './point';
import type { Rect } from './walls';

export interface Current extends Rect {
  push: Point;
}

export function insideRect(p: Point, rect: Rect, margin = 0): boolean {
  return p.x > rect.left - margin && p.x < rect.right + margin && p.y > rect.top - margin && p.y < rect.bottom + margin;
}

export function driftAt(p: Point, currents: readonly Current[]): Point {
  return currents.reduce((sum, current) => (insideRect(p, current) ? { x: sum.x + current.push.x, y: sum.y + current.push.y } : sum), { x: 0, y: 0 });
}

export function crossesRect(from: Point, to: Point, rect: Rect, margin = 0): boolean {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  let enter = 0;
  let leave = 1;
  const edges: [number, number][] = [
    [-dx, from.x - (rect.left - margin)],
    [dx, rect.right + margin - from.x],
    [-dy, from.y - (rect.top - margin)],
    [dy, rect.bottom + margin - from.y],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) {
        return false;
      }
      continue;
    }
    const t = q / p;
    if (p < 0) {
      enter = Math.max(enter, t);
    } else {
      leave = Math.min(leave, t);
    }
    if (enter > leave) {
      return false;
    }
  }
  return true;
}
