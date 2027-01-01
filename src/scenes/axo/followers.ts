import Phaser from 'phaser';
import { spriteAngle, tailBeat, turn } from '../../core/axo/heading';
import type { Pose } from '../../core/axo/heading';
import { spotBehind } from '../../core/axo/follow';
import type { Point } from '../../core/axo/point';
import { swimThrough } from '../../core/axo/walls';
import type { Rect } from '../../core/axo/walls';

const FOLLOWER_SCALE = 0.42;

interface Follower {
  sprite: Phaser.GameObjects.Sprite;
  pose: Pose;
}

export class Followers {
  private readonly line: Follower[] = [];

  constructor(private readonly scene: Phaser.Scene) {}

  get sprites(): Phaser.GameObjects.Sprite[] {
    return this.line.map((follower) => follower.sprite);
  }

  join(sprite: Phaser.GameObjects.Sprite, depth: number): void {
    this.scene.tweens.killTweensOf(sprite);
    sprite.setDepth(depth);
    this.scene.tweens.add({ targets: sprite, scale: FOLLOWER_SCALE, duration: 300 });
    this.line.push({ sprite, pose: { facing: sprite.flipX ? -1 : 1, pitch: 0 } });
  }

  update(trail: readonly Point[], delta: number, walls: readonly Rect[]): void {
    const seconds = Math.max(delta, 1) / 1000;
    this.line.forEach((follower, index) => {
      const spot = spotBehind(trail, index + 1);
      if (!spot) {
        return;
      }
      const { sprite } = follower;
      const next = swimThrough({ x: sprite.x, y: sprite.y }, spot, delta, walls);
      const velocity = { x: (next.x - sprite.x) / seconds, y: (next.y - sprite.y) / seconds };
      follower.pose = turn(follower.pose, velocity, delta);
      sprite.setPosition(next.x, next.y).setFlipX(follower.pose.facing < 0).setAngle(spriteAngle(follower.pose));
      sprite.anims.timeScale = tailBeat(Math.hypot(velocity.x, velocity.y));
    });
  }
}
