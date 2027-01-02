export const HAPPY_MS = 1100;

/** A visual pose only: never feed this back into movement or collision. */
export function joyPose(timeMs: number, index: number, happyAgeMs: number, reduced = false): { angle: number; stretch: number } {
  if (reduced) return { angle: 0, stretch: 1 };
  const phase = timeMs / 850 + index * 1.7;
  const happy = happyAgeMs > 0 && happyAgeMs < HAPPY_MS
    ? Math.sin(Math.PI * happyAgeMs / HAPPY_MS) * Math.sin(happyAgeMs / 70)
    : 0;
  return {
    angle: Math.sin(phase) * 2 + happy * 12,
    stretch: 1 + Math.sin(phase) * 0.015 + happy * 0.12,
  };
}

export function celebrates(kind: string): boolean {
  return ['opened', 'join', 'push', 'horn', 'padsPassed', 'roofPassed'].includes(kind);
}
