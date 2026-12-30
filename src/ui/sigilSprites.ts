import Phaser from 'phaser';
import foesImage from '../assets/sprites/sigil-foes.webp';
import foesData from '../assets/sprites/sigil-foes.json?url';
import heroesImage from '../assets/sprites/sigil-heroes.webp';
import heroesData from '../assets/sprites/sigil-heroes.json?url';

export const SIGIL_FOES = 'sigil-foes';
export const SIGIL_HEROES = 'sigil-heroes';

export function preloadSigilSprites(scene: Phaser.Scene): void {
  scene.load.atlas(SIGIL_FOES, foesImage, foesData);
  scene.load.atlas(SIGIL_HEROES, heroesImage, heroesData);
}
