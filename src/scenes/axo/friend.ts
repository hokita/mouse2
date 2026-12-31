import Phaser from 'phaser';
import { WIDTH } from '../../gameConfig';
import type { Friend } from '../../core/axo/scenes';
import { ART_DETAIL, addAxolotl } from './axoArt';
import { WORLD_DEPTH } from './pondWorld';

const HIDE_DROP = 30;
const FRIEND_SCALE = 0.9;
const REVEAL_MS = 1000;
const TWIRL_MS = 800;
const LEAVE_MS = 1400;
const LEAVE_PAST = 180;

export function createFriend(scene: Phaser.Scene, friend: Friend): Phaser.GameObjects.Sprite {
  return addAxolotl(scene, friend.look, friend.rock.x, friend.rock.y - HIDE_DROP)
    .setScale(FRIEND_SCALE / ART_DETAIL)
    .setFlipX(friend.rock.x > WIDTH / 2)
    .setDepth(WORLD_DEPTH.friend);
}

export function revealFriend(scene: Phaser.Scene, sprite: Phaser.GameObjects.Sprite, friend: Friend, onOut: () => void): void {
  scene.tweens.add({
    targets: sprite,
    x: friend.meet.x,
    y: friend.meet.y,
    duration: REVEAL_MS,
    ease: 'Sine.easeInOut',
    onComplete: () => {
      sprite.setDepth(WORLD_DEPTH.player - 0.5);
      scene.tweens.add({ targets: sprite, y: friend.meet.y - 8, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      onOut();
    },
  });
}

export function celebrate(scene: Phaser.Scene, pair: readonly Phaser.GameObjects.Sprite[], onGone: () => void): void {
  for (const sprite of pair) {
    scene.tweens.killTweensOf(sprite);
  }
  scene.tweens.add({
    targets: pair,
    angle: 360,
    duration: TWIRL_MS,
    ease: 'Cubic.easeInOut',
    onComplete: () => {
      pair.forEach((sprite) => sprite.setAngle(0).setFlipX(false));
      scene.tweens.add({
        targets: pair,
        x: WIDTH + LEAVE_PAST,
        duration: LEAVE_MS,
        ease: 'Sine.easeIn',
        onComplete: onGone,
      });
    },
  });
}
