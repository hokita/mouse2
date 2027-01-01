import Phaser from 'phaser';
import { WIDTH } from '../../gameConfig';
import { TREK_ATLAS } from '../../core/axo/axoSprites';
import type { TrekFrame } from '../../core/axo/axoSprites';
import { PALETTE, RADIUS } from '../../ui/theme';
import { DEPTH } from '../../ui/widgets';

const STRIP_Y = 112;
const PITCH = 50;
const ICON = 40;
const PAD = 14;
const RING = 23;
const LATER_ALPHA = 0.35;
const STOPS: readonly TrekFrame[] = ['door', 'boulder', 'fishSleep', 'lampLit', 'treasure'];

export interface ProgressStrip {
  show(done: number): void;
}

export function createProgressStrip(scene: Phaser.Scene): ProgressStrip {
  const width = (STOPS.length - 1) * PITCH + ICON + 2 * PAD;
  const left = WIDTH / 2 - width / 2 + PAD + ICON / 2;
  const bg = scene.add.graphics().setDepth(DEPTH.hud).setScrollFactor(0);
  bg.fillStyle(PALETTE.skyTop, 0.4);
  bg.fillRoundedRect(WIDTH / 2 - width / 2, STRIP_Y - ICON / 2 - 8, width, ICON + 16, RADIUS.card);
  const icons = STOPS.map((frame, index) => {
    const icon = scene.add.image(left + index * PITCH, STRIP_Y, TREK_ATLAS, frame).setDepth(DEPTH.hud + 1).setScrollFactor(0);
    return icon.setScale(Math.min(ICON / icon.width, ICON / icon.height));
  });
  const ring = scene.add.graphics().setDepth(DEPTH.hud + 2).setScrollFactor(0);
  let shown = -1;
  return {
    show(done: number): void {
      if (done === shown) {
        return;
      }
      shown = done;
      icons.forEach((icon, index) => icon.setAlpha(index <= done ? 1 : LATER_ALPHA));
      ring.clear();
      if (done < STOPS.length) {
        ring.lineStyle(3, 0xffffff, 0.95);
        ring.strokeRoundedRect(left + done * PITCH - RING, STRIP_Y - RING, RING * 2, RING * 2, RADIUS.card / 2);
        const current = icons[done];
        scene.tweens.add({ targets: current, scale: current.scale * 1.25, duration: 220, yoyo: true, ease: 'Back.easeOut' });
      }
    },
  };
}
