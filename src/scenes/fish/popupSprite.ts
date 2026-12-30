import Phaser from 'phaser';
import type { PopupKind } from '../../core/popups';
import { FISH_ATLAS, FLICK_FRAMES, POND_ATLAS, POND_FRAMES } from '../../core/pondSprites';
import type { FishLook } from '../../core/pondSprites';
import { FISH_HEIGHT, FISH_WIDTH, TRASH_HEIGHT, TRASH_WIDTH, fishAnimation } from '../../ui/pondTextures';

const CATCH_LOOKS: readonly FishLook[] = ['cyan', 'mint', 'violet', 'rose'];
const RARE_LOOK: FishLook = 'gold';

export function createPopupSprite(scene: Phaser.Scene, kind: PopupKind, x: number, y: number): Phaser.GameObjects.Sprite {
  if (kind === 'trash') {
    return scene.add.sprite(x, y, POND_ATLAS, POND_FRAMES.can).setDisplaySize(TRASH_WIDTH, TRASH_HEIGHT);
  }
  const look = kind === 'rare' ? RARE_LOOK : Phaser.Utils.Array.GetRandom([...CATCH_LOOKS]);
  const sprite = scene.add.sprite(x, y, FISH_ATLAS);
  sprite.play({ key: fishAnimation(scene, look, 'wet'), startFrame: Phaser.Math.Between(0, FLICK_FRAMES - 1) });
  return sprite.setDisplaySize(FISH_WIDTH, FISH_HEIGHT);
}
