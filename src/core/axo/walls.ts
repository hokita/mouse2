import { driftAt } from './currents';
import type { Current } from './currents';
import { distance } from './point';
import type { Point } from './point';
import { clampToPond, swimToward } from './swim';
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

function columnsOf(x: number, gaps: readonly Gap[]): Rect[] {
  const sides = { left: x - WALL_HALF, right: x + WALL_HALF };
  const stops = [...gaps].sort((a, b) => a.top - b.top);
  const tops = [-WALL_REACH, ...stops.map((gap) => gap.bottom)];
  const bottoms = [...stops.map((gap) => gap.top), WALL_REACH];
  return tops.map((top, index) => ({ ...sides, top, bottom: bottoms[index] }));
}

export function wallRects(gaps: readonly Gap[], isOpen: (gap: Gap) => boolean): Rect[] {
  const walls = [...new Set(gaps.map((gap) => gap.x))];
  const columns = walls.flatMap((x) => columnsOf(x, gaps.filter((gap) => gap.x === x)));
  return [...columns, ...gaps.filter((gap) => !isOpen(gap)).map(gapRect)];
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

function drift(at: Point, currents: readonly Current[], stepMs: number): Point {
  const push = driftAt(at, currents);
  if (push.x === 0 && push.y === 0) {
    return at;
  }
  return clampToPond({ x: at.x + (push.x * stepMs) / 1000, y: at.y + (push.y * stepMs) / 1000 });
}

export function swimThrough(from: Point, target: Point, dtMs: number, rects: readonly Rect[], currents: readonly Current[] = []): Point {
  let at = from;
  for (let left = dtMs; left > 0; left -= SUB_STEP_MS) {
    const stepMs = Math.min(SUB_STEP_MS, left);
    at = keepOut(drift(swimToward(at, target, stepMs), currents, stepMs), BODY_RADIUS, rects);
  }
  return at;
}

export function touchesRect(points: readonly Point[], rect: Rect, reach: number): boolean {
  return points.some((p) => distance(p, nearestOn(rect, p)) < reach);
}
