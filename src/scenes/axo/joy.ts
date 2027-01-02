import Phaser from 'phaser';
import { playSfx } from '../../audio/bus';
import { HAPPY_MS, joyPose } from '../../core/axo/joy';
import type { Point } from '../../core/axo/point';
import { prefersReducedMotion } from '../../ui/motion';
import { addProp } from './axoArt';
import { WORLD_DEPTH } from './pondWorld';

/** One bounded burst per reaction, owned and cleaned up by its scene. */
export function happyBubbles(scene: Phaser.Scene, at: Point, depth = WORLD_DEPTH.player + 1, fixed = false, count = 9): void {
  if (prefersReducedMotion()) return;
  for (let index = 0; index < count; index += 1) {
    const angle = index * Math.PI * 2 / count;
    const bubble = addProp(scene, 'bubble', at.x + Math.cos(angle) * 24, at.y + Math.sin(angle) * 16)
      .setScale(0.08 + (index % 3) * 0.025).setAlpha(0.7).setDepth(depth).setScrollFactor(fixed ? 0 : 1);
    scene.tweens.add({
      targets: bubble,
      x: at.x + Math.cos(angle) * 78,
      y: at.y - 65 + Math.sin(angle) * 42,
      alpha: 0,
      duration: 800 + index * 35,
      ease: 'Sine.easeOut',
      onComplete: () => bubble.destroy(),
    });
  }
}

export class PondJoy {
  private startedMs = -Infinity;
  private readonly reduced = prefersReducedMotion();

  constructor(private readonly scene: Phaser.Scene) {}

  cheer(at: Point): void {
    const now = this.scene.time.now;
    if (now - this.startedMs < HAPPY_MS) return;
    this.startedMs = now;
    happyBubbles(this.scene, at);
    playSfx(this.scene, 'axoBubble');
  }

  pose(sprite: Phaser.GameObjects.Sprite, index: number, scale: number, angle = 0): void {
    const pose = joyPose(this.scene.time.now, index, this.scene.time.now - this.startedMs, this.reduced);
    sprite.setScale(scale * pose.stretch, scale / pose.stretch).setAngle(angle + pose.angle);
  }
}
