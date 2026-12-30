import type Phaser from 'phaser';
import atlasUrl from '../../assets/sprites/car.json?url';
import sheetUrl from '../../assets/sprites/car.webp?url';

export const CAR_SPRITES = 'car-sprites';
export const TRAFFIC_LIVERIES = ['rose', 'violet', 'cyan'] as const;
export type TrafficLivery = (typeof TRAFFIC_LIVERIES)[number];
export const STEER_FRAMES = 13;
export const STRAIGHT = (STEER_FRAMES - 1) / 2;
export const PALM_FRAMES = ['palm-0', 'palm-1'] as const;
export const ART_DETAIL = 3;
export const CAR_WIDTH = 44;
export const CAR_ART_WIDTH = 60;
export const CAR_ART_HEIGHT = 50;
export const PALM_ART_WIDTH = 104;
export const PALM_ART_HEIGHT = 172;

export function playerFrame(steer: number): string {
  return `car-player-${steer}`;
}

export function trafficFrame(livery: TrafficLivery): string {
  return `car-${livery}`;
}

export function loadCarSprites(scene: Phaser.Scene): void {
  if (!scene.textures.exists(CAR_SPRITES)) {
    scene.load.atlas(CAR_SPRITES, sheetUrl, atlasUrl);
  }
}
