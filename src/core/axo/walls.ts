import { distance } from './point';
import type { Point } from './point';
import { swimToward } from './swim';
import { WALL_HALF } from './trek';
import type { Gap } from './trek';

export const BODY_RADIUS = 24;
export const LOCK_REACH = 14;
const SUB_STEP_MS = 8;
const WALL_REACH = 4000;

export interface Rect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export function gapRect(gap: Gap): Rect {
  return { left: gap.x - WALL_HALF, right: gap.x + WALL_HALF, top: gap.top, bottom: gap.bottom };
}

export function wallRects(gaps: readonly Gap[], isOpen: (gap: Gap) => boolean): Rect[] {
  return gaps.flatMap((gap) => {
    const sides = { left: gap.x - WALL_HALF, right: gap.x + WALL_HALF };
    const columns = [
      { ...sides, top: -WALL_REACH, bottom: gap.top },
      { ...sides, top: gap.bottom, bottom: WALL_REACH },
    ];
    return isOpen(gap) ? columns : [...columns, gapRect(gap)];
  });
}

function nearestOn(rect: Rect, p: Point): Point {
  return { x: Math.min(rect.right, Math.max(rect.left, p.x)), y: Math.min(rect.bottom, Math.max(rect.top, p.y)) };
}

function pushOut(p: Point, radius: number, rect: Rect): Point {
  const near = nearestOn(rect, p);
  const gap = distance(p, near);
  if (gap >= radius) {
    return p;
  }
  if (gap > 0) {
    return { x: near.x + ((p.x - near.x) / gap) * radius, y: near.y + ((p.y - near.y) / gap) * radius };
  }
  const exits = [
    { x: rect.left - radius, y: p.y },
    { x: rect.right + radius, y: p.y },
    { x: p.x, y: rect.top - radius },
    { x: p.x, y: rect.bottom + radius },
  ];
  return exits.reduce((best, exit) => (distance(p, exit) < distance(p, best) ? exit : best));
}

export function keepOut(p: Point, radius: number, rects: readonly Rect[]): Point {
  return rects.reduce((at, rect) => pushOut(at, radius, rect), p);
}

export function swimThrough(from: Point, target: Point, dtMs: number, rects: readonly Rect[]): Point {
  let at = from;
  for (let left = dtMs; left > 0; left -= SUB_STEP_MS) {
    at = keepOut(swimToward(at, target, Math.min(SUB_STEP_MS, left)), BODY_RADIUS, rects);
  }
  return at;
}

export function touchesRect(points: readonly Point[], rect: Rect, reach: number): boolean {
  return points.some((p) => distance(p, nearestOn(rect, p)) < reach);
}
