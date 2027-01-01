export const AXO_ATLAS = 'axo';
export const AXO_LOOKS = ['pink', 'gold', 'sky', 'mint', 'moon', 'coral', 'teal'] as const;
export type AxoLook = (typeof AXO_LOOKS)[number];
export const PLAYER_LOOK: AxoLook = 'pink';
export const SWIM_FRAMES = 6;

export function swimFrames(look: AxoLook): string[] {
  return Array.from({ length: SWIM_FRAMES }, (_, pose) => `${look}-${pose}`);
}

export function allAxoFrames(): string[] {
  return AXO_LOOKS.flatMap(swimFrames);
}

export const TREK_ATLAS = 'axo-trek';
export const TREK_FRAMES = [
  'wall',
  'door',
  'boulder',
  'fishSleep',
  'fishAwake',
  'conch',
  'lampDim',
  'lampLit',
  'treasure',
  'pad',
  'padLit',
  'gate',
  'glowShell',
  'gateBlock',
  'flow',
] as const;
export type TrekFrame = (typeof TREK_FRAMES)[number];
