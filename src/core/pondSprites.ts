export const FISH_ATLAS = 'fish';
export const POND_ATLAS = 'pond';

const FISH_LOOKS = ['cyan', 'mint', 'violet', 'rose', 'amber', 'gold'] as const;
export type FishLook = (typeof FISH_LOOKS)[number];

const FISH_WATERS = ['wet', 'dry'] as const;
export type FishWater = (typeof FISH_WATERS)[number];

export const FLICK_FRAMES = 6;
export const FLICK_CYCLE_MS = 2000 / 3;
export const FLICK_FPS = (2 * (FLICK_FRAMES - 1) * 1000) / FLICK_CYCLE_MS;

function fishFrame(look: FishLook, water: FishWater, flick: number): string {
  return `${look}-${water}-${flick}`;
}

export function fishFrames(look: FishLook, water: FishWater): string[] {
  return Array.from({ length: FLICK_FRAMES }, (_, flick) => fishFrame(look, water, flick));
}

export function allFishFrames(): string[] {
  return FISH_LOOKS.flatMap((look) => FISH_WATERS.flatMap((water) => fishFrames(look, water)));
}

const LILY_FRAMES = ['lily-0', 'lily-1', 'lily-2', 'lily-3', 'lily-bloom'] as const;
export type LilyFrame = (typeof LILY_FRAMES)[number];

export const POND_FRAMES = {
  can: 'can',
  reeds: 'reeds',
  lilies: LILY_FRAMES,
} as const;
