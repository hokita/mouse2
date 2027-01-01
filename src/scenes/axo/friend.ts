import Phaser from 'phaser';
import type { AxoLook } from '../../core/axo/axoSprites';
import type { Point } from '../../core/axo/point';
import { prefersReducedMotion } from '../../ui/motion';
import { ART_DETAIL, addAxolotl } from './axoArt';

const FRIEND_SCALE = 0.9;
const PEEK_PX = 14;
const PEEK_MS = 1200;
const HOP_PX = 26;

export function createFriend(scene: Phaser.Scene, look: AxoLook, at: Point, depth: number, facingLeft = true): Phaser.GameObjects.Sprite {
  const sprite = addAxolotl(scene, look, at.x, at.y).setScale(FRIEND_SCALE / ART_DETAIL).setFlipX(facingLeft).setDepth(depth);
  if (!prefersReducedMotion()) {
    scene.tweens.add({ targets: sprite, y: at.y - PEEK_PX, duration: PEEK_MS, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
  return sprite;
}

export function greet(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, onDone: () => void): void {
  scene.tweens.killTweensOf(sprite);
  scene.tweens.add({ targets: sprite, y: sprite.y - HOP_PX, duration: 180, yoyo: true, ease: 'Quad.easeOut', onComplete: onDone });
}
