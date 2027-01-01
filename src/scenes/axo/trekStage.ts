import Phaser from 'phaser';
import type { Point } from '../../core/axo/point';
import { DECOR, FRIEND_SPOTS, GAPS, LOCKS, TREASURE } from '../../core/axo/stages';
import { AREA_WIDTH, LIGHT_BEARER, gapMiddle } from '../../core/axo/trek';
import type { Friend, Lock } from '../../core/axo/trek';
import { prefersReducedMotion } from '../../ui/motion';
import { addProp, addTrek } from './axoArt';
import { createBlockGate } from './blockGate';
import type { BlockGate } from './blockGate';
import { createCave } from './cave';
import type { Cave } from './cave';
import { createStreaks } from './currents';
import type { CurrentStreaks } from './currents';
import { createFriend } from './friend';
import { createLamps } from './lamps';
import type { Lamps } from './lamps';
import { createBoulder, createDoor, createFacesThought, createFish, createThought, stoneScale } from './locks';
import type { FacesThought, ShellDoor, SleepyFish, Thought } from './locks';
import { createKelpGate, createPads } from './pads';
import type { KelpGate, Pads } from './pads';
import { createPearls } from './pearls';
import type { PearlViews } from './pearls';
import { DARK_AREAS, WORLD_DEPTH, createPondBackdrop, placeDecor, placeWalls } from './pondWorld';
import { createRoofGhosts } from './roof';
import type { RoofGhosts } from './roof';

const GROUND_DROP = 36;
const HORN_GLINT_MS = 1100;
const PARTY_BUBBLE_MS = 700;
const THOUGHT_ICON_SCALE = 0.28;
const SMALL_DOOR_SCALE = 0.62;
const SMALL_DOOR_HEIGHT = 200;
const PAD_THOUGHT_SCALE = 0.22;

interface Stone {
  image: Phaser.GameObjects.Image;
  thought: FacesThought;
}

interface FishScene {
  lock: string;
  fish: SleepyFish;
  horn: Phaser.GameObjects.Image;
  thought: Thought;
}

interface AreaCave {
  area: number;
  cave: Cave;
  shells: readonly Phaser.GameObjects.Image[];
}

export interface TrekStage {
  pearls: PearlViews;
  doors: Readonly<Record<string, ShellDoor>>;
  stones: Readonly<Record<string, Stone>>;
  fish: FishScene | null;
  friends: Readonly<Record<Friend, Phaser.GameObjects.Sprite>>;
  pads: Pads;
  kelpGates: Readonly<Record<string, KelpGate>>;
  padThoughts: Readonly<Record<string, Thought>>;
  caves: readonly AreaCave[];
  streaks: CurrentStreaks;
  roofs: Readonly<Record<string, RoofGhosts>>;
  blockGates: Readonly<Record<string, BlockGate>>;
  lamps: Lamps;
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

function buildFish(scene: Phaser.Scene): FishScene | null {
  const lock = LOCKS.find((l) => l.kind === 'fish');
  if (!lock || lock.kind !== 'fish') {
    return null;
  }
  const horn = addTrek(scene, 'conch', lock.horn.x, lock.horn.y + GROUND_DROP).setOrigin(0.5, 1).setDepth(WORLD_DEPTH.pearls);
  if (!prefersReducedMotion()) {
    scene.tweens.add({ targets: horn, scale: horn.scale * 1.1, duration: HORN_GLINT_MS, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
  const thought = createThought(scene, gapMiddle(lock.gap), (at) => addTrek(scene, 'conch', at.x, at.y).setScale(THOUGHT_ICON_SCALE));
  return { lock: lock.id, fish: createFish(scene, lock.fish), horn, thought };
}

function friendDepth(look: Friend): number {
  if (look === LIGHT_BEARER) {
    return WORLD_DEPTH.lit + 0.5;
  }
  return look === 'gold' ? WORLD_DEPTH.decor - 0.5 : WORLD_DEPTH.friend;
}

function doorFor(scene: Phaser.Scene, lock: Lock): ShellDoor | null {
  const scale = lock.gap.bottom - lock.gap.top <= SMALL_DOOR_HEIGHT ? SMALL_DOOR_SCALE : undefined;
  if (lock.kind === 'door') {
    return createDoor(scene, lock.gap, lock.dark ? 'shell' : 'pearl', lock.finds.length, scale);
  }
  if (lock.kind === 'lamps') {
    return createDoor(scene, lock.gap, 'lamp', lock.lamps.length, scale);
  }
  return null;
}

export function buildStage(scene: Phaser.Scene): TrekStage {
  createPondBackdrop(scene);
  placeDecor(scene, DECOR);
  placeWalls(scene, GAPS);
  const treasure = addTrek(scene, 'treasure', TREASURE.x, TREASURE.y + GROUND_DROP + 20).setOrigin(0.5, 1).setDepth(WORLD_DEPTH.pearls);
  partyBubbles(scene, TREASURE);
  const friendOf = (look: Friend): Phaser.GameObjects.Sprite => createFriend(scene, look, FRIEND_SPOTS[look], friendDepth(look), look !== LIGHT_BEARER);
  const friends = { gold: friendOf('gold'), sky: friendOf('sky'), moon: friendOf('moon'), mint: friendOf('mint'), coral: friendOf('coral'), teal: friendOf('teal') };
  const pearls = createPearls(scene);

  const doors: Record<string, ShellDoor> = {};
  const stones: Record<string, Stone> = {};
  const kelpGates: Record<string, KelpGate> = {};
  const padThoughts: Record<string, Thought> = {};
  const roofs: Record<string, RoofGhosts> = {};
  const blockGates: Record<string, BlockGate> = {};
  for (const lock of LOCKS) {
    const door = doorFor(scene, lock);
    if (door) {
      doors[lock.id] = door;
    }
    if (lock.kind === 'push') {
      stones[lock.id] = {
        image: createBoulder(scene, lock.gap, stoneScale(lock.crew.length)),
        thought: createFacesThought(scene, gapMiddle(lock.gap), lock.crew),
      };
    }
    if (lock.kind === 'pads') {
      kelpGates[lock.id] = createKelpGate(scene, lock);
      padThoughts[lock.id] = createThought(scene, gapMiddle(lock.gap), (at) => addTrek(scene, 'padLit', at.x, at.y).setScale(PAD_THOUGHT_SCALE));
    }
    if (lock.kind === 'roof') {
      roofs[lock.id] = createRoofGhosts(scene, lock);
    }
    if (lock.kind === 'blocks') {
      blockGates[lock.id] = createBlockGate(scene, lock);
    }
  }
  const caves = DARK_AREAS.map((area) => ({
    area,
    cave: createCave(scene, area * AREA_WIDTH, AREA_WIDTH),
    shells: LOCKS.filter((lock) => lock.gap.wall === area).flatMap((lock) => (pearls[lock.id] ?? []).map((view) => view.pearl)),
  }));

  return {
    pearls,
    doors,
    stones,
    fish: buildFish(scene),
    friends,
    pads: createPads(scene),
    kelpGates,
    padThoughts,
    caves,
    streaks: createStreaks(scene),
    roofs,
    blockGates,
    lamps: createLamps(scene),
    treasure,
  };
}
