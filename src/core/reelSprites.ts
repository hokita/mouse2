export const REEL_ATLAS = 'reel';

export const BOAT_WIDTH = 140;
export const BOAT_HEIGHT = 84;

export const ROD_TIP_X = 56;
export const ROD_TIP_Y = -36;

export const BOBBER_WIDTH = 26;
export const BOBBER_HEIGHT = 36;

export const HOOK_WIDTH = 18;
export const HOOK_HEIGHT = 26;

export const BOAT_FRAMES = ['boat-idle', 'boat-cast', 'boat-reel'] as const;
export type BoatFrame = (typeof BOAT_FRAMES)[number];

const BOBBER_FRAMES = { rest: 'bobber', dip: 'bobber-dip' } as const;
export const HOOK_FRAME = 'hook';

export const REEL_FRAMES = [...BOAT_FRAMES, BOBBER_FRAMES.rest, BOBBER_FRAMES.dip, HOOK_FRAME] as const;

export type ReelPhase = 'idle' | 'casting' | 'waiting' | 'fighting' | 'resolving' | 'done';

export function boatFrameFor(phase: ReelPhase): BoatFrame {
  if (phase === 'casting') {
    return 'boat-cast';
  }
  return phase === 'fighting' ? 'boat-reel' : 'boat-idle';
}

export function bobberFrameFor(phase: ReelPhase): string {
  return phase === 'fighting' ? BOBBER_FRAMES.dip : BOBBER_FRAMES.rest;
}

export interface RodTip {
  x: number;
  y: number;
}

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readRodTip(frames: Json, name: BoatFrame): RodTip {
  const entry = frames[name];
  const tip = isRecord(entry) ? entry.rodTip : undefined;
  if (!isRecord(tip) || typeof tip.x !== 'number' || typeof tip.y !== 'number') {
    throw new Error(`${name} has no rod tip`);
  }
  return { x: tip.x, y: tip.y };
}

export function readRodTips(json: unknown): Record<BoatFrame, RodTip> {
  const frames = isRecord(json) && isRecord(json.frames) ? json.frames : {};
  return {
    'boat-idle': readRodTip(frames, 'boat-idle'),
    'boat-cast': readRodTip(frames, 'boat-cast'),
    'boat-reel': readRodTip(frames, 'boat-reel'),
  };
}
