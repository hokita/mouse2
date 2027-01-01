import Phaser from 'phaser';
import type { AxoLook } from '../../core/axo/axoSprites';
import type { Point } from '../../core/axo/point';
import type { Gap } from '../../core/axo/trek';
import { prefersReducedMotion } from '../../ui/motion';
import { addAxolotl, addProp, addTrek } from './axoArt';
import { WORLD_DEPTH } from './pondWorld';

const DOOR_SCALE = 0.8;
const SOCKETS_PER_ROW = 3;
const SOCKET_ROW_GAP = 40;
const DOOR_SLIDE = 140;
const DOOR_OPEN_MS = 900;
const SOCKET_SPREAD = 46;
const SOCKET_SCALE = 0.24;
const SOCKET_FILL_SCALE = 0.28;
const SHELL_SOCKET_SCALE = 0.22;
const SHELL_SOCKET_DIM = 0.35;
const LAMP_SOCKET_SCALE = 0.2;
const BOULDER_ROLL = { x: 170, y: 865, angle: 220, ms: 1200 } as const;
const WOBBLE_DEG = 6;
const WOBBLING = 'wobbling';
const FISH_SCALE = 0.55;
const FISH_SWIM_MS_PER_PX = 2.2;
const SNORE_EVERY_MS = 1600;
const THOUGHT_SCALE = 0.62;
const THOUGHT_RISE = 110;
const THOUGHT_SIDE = 70;
const THOUGHT_ICON_SCALE = 0.2;

export type SocketFill = 'pearl' | 'shell' | 'lamp';

export interface ShellDoor {
  socket(index: number): Point;
  fill(index: number): void;
  open(): void;
}

function middle(gap: Gap): number {
  return (gap.top + gap.bottom) / 2;
}

function socketAt(gap: Gap, count: number, index: number): Point {
  const rows = Math.ceil(count / SOCKETS_PER_ROW);
  const row = Math.floor(index / SOCKETS_PER_ROW);
  const inRow = Math.min(SOCKETS_PER_ROW, count - row * SOCKETS_PER_ROW);
  const column = index - row * SOCKETS_PER_ROW;
  return { x: gap.x + (column - (inRow - 1) / 2) * SOCKET_SPREAD, y: middle(gap) + (row - (rows - 1) / 2) * SOCKET_ROW_GAP };
}

function socketMark(scene: Phaser.Scene, fills: SocketFill, at: Point): Phaser.GameObjects.Image {
  switch (fills) {
    case 'pearl':
      return addProp(scene, 'shell', at.x, at.y).setScale(SOCKET_SCALE).setDepth(WORLD_DEPTH.locks + 0.1);
    case 'shell':
      return addTrek(scene, 'glowShell', at.x, at.y).setScale(SHELL_SOCKET_SCALE).setAlpha(SHELL_SOCKET_DIM).setDepth(WORLD_DEPTH.lit + 0.1);
    case 'lamp':
      return addTrek(scene, 'lampDim', at.x, at.y).setScale(LAMP_SOCKET_SCALE).setDepth(WORLD_DEPTH.locks + 0.1);
  }
}

export function createDoor(scene: Phaser.Scene, gap: Gap, fills: SocketFill, count: number, scale = DOOR_SCALE): ShellDoor {
  const halves = [
    addTrek(scene, 'door', gap.x, gap.top).setOrigin(0.5, 0).setFlipY(true),
    addTrek(scene, 'door', gap.x, gap.bottom).setOrigin(0.5, 1),
  ];
  for (const half of halves) {
    half.setScale(scale).setDepth(WORLD_DEPTH.locks);
  }
  const socket = (index: number): Point => socketAt(gap, count, index);
  const marks: Phaser.GameObjects.Image[] = [];
  for (let i = 0; i < count; i += 1) {
    const at = socket(i);
    marks.push(socketMark(scene, fills, at));
  }
  return {
    socket,
    fill(index: number): void {
      const at = socket(index);
      if (fills === 'shell' || fills === 'lamp') {
        const mark = marks[index];
        mark.setAlpha(1);
        if (fills === 'lamp') {
          mark.setFrame('lampLit');
        }
        scene.tweens.add({ targets: mark, scale: mark.scale * 1.3, duration: 200, yoyo: true });
        return;
      }
      const pearl = addProp(scene, 'pearl', at.x, at.y - 4).setScale(0).setDepth(WORLD_DEPTH.locks + 0.2);
      marks.push(pearl);
      scene.tweens.add({ targets: pearl, scale: SOCKET_FILL_SCALE, duration: 240, ease: 'Back.easeOut' });
    },
    open(): void {
      scene.tweens.add({ targets: [halves[0], ...marks.filter((m) => m.y <= middle(gap))], y: `-=${DOOR_SLIDE}`, alpha: 0, duration: DOOR_OPEN_MS, ease: 'Sine.easeIn', delay: 300 });
      scene.tweens.add({ targets: [halves[1], ...marks.filter((m) => m.y > middle(gap))], y: `+=${DOOR_SLIDE}`, alpha: 0, duration: DOOR_OPEN_MS, ease: 'Sine.easeIn', delay: 300 });
    },
  };
}

export interface Thought {
  show(): void;
  hide(): void;
  pulse(): void;
}

type Icon = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;

export function createThought(scene: Phaser.Scene, near: Point, icon: (at: Point) => Icon, extra: readonly Icon[] = []): Thought {
  const centre = { x: near.x - THOUGHT_SIDE, y: near.y - THOUGHT_RISE };
  const parts: Icon[] = [
    addProp(scene, 'bubble', near.x - THOUGHT_SIDE * 0.25, near.y - THOUGHT_RISE * 0.35).setScale(0.14),
    addProp(scene, 'bubble', near.x - THOUGHT_SIDE * 0.55, near.y - THOUGHT_RISE * 0.6).setScale(0.22),
    addProp(scene, 'bubble', centre.x, centre.y).setScale(THOUGHT_SCALE),
    icon(centre),
  ];
  for (const more of extra) {
    if (!parts.includes(more)) {
      parts.push(more);
    }
  }
  const scales = parts.map((part) => part.scale);
  for (const part of parts) {
    part.setDepth(WORLD_DEPTH.player + 1).setAlpha(0);
  }
  let shown = false;
  return {
    show(): void {
      if (shown) {
        return;
      }
      shown = true;
      parts.forEach((part, index) => {
        part.setScale(0);
        scene.tweens.add({ targets: part, alpha: 1, scale: scales[index], duration: 260, delay: index * 70, ease: 'Back.easeOut' });
      });
    },
    hide(): void {
      if (!shown) {
        return;
      }
      shown = false;
      scene.tweens.add({ targets: parts, alpha: 0, duration: 240 });
    },
    pulse(): void {
      this.show();
      scene.tweens.add({ targets: parts.slice(2), scale: `*=1.15`, duration: 160, yoyo: true, delay: shown ? 0 : 400 });
    },
  };
}

const FACE_SPREAD = 32;
const FACE_ROW_GAP = 30;
const FACE_FADED = 0.35;
const FACES_PER_ROW = 2;

export interface FacesThought extends Thought {
  light(present: readonly AxoLook[]): void;
}

function faceScale(count: number): number {
  if (count === 1) {
    return THOUGHT_ICON_SCALE;
  }
  return count <= FACES_PER_ROW ? THOUGHT_ICON_SCALE * 0.75 : THOUGHT_ICON_SCALE * 0.6;
}

function faceAt(centre: Point, count: number, index: number): Point {
  const rows = Math.ceil(count / FACES_PER_ROW);
  const row = Math.floor(index / FACES_PER_ROW);
  const inRow = Math.min(FACES_PER_ROW, count - row * FACES_PER_ROW);
  const column = index - row * FACES_PER_ROW;
  return { x: centre.x + (column - (inRow - 1) / 2) * FACE_SPREAD, y: centre.y + (row - (rows - 1) / 2) * FACE_ROW_GAP };
}

export function createFacesThought(scene: Phaser.Scene, near: Point, looks: readonly AxoLook[]): FacesThought {
  const faces: Phaser.GameObjects.Sprite[] = [];
  const thought = createThought(scene, near, (centre) => {
    looks.forEach((look, index) => {
      const at = faceAt(centre, looks.length, index);
      faces.push(addAxolotl(scene, look, at.x, at.y).setScale(faceScale(looks.length)));
    });
    return faces[0];
  }, faces);
  return {
    ...thought,
    light(present: readonly AxoLook[]): void {
      faces.forEach((face, index) => face.setAlpha(present.includes(looks[index]) ? 1 : FACE_FADED));
    },
  };
}

export function wobble(scene: Phaser.Scene, target: Phaser.GameObjects.Image): boolean {
  if (target.getData(WOBBLING)) {
    return false;
  }
  target.setData(WOBBLING, true);
  scene.tweens.add({
    targets: target,
    angle: { from: -WOBBLE_DEG, to: WOBBLE_DEG },
    duration: 90,
    yoyo: true,
    repeat: 2,
    onComplete: () => target.setAngle(0).setData(WOBBLING, false),
  });
  return true;
}

const STONE_SCALE_BY_CREW = [0.5, 0.5, 0.62, 0.7, 0.78] as const;

export function stoneScale(crew: number): number {
  return STONE_SCALE_BY_CREW[Math.min(crew, STONE_SCALE_BY_CREW.length - 1)];
}

export function createBoulder(scene: Phaser.Scene, gap: Gap, scale = 0.5): Phaser.GameObjects.Image {
  return addTrek(scene, 'boulder', gap.x, gap.bottom).setOrigin(0.5, 1).setScale(scale).setDepth(WORLD_DEPTH.locks);
}

export function rollAway(scene: Phaser.Scene, boulder: Phaser.GameObjects.Image): void {
  scene.tweens.killTweensOf(boulder);
  boulder.setOrigin(0.5, 0.5).setY(boulder.y - boulder.displayHeight / 2);
  scene.tweens.add({
    targets: boulder,
    x: boulder.x + BOULDER_ROLL.x,
    y: BOULDER_ROLL.y - boulder.displayHeight / 2,
    angle: BOULDER_ROLL.angle,
    duration: BOULDER_ROLL.ms,
    ease: 'Quad.easeOut',
    onComplete: () => boulder.setDepth(WORLD_DEPTH.stone),
  });
}

export interface SleepyFish {
  sprite: Phaser.GameObjects.Image;
  wake(to: Point): void;
  settle(at: Point): void;
}

export function createFish(scene: Phaser.Scene, at: Point): SleepyFish {
  const sprite = addTrek(scene, 'fishSleep', at.x, at.y).setScale(FISH_SCALE).setDepth(WORLD_DEPTH.locks);
  const snoring = prefersReducedMotion()
    ? null
    : scene.time.addEvent({ delay: SNORE_EVERY_MS, loop: true, callback: () => snore(scene, { x: at.x - 60, y: at.y - 30 }) });
  if (!prefersReducedMotion()) {
    scene.tweens.add({ targets: sprite, scaleY: sprite.scaleY * 1.04, duration: SNORE_EVERY_MS / 2, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
  return {
    sprite,
    settle(to: Point): void {
      snoring?.remove();
      scene.tweens.killTweensOf(sprite);
      sprite.setFrame('fishAwake').setFlipX(true).setPosition(to.x, to.y).setScale(FISH_SCALE * 0.8);
    },
    wake(to: Point): void {
      snoring?.remove();
      scene.tweens.killTweensOf(sprite);
      sprite.setFrame('fishAwake').setScale(FISH_SCALE);
      scene.tweens.add({
        targets: sprite,
        scale: FISH_SCALE * 1.15,
        duration: 250,
        yoyo: true,
        repeat: 1,
        onComplete: () => {
          sprite.setFlipX(true);
          scene.tweens.add({
            targets: sprite,
            x: to.x,
            y: to.y,
            scale: FISH_SCALE * 0.8,
            duration: Math.max(2600, Math.abs(to.x - at.x) * FISH_SWIM_MS_PER_PX),
            ease: 'Sine.easeInOut',
            onComplete: () => {
              scene.tweens.add({ targets: sprite, y: to.y - 10, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
            },
          });
        },
      });
    },
  };
}

function snore(scene: Phaser.Scene, from: Point): void {
  const bubble = addProp(scene, 'bubble', from.x, from.y).setScale(0.06).setAlpha(0.9).setDepth(WORLD_DEPTH.locks + 0.2);
  scene.tweens.add({ targets: bubble, y: from.y - 70, x: from.x - 20, scale: 0.2, alpha: 0, duration: 1500, ease: 'Sine.easeOut', onComplete: () => bubble.destroy() });
}

export function sendNotes(scene: Phaser.Scene, from: Point, to: Point, onArrive: () => void): void {
  const NOTES = 4;
  for (let i = 0; i < NOTES; i += 1) {
    const bubble = addProp(scene, 'bubble', from.x, from.y - 20).setScale(0.12).setDepth(WORLD_DEPTH.player + 1);
    scene.tweens.add({
      targets: bubble,
      x: to.x,
      y: to.y - 20 + (i % 2 === 0 ? -20 : 20),
      scale: 0.2,
      duration: 900,
      delay: i * 140,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        bubble.destroy();
        if (i === NOTES - 1) {
          onArrive();
        }
      },
    });
  }
}
