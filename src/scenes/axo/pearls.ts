import Phaser from 'phaser';
import type { Point } from '../../core/axo/point';
import { pearlAt } from '../../core/axo/scenes';
import type { PearlSpot } from '../../core/axo/scenes';
import type { FindablePearl } from '../../core/axo/pickup';
import { ART_DETAIL, addProp } from './axoArt';
import { WORLD_DEPTH } from './pondWorld';

const SAND_TOP = 700;
const SHELL_DROP = 16;
const GLINT_MS = 1300;
const FLY_MS = 520;
const NUDGE_PX = 14;

export interface PearlView {
  spot: PearlSpot;
  pearl: Phaser.GameObjects.Image;
  bubble: Phaser.GameObjects.Image | null;
}

export function createPearls(scene: Phaser.Scene, spots: readonly PearlSpot[]): PearlView[] {
  return spots.map((spot) => {
    const onSand = spot.y >= SAND_TOP;
    if (onSand) {
      addProp(scene, 'shell', spot.x, spot.y + SHELL_DROP).setDepth(WORLD_DEPTH.pearls - 0.5);
    }
    const pearl = addProp(scene, 'pearl', spot.x, spot.y).setDepth(WORLD_DEPTH.pearls);
    scene.tweens.add({
      targets: pearl,
      scale: pearl.scale * 1.08,
      duration: GLINT_MS,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    const bubble = onSand ? null : addProp(scene, 'bubble', spot.x, spot.y).setDepth(WORLD_DEPTH.pearls + 0.5);
    return { spot, pearl, bubble };
  });
}

export function placePearls(views: readonly PearlView[], found: readonly boolean[], timeMs: number): void {
  views.forEach((view, index) => {
    if (view.spot.drift === 0 || found[index]) {
      return;
    }
    const at = pearlAt(view.spot, timeMs);
    view.pearl.setPosition(at.x, at.y);
    view.bubble?.setPosition(at.x, at.y);
  });
}

export function findable(views: readonly PearlView[], found: readonly boolean[]): FindablePearl[] {
  return views.map((view, index) => ({ x: view.pearl.x, y: view.pearl.y, found: found[index] }));
}

export function collectPearl(scene: Phaser.Scene, view: PearlView, to: Point, onLanded: () => void): void {
  scene.tweens.killTweensOf(view.pearl);
  if (view.bubble) {
    scene.tweens.add({
      targets: view.bubble,
      scale: view.bubble.scale * 1.6,
      alpha: 0,
      duration: 260,
      onComplete: () => view.bubble?.destroy(),
    });
  }
  view.pearl.setDepth(WORLD_DEPTH.player + 1);
  scene.tweens.add({
    targets: view.pearl,
    x: to.x,
    y: to.y,
    scale: 0.6 / ART_DETAIL,
    duration: FLY_MS,
    ease: 'Cubic.easeInOut',
    onComplete: () => {
      view.pearl.destroy();
      onLanded();
    },
  });
}

export function nudge(scene: Phaser.Scene, target: Phaser.GameObjects.Components.Transform): void {
  scene.tweens.add({ targets: target, y: target.y - NUDGE_PX, duration: 260, yoyo: true, repeat: 1, ease: 'Sine.easeOut' });
}
