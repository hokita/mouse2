import Phaser from 'phaser';
import type { Point } from '../../core/axo/point';
import { LOCKS } from '../../core/axo/stages';
import { LIGHT_BEARER, hasLamps } from '../../core/axo/trek';
import { addTrek } from './axoArt';
import { createFacesThought } from './locks';
import type { FacesThought } from './locks';
import { WORLD_DEPTH } from './pondWorld';

const LAMP_SCALE = 0.5;
const LAMP_DROP = 36;
const FLICKER_ALPHA = 0.45;

interface LampView {
  image: Phaser.GameObjects.Image;
  thought: FacesThought;
  lit: boolean;
}

export interface Lamps {
  image(lock: string, index: number): Phaser.GameObjects.Image;
  light(lock: string, index: number): void;
  flicker(lock: string, index: number): void;
}

const key = (lock: string, index: number): string => `${lock}:${index}`;

export function createLamps(scene: Phaser.Scene): Lamps {
  const views = new Map<string, LampView>();
  for (const lock of LOCKS.filter(hasLamps)) {
    lock.lamps.forEach((at: Point, index) => {
      const image = addTrek(scene, 'lampDim', at.x, at.y + LAMP_DROP).setOrigin(0.5, 1).setScale(LAMP_SCALE).setDepth(WORLD_DEPTH.pearls);
      views.set(key(lock.id, index), { image, thought: createFacesThought(scene, { x: at.x + 40, y: at.y - 20 }, [LIGHT_BEARER]), lit: false });
    });
  }
  const viewOf = (lock: string, index: number): LampView => {
    const view = views.get(key(lock, index));
    if (!view) {
      throw new Error(`no lamp ${key(lock, index)}`);
    }
    return view;
  };
  return {
    image: (lock, index) => viewOf(lock, index).image,
    light(lock: string, index: number): void {
      const view = viewOf(lock, index);
      if (view.lit) {
        return;
      }
      view.lit = true;
      view.thought.hide();
      scene.tweens.killTweensOf(view.image);
      view.image.setFrame('lampLit').setAlpha(1);
      scene.tweens.add({ targets: view.image, scale: LAMP_SCALE * 1.2, duration: 220, yoyo: true, ease: 'Back.easeOut' });
    },
    flicker(lock: string, index: number): void {
      const view = viewOf(lock, index);
      if (view.lit) {
        return;
      }
      view.thought.pulse();
      scene.tweens.add({ targets: view.image, alpha: FLICKER_ALPHA, duration: 80, yoyo: true, repeat: 2 });
    },
  };
}
