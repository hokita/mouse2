import type { Point } from './point';

export type Facing = 1 | -1;

export interface Swimmer extends Point {
  facing: Facing;
}

export const POND = { left: 44, right: 386, top: 190, bottom: 830 } as const;
export const SWIM_SPEED = 260;
export const HEAD_REACH = 38;
const EASE_PER_SECOND = 5;
const SETTLE_PX = 0.5;
const TURN_DEADBAND_PX = 3;

export function clampToPond(p: Point): Point {
  return {
    x: Math.min(POND.right, Math.max(POND.left, p.x)),
    y: Math.min(POND.bottom, Math.max(POND.top, p.y)),
  };
}

function facingFor(current: Facing, dx: number): Facing {
  if (Math.abs(dx) <= TURN_DEADBAND_PX) {
    return current;
  }
  return dx > 0 ? 1 : -1;
}

export function swimToward(swimmer: Swimmer, target: Point, dtMs: number): Swimmer {
  const goal = clampToPond(target);
  const dx = goal.x - swimmer.x;
  const dy = goal.y - swimmer.y;
  const distance = Math.hypot(dx, dy);
  const facing = facingFor(swimmer.facing, dx);
  if (distance <= SETTLE_PX) {
    return { ...goal, facing };
  }
  const seconds = dtMs / 1000;
  const speed = Math.min(SWIM_SPEED, distance * EASE_PER_SECOND);
  const step = Math.min(distance, speed * seconds);
  return { x: swimmer.x + (dx / distance) * step, y: swimmer.y + (dy / distance) * step, facing };
}

export function headOf(swimmer: Swimmer): Point {
  return { x: swimmer.x + swimmer.facing * HEAD_REACH, y: swimmer.y };
}

export function touchPoints(swimmer: Swimmer): Point[] {
  return [headOf(swimmer), { x: swimmer.x, y: swimmer.y }];
}
