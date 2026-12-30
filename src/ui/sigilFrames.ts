import type { EnemyShape } from '../core/rpg/enemies';
import type { HeroId } from '../core/rpg/party';

export const FOE_POSES = ['idle-0', 'idle-1', 'hit'] as const;
export type FoePose = (typeof FOE_POSES)[number];

export const FOE_FRAME_PX = 312;
export const HERO_FRAME_PX = 160;

export function foeFrame(shape: EnemyShape, pose: FoePose): string {
  return `${shape}-${pose}`;
}

export function heroFrame(id: HeroId): string {
  return id;
}
