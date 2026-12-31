import type { Point } from './point';

type Facing = 1 | -1;

export interface Pose {
  facing: Facing;
  pitch: number;
}

export const HEAD_REACH = 38;
export const MAX_PITCH = (40 * Math.PI) / 180;
const TURN_MS = 80;
const FLIP_SPEED = 40;
const LEVEL_SPEED = 20;
const IDLE_BEAT = 0.35;
const CRUISE_SPEED = 260;
const SPRINT_SPEED = 500;
const SPRINT_BEAT = 1.8;

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

function facingFor(current: Facing, velocity: Point): Facing {
  if (velocity.x * current >= -FLIP_SPEED) {
    return current;
  }
  return current === 1 ? -1 : 1;
}

function pitchFor(velocity: Point): number {
  if (Math.hypot(velocity.x, velocity.y) < LEVEL_SPEED) {
    return 0;
  }
  return clamp(Math.atan2(velocity.y, Math.abs(velocity.x)), -MAX_PITCH, MAX_PITCH);
}

export function turn(pose: Pose, velocity: Point, dtMs: number): Pose {
  const ease = 1 - Math.exp(-dtMs / TURN_MS);
  return {
    facing: facingFor(pose.facing, velocity),
    pitch: pose.pitch + (pitchFor(velocity) - pose.pitch) * ease,
  };
}

export function spriteAngle(pose: Pose): number {
  return (pose.facing * pose.pitch * 180) / Math.PI;
}

export function headOf(body: Point, pose: Pose): Point {
  return {
    x: body.x + pose.facing * HEAD_REACH * Math.cos(pose.pitch),
    y: body.y + HEAD_REACH * Math.sin(pose.pitch),
  };
}

export function tailBeat(speed: number): number {
  if (speed <= CRUISE_SPEED) {
    return IDLE_BEAT + ((1 - IDLE_BEAT) * speed) / CRUISE_SPEED;
  }
  return Math.min(SPRINT_BEAT, 1 + ((SPRINT_BEAT - 1) * (speed - CRUISE_SPEED)) / (SPRINT_SPEED - CRUISE_SPEED));
}

export function touchPoints(body: Point, pose: Pose): Point[] {
  return [headOf(body, pose), { x: body.x, y: body.y }];
}
