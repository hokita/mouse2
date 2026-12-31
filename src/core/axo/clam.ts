import { distance } from './point';
import type { Point } from './point';

export const CLAM_REACH = 44;
export const CLAM_RISE = 90;
export const CLAM_RISE_MS = 700;
const BOB_PX = 6;
const BOB_MS = 1800;

export function opensClam(head: Point, clam: Point): boolean {
  return distance(head, clam) < CLAM_REACH;
}

export function clamPearlOut(openedAtMs: number | null, nowMs: number): boolean {
  return openedAtMs !== null && nowMs - openedAtMs >= CLAM_RISE_MS;
}

export function clamPearlAt(clam: Point, openedAtMs: number | null, nowMs: number): Point {
  if (openedAtMs === null) {
    return { x: clam.x, y: clam.y };
  }
  const since = nowMs - openedAtMs;
  if (since < CLAM_RISE_MS) {
    const eased = Math.sin(((since / CLAM_RISE_MS) * Math.PI) / 2);
    return { x: clam.x, y: clam.y - CLAM_RISE * eased };
  }
  const bob = BOB_PX * Math.sin((2 * Math.PI * (since - CLAM_RISE_MS)) / BOB_MS);
  return { x: clam.x, y: clam.y - CLAM_RISE + bob };
}
