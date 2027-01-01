import { distance } from './point';
import type { Point } from './point';
import { WORLD_WIDTH } from './trek';

const POND_EDGE = 44;
export const POND = { left: POND_EDGE, right: WORLD_WIDTH - POND_EDGE, top: 190, bottom: 830 } as const;
export const SWIM_SPEED = 720;
export const FINGER_LIFT = 56;
const LIFT_PER_DRAG_PX = 0.5;
const CATCH_UP_MS = 60;
const SETTLE_PX = 0.5;

export function clampToPond(p: Point): Point {
  return {
    x: Math.min(POND.right, Math.max(POND.left, p.x)),
    y: Math.min(POND.bottom, Math.max(POND.top, p.y)),
  };
}

export function fingerTarget(finger: Point, press: Point): Point {
  const lift = Math.min(FINGER_LIFT, LIFT_PER_DRAG_PX * distance(finger, press));
  return clampToPond({ x: finger.x, y: finger.y - lift });
}

export function swimToward(from: Point, target: Point, dtMs: number): Point {
  const goal = clampToPond(target);
  const dx = goal.x - from.x;
  const dy = goal.y - from.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= SETTLE_PX) {
    return goal;
  }
  const catchUp = distance * (1 - Math.exp(-dtMs / CATCH_UP_MS));
  const step = Math.min(catchUp, (SWIM_SPEED * dtMs) / 1000);
  return { x: from.x + (dx / distance) * step, y: from.y + (dy / distance) * step };
}
