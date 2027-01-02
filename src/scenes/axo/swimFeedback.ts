import Phaser from 'phaser';
import type { Point } from '../../core/axo/point';
import { wakeStep } from '../../core/axo/wake';
import { prefersReducedMotion } from '../../ui/motion';
import { WORLD_DEPTH } from './pondWorld';

const WAKE_POOL = 24;
const WAKE_MS = 450;

interface Ring {
  image: Phaser.GameObjects.Arc;
  age: number;
}

export class SwimFeedback {
  private readonly reduced = prefersReducedMotion();
  private readonly destination: Phaser.GameObjects.Container;
  private readonly rings: Ring[];
  private previous: Point | null = null;
  private next = 0;

  constructor(scene: Phaser.Scene) {
    const circle = scene.add.circle(0, 0, 14).setStrokeStyle(2, 0xedfff6, 0.9);
    const dot = scene.add.circle(0, 0, 3, 0xedfff6, 0.9);
    this.destination = scene.add.container(0, 0, [circle, dot]).setDepth(WORLD_DEPTH.player - 0.1).setVisible(false);
    this.rings = this.reduced ? [] : Array.from({ length: WAKE_POOL }, () => ({
      image: scene.add.circle(0, 0, 6).setStrokeStyle(1.5, 0xe1f7ed, 0.6).setDepth(WORLD_DEPTH.player - 0.2).setVisible(false),
      age: WAKE_MS,
    }));
  }

  aim(at: Point | null): void {
    this.destination.setVisible(at !== null);
    if (at) {
      this.destination.setPosition(at.x, at.y);
    }
  }

  clear(): void {
    this.aim(null);
    this.rings.forEach((ring) => ring.image.setVisible(false));
  }

  update(at: Point, delta: number): void {
    for (const ring of this.rings) {
      ring.age = Math.min(WAKE_MS, ring.age + delta);
      const life = ring.age / WAKE_MS;
      ring.image.setVisible(life < 1).setAlpha((1 - life) * 0.4).setScale(1 + life, 0.55 + life * 0.3);
    }
    if (!this.previous) {
      this.previous = { ...at };
      return;
    }
    const wake = wakeStep(this.previous, at, this.reduced);
    if (!wake) {
      return;
    }
    this.previous = { ...at };
    const ring = this.rings[this.next];
    this.next = (this.next + 1) % this.rings.length;
    ring.age = 0;
    ring.image.setPosition(wake.x, wake.y).setVisible(true).setAlpha(0.4).setScale(1, 0.55);
  }
}
