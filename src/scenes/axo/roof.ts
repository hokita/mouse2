import Phaser from 'phaser';
import type { Friend, RoofLock } from '../../core/axo/trek';
import { addAxolotl } from './axoArt';
import { WORLD_DEPTH } from './pondWorld';

const GHOST_SCALE = 0.36;
const GHOST_MISSING_ALPHA = 0.4;
const GHOST_SHOW_MS = 1800;
const MISSING_TINT = 0xffffff;

export interface RoofGhosts {
  show(present: readonly Friend[]): void;
}

export function createRoofGhosts(scene: Phaser.Scene, lock: RoofLock): RoofGhosts {
  let showing = false;
  return {
    show(present: readonly Friend[]): void {
      if (showing) {
        return;
      }
      showing = true;
      lock.row.forEach((spot, index) => {
        const look = present[index];
        const ghost = addAxolotl(scene, look ?? 'pink', spot.x, spot.y).setScale(GHOST_SCALE).setAlpha(0).setDepth(WORLD_DEPTH.flow + 0.5);
        if (!look) {
          ghost.setTintFill(MISSING_TINT);
        }
        scene.tweens.add({
          targets: ghost,
          alpha: look ? 1 : GHOST_MISSING_ALPHA,
          duration: 240,
          delay: index * 90,
          yoyo: true,
          hold: GHOST_SHOW_MS,
          onComplete: () => ghost.destroy(),
        });
      });
      scene.time.delayedCall(GHOST_SHOW_MS + 900, () => {
        showing = false;
      });
    },
  };
}
