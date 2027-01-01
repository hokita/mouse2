import Phaser from 'phaser';
import { HEIGHT } from '../../gameConfig';
import type { Point } from '../../core/axo/point';
import { prefersReducedMotion } from '../../ui/motion';
import { addTrek } from './axoArt';
import { WORLD_DEPTH } from './pondWorld';

const DARK = 0x050e1e;
const DARK_ALPHA = 0.8;
const LIGHT_KEY = 'axo-cave-light';
const LIGHT_RADIUS = 210;
const LAMP_PULSE_MS = 900;

export interface Cave {
  lamps: readonly Phaser.GameObjects.Image[];
  light(index: number): void;
}

function ensureLightBrush(scene: Phaser.Scene): void {
  if (scene.textures.exists(LIGHT_KEY)) {
    return;
  }
  const size = LIGHT_RADIUS * 2;
  const canvas = scene.textures.createCanvas(LIGHT_KEY, size, size);
  if (!canvas) {
    return;
  }
  const ctx = canvas.getContext();
  const fade = ctx.createRadialGradient(LIGHT_RADIUS, LIGHT_RADIUS, 0, LIGHT_RADIUS, LIGHT_RADIUS, LIGHT_RADIUS);
  fade.addColorStop(0, 'rgba(0,0,0,1)');
  fade.addColorStop(0.55, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, size, size);
  canvas.refresh();
}

export function createCave(scene: Phaser.Scene, left: number, width: number, spots: readonly Point[]): Cave {
  ensureLightBrush(scene);
  const dark = scene.add.renderTexture(left, 0, width, HEIGHT).setOrigin(0, 0).setDepth(WORLD_DEPTH.dark);
  dark.fill(DARK, DARK_ALPHA);
  const lamps = spots.map((spot) => addTrek(scene, 'lampDim', spot.x, spot.y + 36).setOrigin(0.5, 1).setDepth(WORLD_DEPTH.lit));
  if (!prefersReducedMotion()) {
    for (const lamp of lamps) {
      scene.tweens.add({ targets: lamp, alpha: 0.65, duration: LAMP_PULSE_MS, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }
  return {
    lamps,
    light(index: number): void {
      const lamp = lamps[index];
      scene.tweens.killTweensOf(lamp);
      lamp.setFrame('lampLit').setAlpha(1);
      scene.tweens.add({ targets: lamp, scale: lamp.scale * 1.2, duration: 220, yoyo: true, ease: 'Back.easeOut' });
      dark.erase(LIGHT_KEY, spots[index].x - left - LIGHT_RADIUS, spots[index].y - LIGHT_RADIUS);
    },
  };
}
