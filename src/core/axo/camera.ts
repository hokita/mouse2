const CAMERA_EASE_MS = 90;

export function cameraGoal(axoX: number, reachRight: number, viewWidth: number): number {
  return Math.max(0, Math.min(reachRight - viewWidth, axoX - viewWidth / 2));
}

export function easeCamera(current: number, goal: number, dtMs: number): number {
  return current + (goal - current) * (1 - Math.exp(-dtMs / CAMERA_EASE_MS));
}
