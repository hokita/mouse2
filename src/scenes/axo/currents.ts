import Phaser from 'phaser';
import type { Current } from '../../core/axo/currents';
import { POND } from '../../core/axo/swim';
import { prefersReducedMotion } from '../../ui/motion';
import { addProp, addTrek } from './axoArt';
import { WORLD_DEPTH } from './pondWorld';

const EMIT_EVERY_MS = 110;
const STREAK_SCALE = 0.3;
const STREAK_ALPHA = 0.75;
const STREAK_SPEED = 0.35;
const BUBBLE_EVERY = 3;
const BUBBLE_SCALE = 0.1;
const RADIANS_TO_DEGREES = 180 / Math.PI;
const MIN_RUN = 170;

export interface CurrentStreaks {
  update(delta: number, currents: readonly Current[]): void;
}

const visibleSpan = (current: Current) => ({
  top: Math.max(current.top, POND.top - 20),
  bottom: Math.min(current.bottom, POND.bottom + 40),
});

function emit(scene: Phaser.Scene, current: Current, count: number): void {
  const { top, bottom } = visibleSpan(current);
  const speed = Math.hypot(current.push.x, current.push.y) * STREAK_SPEED;
  const dir = { x: current.push.x / Math.hypot(current.push.x, current.push.y), y: current.push.y / Math.hypot(current.push.x, current.push.y) };
  const across = Math.abs(dir.x) > Math.abs(dir.y);
  const length = Math.max(MIN_RUN, across ? current.right - current.left : bottom - top);
  const start = {
    x: across ? (dir.x < 0 ? current.right : current.left) : Phaser.Math.Between(current.left, current.right),
    y: across ? Phaser.Math.Between(top, bottom) : dir.y < 0 ? bottom : top,
  };
  const end = { x: start.x + dir.x * length, y: start.y + dir.y * length };
  const lifeMs = (length / speed) * 1000;
  const angle = Math.atan2(dir.y, dir.x) * RADIANS_TO_DEGREES;
  const streak = addTrek(scene, 'flow', start.x, start.y).setScale(STREAK_SCALE).setAngle(angle).setAlpha(0).setDepth(WORLD_DEPTH.flow);
  scene.tweens.add({ targets: streak, x: end.x, y: end.y, duration: lifeMs, onComplete: () => streak.destroy() });
  scene.tweens.add({ targets: streak, alpha: STREAK_ALPHA, duration: lifeMs / 3, yoyo: true, hold: lifeMs / 3 });
  if (count % BUBBLE_EVERY === 0) {
    const bubble = addProp(scene, 'bubble', start.x, start.y).setScale(BUBBLE_SCALE).setDepth(WORLD_DEPTH.flow);
    scene.tweens.add({ targets: bubble, x: end.x, y: end.y, alpha: 0, duration: lifeMs, onComplete: () => bubble.destroy() });
  }
}

export function createStreaks(scene: Phaser.Scene): CurrentStreaks {
  let sinceMs = 0;
  let count = 0;
  const still = prefersReducedMotion();
  return {
    update(delta: number, currents: readonly Current[]): void {
      sinceMs += delta;
      if (sinceMs < EMIT_EVERY_MS) {
        return;
      }
      sinceMs = 0;
      const view = scene.cameras.main.worldView;
      for (const current of currents) {
        if (current.right < view.left || current.left > view.right) {
          continue;
        }
        count += 1;
        if (!still || count % BUBBLE_EVERY === 0) {
          emit(scene, current, count);
        }
      }
    },
  };
}
