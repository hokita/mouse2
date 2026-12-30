export function steerFrameIndex(lean: number, maxLean: number, frames: number): number {
  const centre = (frames - 1) / 2;
  const share = Math.max(-1, Math.min(1, lean / maxLean));
  return Math.round(centre + share * centre);
}
