import Phaser from 'phaser';
import type { AxoLook } from '../../core/axo/axoSprites';
import { spriteAngle, tailBeat, turn } from '../../core/axo/heading';
import type { Pose } from '../../core/axo/heading';
import { spotBehind } from '../../core/axo/follow';
import type { Point } from '../../core/axo/point';
import { swimThrough } from '../../core/axo/walls';
import type { Rect } from '../../core/axo/walls';

const FOLLOWER_SCALE = 0.42;
const HOP_MS = 520;

interface Follower {
  look: AxoLook;
  sprite: Phaser.GameObjects.Sprite;
  pose: Pose;
}

export class Followers {
  private readonly line: Follower[] = [];
  private readonly away = new Map<AxoLook, Follower>();

  constructor(private readonly scene: Phaser.Scene, private readonly depth: number) {}

  get sprites(): Phaser.GameObjects.Sprite[] {
    return [...this.line, ...this.away.values()].map((follower) => follower.sprite);
  }

  spriteOf(look: AxoLook): Phaser.GameObjects.Sprite | undefined {
    return (this.line.find((f) => f.look === look) ?? this.away.get(look))?.sprite;
  }

  join(look: AxoLook, sprite: Phaser.GameObjects.Sprite): void {
    this.scene.tweens.killTweensOf(sprite);
    sprite.setDepth(this.depth);
    this.scene.tweens.add({ targets: sprite, scale: FOLLOWER_SCALE, duration: 300 });
    this.line.push({ look, sprite, pose: { facing: sprite.flipX ? -1 : 1, pitch: 0 } });
  }

  sendTo(look: AxoLook, spot: Point, facing: 1 | -1 = 1): void {
    const index = this.line.findIndex((f) => f.look === look);
    if (index === -1) {
      return;
    }
    const [follower] = this.line.splice(index, 1);
    this.away.set(look, follower);
    const { sprite } = follower;
    this.scene.tweens.add({
      targets: sprite,
      x: spot.x,
      y: spot.y,
      angle: 0,
      duration: HOP_MS,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        sprite.setFlipX(facing < 0);
        sprite.anims.timeScale = 0.5;
      },
    });
  }

  callBack(look: AxoLook, via: Point | null = null): void {
    const follower = this.away.get(look);
    if (!follower) {
      return;
    }
    this.away.delete(look);
    this.scene.tweens.killTweensOf(follower.sprite);
    const rejoin = (): void => {
      this.line.push(follower);
    };
    if (!via) {
      rejoin();
      return;
    }
    this.scene.tweens.add({ targets: follower.sprite, x: via.x, y: via.y, duration: HOP_MS, ease: 'Sine.easeInOut', onComplete: rejoin });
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
