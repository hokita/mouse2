import Phaser from 'phaser';
import axoAtlasUrl from '../../assets/sprites/axo.json?url';
import axoSheetUrl from '../../assets/sprites/axo.webp';
import propsAtlasUrl from '../../assets/sprites/axo-props.json?url';
import propsSheetUrl from '../../assets/sprites/axo-props.webp';
import pondUrl from '../../assets/sprites/axo-pond.webp';
import trekAtlasUrl from '../../assets/sprites/axo-trek.json?url';
import trekSheetUrl from '../../assets/sprites/axo-trek.webp';
import { AXO_ATLAS, TREK_ATLAS, swimFrames } from '../../core/axo/axoSprites';
import type { AxoLook, TrekFrame } from '../../core/axo/axoSprites';

export const PROPS_ATLAS = 'axo-props';
export const POND_IMAGE = 'axo-pond';
export const ART_DETAIL = 2;
const SWIM_FPS = 10;

export type PropFrame = 'pearl' | 'bubble' | 'shell' | 'clam' | 'stone' | 'weed' | 'weedTall';

export function loadAxoArt(scene: Phaser.Scene): void {
  scene.load.atlas(AXO_ATLAS, axoSheetUrl, axoAtlasUrl);
  scene.load.atlas(PROPS_ATLAS, propsSheetUrl, propsAtlasUrl);
  scene.load.image(POND_IMAGE, pondUrl);
  scene.load.atlas(TREK_ATLAS, trekSheetUrl, trekAtlasUrl);
}

export function swimAnimation(scene: Phaser.Scene, look: AxoLook): string {
  const key = `axo-swim-${look}`;
  if (!scene.anims.exists(key)) {
    scene.anims.create({
      key,
      frames: swimFrames(look).map((frame) => ({ key: AXO_ATLAS, frame })),
      frameRate: SWIM_FPS,
      repeat: -1,
    });
  }
  return key;
}

export function addAxolotl(scene: Phaser.Scene, look: AxoLook, x: number, y: number): Phaser.GameObjects.Sprite {
  return scene.add
    .sprite(x, y, AXO_ATLAS, swimFrames(look)[0])
    .setScale(1 / ART_DETAIL)
    .play(swimAnimation(scene, look));
}

export function addProp(scene: Phaser.Scene, frame: PropFrame, x: number, y: number): Phaser.GameObjects.Image {
  return scene.add.image(x, y, PROPS_ATLAS, frame).setScale(1 / ART_DETAIL);
}

export function addTrek(scene: Phaser.Scene, frame: TrekFrame, x: number, y: number): Phaser.GameObjects.Image {
  return scene.add.image(x, y, TREK_ATLAS, frame).setScale(1 / ART_DETAIL);
}
