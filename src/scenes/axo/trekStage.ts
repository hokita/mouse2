import Phaser from 'phaser';
import type { Point } from '../../core/axo/point';
import { AREA_WIDTH, GAPS, TREK, gapMiddle } from '../../core/axo/trek';
import { prefersReducedMotion } from '../../ui/motion';
import { addProp, addTrek } from './axoArt';
import { createCave } from './cave';
import type { Cave } from './cave';
import { createFriend } from './friend';
import { createBoulder, createDoor, createFish, createThought, thoughtOfFriend } from './locks';
import type { ShellDoor, SleepyFish, Thought } from './locks';
import { createPearls } from './pearls';
import type { PearlView } from './pearls';
import { WORLD_DEPTH, createPondBackdrop, placeDecor, placeWalls } from './pondWorld';

const CAVE_AREA = 3;
const GROUND_DROP = 36;
const HORN_GLINT_MS = 1100;
const PARTY_BUBBLE_MS = 700;
const THOUGHT_ICON_SCALE = 0.28;

export interface TrekStage {
  pearls: PearlView[];
  door: ShellDoor;
  gold: Phaser.GameObjects.Sprite;
  boulder: Phaser.GameObjects.Image;
  boulderThought: Thought;
  horn: Phaser.GameObjects.Image;
  fish: SleepyFish;
  fishThought: Thought;
  cave: Cave;
  sky: Phaser.GameObjects.Sprite;
  caveDoor: ShellDoor;
  mint: Phaser.GameObjects.Sprite;
  treasure: Phaser.GameObjects.Image;
}

function partyBubbles(scene: Phaser.Scene, from: Point): void {
  if (prefersReducedMotion()) {
    return;
  }
  scene.time.addEvent({
    delay: PARTY_BUBBLE_MS,
    loop: true,
    callback: () => {
      const x = from.x + Phaser.Math.Between(-50, 50);
      const bubble = addProp(scene, 'bubble', x, from.y - 40).setScale(Phaser.Math.FloatBetween(0.12, 0.26)).setDepth(WORLD_DEPTH.pearls);
      scene.tweens.add({ targets: bubble, y: from.y - 360, x: x + Phaser.Math.Between(-30, 30), alpha: 0, duration: 3200, onComplete: () => bubble.destroy() });
    },
  });
}

export function buildStage(scene: Phaser.Scene): TrekStage {
  createPondBackdrop(scene);
  placeDecor(scene, TREK.decor);
  placeWalls(scene, GAPS);

  const horn = addTrek(scene, 'conch', TREK.horn.x, TREK.horn.y + GROUND_DROP).setOrigin(0.5, 1).setDepth(WORLD_DEPTH.pearls);
  if (!prefersReducedMotion()) {
    scene.tweens.add({ targets: horn, scale: horn.scale * 1.1, duration: HORN_GLINT_MS, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
  const boulder = createBoulder(scene, GAPS[1]);
  const fish = createFish(scene, TREK.fish);
  const treasure = addTrek(scene, 'treasure', TREK.treasure.x, TREK.treasure.y + GROUND_DROP + 20).setOrigin(0.5, 1).setDepth(WORLD_DEPTH.pearls);
  partyBubbles(scene, TREK.treasure);

  return {
    pearls: createPearls(scene, TREK.pearls),
    door: createDoor(scene, GAPS[0], 'pearl', TREK.pearls.length),
    gold: createFriend(scene, 'gold', TREK.gold, WORLD_DEPTH.decor - 0.5),
    boulder,
    boulderThought: createThought(scene, gapMiddle(GAPS[1]), thoughtOfFriend(scene, 'gold')),
    horn,
    fish,
    fishThought: createThought(scene, gapMiddle(GAPS[2]), (at) => addTrek(scene, 'conch', at.x, at.y).setScale(THOUGHT_ICON_SCALE)),
    cave: createCave(scene, CAVE_AREA * AREA_WIDTH, AREA_WIDTH, TREK.lamps),
    sky: createFriend(scene, 'sky', TREK.sky, WORLD_DEPTH.friend),
    caveDoor: createDoor(scene, GAPS[3], 'lamp', TREK.lamps.length),
    mint: createFriend(scene, 'mint', TREK.mint, WORLD_DEPTH.friend),
    treasure,
  };
}
