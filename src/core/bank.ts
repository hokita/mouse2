export const MAX_ROLL = Math.PI / 6;

const ROLL_PER_PIXEL = 0.05;
const SETTLE_TIME_CONSTANT_MS = 110;

export function rollForMove(dx: number): number {
  return Math.max(-MAX_ROLL, Math.min(MAX_ROLL, dx * ROLL_PER_PIXEL));
}

export function settleRoll(roll: number, deltaMs: number): number {
  return roll * Math.exp(-deltaMs / SETTLE_TIME_CONSTANT_MS);
}
