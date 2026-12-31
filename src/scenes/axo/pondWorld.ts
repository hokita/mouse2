import Phaser from 'phaser';
import { WIDTH, HEIGHT } from '../../gameConfig';
import type { Decor } from '../../core/axo/scenes';
import { prefersReducedMotion } from '../../ui/motion';
import { DEPTH } from '../../ui/widgets';
import { POND_IMAGE, addProp } from './axoArt';

const BUBBLE_EVERY_MS = 1400;
const BUBBLE_RISE_MS = { min: 5000, max: 7500 };
const BUBBLE_SCALE = { min: 0.1, max: 0.22 };
const BUBBLE_TOP = 150;

export const WORLD_DEPTH = {
  decor: DEPTH.world - 2,
  friend: DEPTH.world - 1,
  stone: DEPTH.world,
  pearls: DEPTH.world + 1,
  player: DEPTH.world + 2,
} as const;

export function createPondBackdrop(scene: Phaser.Scene): void {
  scene.add.image(WIDTH / 2, HEIGHT / 2, POND_IMAGE).setDisplaySize(WIDTH, HEIGHT).setDepth(DEPTH.backdrop);
  if (prefersReducedMotion()) {
    return;
  }
  scene.time.addEvent({ delay: BUBBLE_EVERY_MS, loop: true, callback: () => riseBubble(scene) });
}

function riseBubble(scene: Phaser.Scene): void {
  const x = Phaser.Math.Between(20, WIDTH - 20);
  const bubble = addProp(scene, 'bubble', x, HEIGHT + 20)
    .setScale(Phaser.Math.FloatBetween(BUBBLE_SCALE.min, BUBBLE_SCALE.max))
    .setAlpha(0.8)
    .setDepth(DEPTH.backdrop + 1);
  scene.tweens.add({
    targets: bubble,
    y: BUBBLE_TOP,
    x: x + Phaser.Math.Between(-30, 30),
    alpha: 0,
    duration: Phaser.Math.Between(BUBBLE_RISE_MS.min, BUBBLE_RISE_MS.max),
    ease: 'Sine.easeIn',
    onComplete: () => bubble.destroy(),
  });
}

export function placeDecor(scene: Phaser.Scene, decor: readonly Decor[]): void {
  for (const item of decor) {
    addProp(scene, item.kind, item.x, item.y)
      .setOrigin(0.5, 1)
      .setFlipX(item.flip)
      .setDepth(item.kind === 'stone' ? WORLD_DEPTH.stone : WORLD_DEPTH.decor);
  }
}
