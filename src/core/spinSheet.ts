export const SPIN_FRAMES = 16;
export const SPIN_COLUMNS = 4;
export const SPIN_PERIOD_MS = 2400;

export function spinFrameAt(elapsedMs: number, startFrame: number): number {
  const step = Math.floor((elapsedMs / SPIN_PERIOD_MS) * SPIN_FRAMES);
  return (((startFrame + step) % SPIN_FRAMES) + SPIN_FRAMES) % SPIN_FRAMES;
}

export function spinCell(frame: number): { column: number; row: number } {
  return { column: frame % SPIN_COLUMNS, row: Math.floor(frame / SPIN_COLUMNS) };
}
