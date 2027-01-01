import Phaser from 'phaser';
import { HEIGHT } from '../../gameConfig';
import { distance } from '../../core/axo/point';
import type { Point } from '../../core/axo/point';
import { WORLD_DEPTH } from './pondWorld';

const DARK = 0x050e1e;
const DARK_ALPHA = 0.9;
const LIGHT_KEY = 'axo-cave-light';
const LIGHT_RADIUS = 210;
const MOVE_PX = 2;
const SEEN_ALPHA = 1;
const TWINKLE = { low: 0.12, high: 0.4, lapMs: 1600 } as const;

export interface Cave {
  update(light: Point, shells: readonly Phaser.GameObjects.Image[], timeMs: number): void;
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

function shellAlpha(shell: Point, light: Point, timeMs: number): number {
  if (distance(shell, light) < LIGHT_RADIUS * 0.75) {
    return SEEN_ALPHA;
  }
  const wave = 0.5 + 0.5 * Math.sin((2 * Math.PI * timeMs) / TWINKLE.lapMs + shell.x);
  return TWINKLE.low + (TWINKLE.high - TWINKLE.low) * wave;
}

export function createCave(scene: Phaser.Scene, left: number, width: number): Cave {
  ensureLightBrush(scene);
  const dark = scene.add.renderTexture(left, 0, width, HEIGHT).setOrigin(0, 0).setDepth(WORLD_DEPTH.dark);
  let litAt: Point | null = null;
  return {
    update(light: Point, shells: readonly Phaser.GameObjects.Image[], timeMs: number): void {
      for (const shell of shells) {
        if (shell.active) {
          shell.setAlpha(shellAlpha(shell, light, timeMs));
        }
      }
      if (litAt && distance(litAt, light) < MOVE_PX) {
        return;
      }
      litAt = { x: light.x, y: light.y };
      dark.clear();
      dark.fill(DARK, DARK_ALPHA);
      dark.erase(LIGHT_KEY, light.x - left - LIGHT_RADIUS, light.y - LIGHT_RADIUS);
    },
  };
}
