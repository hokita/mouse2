import Phaser from 'phaser';
import type { HintLevel } from '../../core/axo/hint';
import type { Point } from '../../core/axo/point';
import { addProp } from './axoArt';
import { nudge } from './pearls';
import { WORLD_DEPTH } from './pondWorld';

const NUDGE_EVERY_MS = 1800;
const TRAIL_BUBBLES = 5;
const TRAIL_SCALE = 0.22;
const TRAIL_MS = 900;

type Goal = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;

export class HintPrompter {
  private sinceNudgeMs = 0;
  private readonly trail: Phaser.GameObjects.Image[] = [];

  constructor(private readonly scene: Phaser.Scene) {}

  update(delta: number, level: HintLevel, from: Point, goal: Goal | null, toward: Point): void {
    if (level === 'none') {
      this.sinceNudgeMs = 0;
      return;
    }
    this.sinceNudgeMs += delta;
    if (this.sinceNudgeMs < NUDGE_EVERY_MS) {
      return;
    }
    this.sinceNudgeMs = 0;
    if (goal) {
      nudge(this.scene, goal);
    }
    if (level === 'trail') {
      this.blowTrail(from, toward);
    }
  }

  clear(): void {
    this.trail.forEach((bubble) => bubble.destroy());
    this.trail.length = 0;
    this.sinceNudgeMs = 0;
  }

  private blowTrail(from: Point, goal: Point): void {
    for (let i = 1; i <= TRAIL_BUBBLES; i += 1) {
      const t = i / (TRAIL_BUBBLES + 1);
      const bubble = addProp(this.scene, 'bubble', from.x + (goal.x - from.x) * t, from.y + (goal.y - from.y) * t)
        .setScale(0)
        .setDepth(WORLD_DEPTH.pearls);
      this.trail.push(bubble);
      this.scene.tweens.add({
        targets: bubble,
        scale: TRAIL_SCALE,
        alpha: { from: 1, to: 0 },
        y: bubble.y - 20,
        delay: i * 90,
        duration: TRAIL_MS,
        onComplete: () => {
          bubble.destroy();
          this.trail.splice(this.trail.indexOf(bubble), 1);
        },
      });
    }
  }
}
