export function steerFrameIndex(lean: number, maxLean: number, frames: number): number {
  const centre = (frames - 1) / 2;
  const share = Math.max(-1, Math.min(1, lean / maxLean));
  return Math.round(centre + share * centre);
}

export const LEAN_ATTACK_MS = 60;
export const LEAN_SETTLE_MS = 110;

export interface LeanState {
  readonly target: number;
  readonly shown: number;
}

function moveToward(current: number, target: number, maxStep: number): number {
  if (Math.abs(target - current) <= maxStep) return target;
  return current + Math.sign(target - current) * maxStep;
}

export function stepLean(state: LeanState, deltaMs: number, maxLean: number): LeanState {
  const shown = moveToward(state.shown, state.target, (maxLean * deltaMs) / LEAN_ATTACK_MS);
  const target = state.target * (1 - Math.min(1, deltaMs / LEAN_SETTLE_MS));
  return { target, shown };
}
