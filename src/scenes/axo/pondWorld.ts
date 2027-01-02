import Phaser from 'phaser';
import { HEIGHT } from '../../gameConfig';
import { habitatAt } from '../../core/axo/habitat';
import { LOCKS } from '../../core/axo/stages';
import { AREA_COUNT, AREA_WIDTH } from '../../core/axo/trek';
import type { Decor, Gap } from '../../core/axo/trek';
import { prefersReducedMotion } from '../../ui/motion';
import { DEPTH } from '../../ui/widgets';
import { ART_DETAIL, POND_IMAGE, addProp, addTrek } from './axoArt';

const BUBBLE_EVERY_MS = 1050;
const BUBBLE_RISE_MS = { min: 5000, max: 7500 };
const BUBBLE_SCALE = { min: 0.1, max: 0.22 };
const BUBBLE_TOP = 150;
const CAVE_TINT = 0x6f7f96;
const WALL_STEP = 330;

export const WORLD_DEPTH = {
  decor: DEPTH.world - 2,
  friend: DEPTH.world - 1,
  stone: DEPTH.world,
  pearls: DEPTH.world + 1,
  locks: DEPTH.world + 1.5,
  walls: DEPTH.world + 2,
  dark: DEPTH.world + 3,
  lit: DEPTH.world + 4,
  flow: DEPTH.world + 5,
  player: DEPTH.world + 6,
} as const;

export const DARK_AREAS: readonly number[] = LOCKS.flatMap((lock) => (lock.kind === 'door' && lock.dark ? [lock.gap.wall] : []));

export function createPondBackdrop(scene: Phaser.Scene): void {
  for (let area = 0; area < AREA_COUNT; area += 1) {
    const tile = scene.add
      .image(area * AREA_WIDTH + AREA_WIDTH / 2, HEIGHT / 2, POND_IMAGE)
      .setDisplaySize(AREA_WIDTH, HEIGHT)
      .setFlipX(area % 2 === 1)
      .setDepth(DEPTH.backdrop);
    const habitat = habitatAt(area);
    tile.setTint(DARK_AREAS.includes(area) ? CAVE_TINT : habitat.tint);
    for (let index = 0; index < 5; index += 1) {
      const x = area * AREA_WIDTH + 32 + index * 83;
      const plant = addProp(scene, habitat.plant, x, 710 + ((area + index) % 3) * 24)
        .setOrigin(0.5, 1)
        .setScale(habitat.plant === 'weedTall' ? 0.4 + (index % 2) * 0.14 : 0.3 + (index % 3) * 0.09)
        .setTint(habitat.sceneryTint)
        .setFlipX((area + index) % 2 === 1)
        .setAlpha(0.5)
        .setDepth(DEPTH.backdrop + 0.2);
      if (habitat.plant === 'weed' || habitat.plant === 'weedTall') swayPlant(scene, plant, area + index);
    }
  }
  if (prefersReducedMotion()) {
    return;
  }
  scene.time.addEvent({ delay: BUBBLE_EVERY_MS, loop: true, callback: () => riseBubble(scene) });
}

function riseBubble(scene: Phaser.Scene): void {
  const view = scene.cameras.main.worldView;
  const x = Phaser.Math.Between(view.left + 20, view.right - 20);
  const bubble = addProp(scene, 'bubble', x, HEIGHT + 20)
    .setScale(Phaser.Math.FloatBetween(BUBBLE_SCALE.min, BUBBLE_SCALE.max))
    .setAlpha(0.8)
    .setDepth(DEPTH.backdrop + 1);
  scene.tweens.add({
    targets: bubble,
    y: BUBBLE_TOP,
    x: x + Phaser.Math.Between(-30, 30),
    alpha: 0,
    duration: Phaser.Math.Between(BUBBLE_RISE_MS.min, BUBBLE_RISE_MS.max),
    ease: 'Sine.easeIn',
    onComplete: () => bubble.destroy(),
  });
}

export function placeDecor(scene: Phaser.Scene, decor: readonly Decor[]): void {
  for (const item of decor) {
    const prop = addProp(scene, item.kind, item.x, item.y)
      .setOrigin(0.5, 1)
      .setFlipX(item.flip)
      .setDepth(item.kind === 'stone' ? WORLD_DEPTH.stone : WORLD_DEPTH.decor);
    if (item.kind === 'weed' || item.kind === 'weedTall') swayPlant(scene, prop, item.x % 7);
  }
}

function stackDown(scene: Phaser.Scene, x: number, from: number, to: number): void {
  for (let top = from; top < to; top += WALL_STEP) {
    const piece = addTrek(scene, 'wall', x, top).setOrigin(0.5, 0).setFlipX(top !== from).setDepth(WORLD_DEPTH.walls);
    if (to < HEIGHT) {
      piece.setCrop(0, 0, piece.width, Math.min(piece.height, (to - top) * ART_DETAIL));
    }
  }
}

export function placeWalls(scene: Phaser.Scene, gaps: readonly Gap[]): void {
  for (const x of new Set(gaps.map((gap) => gap.x))) {
    const stops = gaps.filter((gap) => gap.x === x).sort((a, b) => a.top - b.top);
    const [first] = stops;
    for (let bottom = first.top; bottom > 0; bottom -= WALL_STEP) {
      addTrek(scene, 'wall', x, bottom).setOrigin(0.5, 1).setFlipY(true).setFlipX(bottom !== first.top).setDepth(WORLD_DEPTH.walls);
    }
    stops.forEach((gap, index) => stackDown(scene, x, gap.bottom, stops[index + 1]?.top ?? HEIGHT));
  }
}

function swayPlant(scene: Phaser.Scene, plant: Phaser.GameObjects.Image, phase: number): void {
  if (prefersReducedMotion()) return;
  scene.tweens.add({ targets: plant, angle: { from: -3, to: 3 }, duration: 2200 + (phase % 5) * 170, delay: (phase % 4) * 190, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}
