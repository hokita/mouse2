import Phaser from 'phaser';
import type { AxoLook } from '../../core/axo/axoSprites';
import type { Point } from '../../core/axo/point';
import type { Gap } from '../../core/axo/trek';
import { prefersReducedMotion } from '../../ui/motion';
import { addAxolotl, addProp, addTrek } from './axoArt';
import { WORLD_DEPTH } from './pondWorld';

const DOOR_SCALE = 0.8;
const DOOR_SLIDE = 140;
const DOOR_OPEN_MS = 900;
const SOCKET_SPREAD = 46;
const SOCKET_SCALE = 0.24;
const SOCKET_FILL_SCALE = 0.28;
const LAMP_SOCKET_SCALE = 0.2;
const BOULDER_ROLL = { x: 170, y: 865, angle: 220, ms: 1200 } as const;
const WOBBLE_DEG = 6;
const WOBBLING = 'wobbling';
const FISH_SCALE = 0.55;
const SNORE_EVERY_MS = 1600;
const THOUGHT_SCALE = 0.62;
const THOUGHT_RISE = 110;
const THOUGHT_SIDE = 70;
const THOUGHT_ICON_SCALE = 0.2;

export type SocketFill = 'pearl' | 'lamp';

export interface ShellDoor {
  socket(index: number): Point;
  fill(index: number): void;
  open(): void;
}

function middle(gap: Gap): number {
  return (gap.top + gap.bottom) / 2;
}

export function createDoor(scene: Phaser.Scene, gap: Gap, fills: SocketFill, count: number): ShellDoor {
  const seam = middle(gap);
  const halves = [
    addTrek(scene, 'door', gap.x, gap.top).setOrigin(0.5, 0).setFlipY(true),
    addTrek(scene, 'door', gap.x, gap.bottom).setOrigin(0.5, 1),
  ];
  for (const half of halves) {
    half.setScale(DOOR_SCALE).setDepth(WORLD_DEPTH.locks);
  }
  const socket = (index: number): Point => ({ x: gap.x + (index - (count - 1) / 2) * SOCKET_SPREAD, y: seam });
  const marks: Phaser.GameObjects.Image[] = [];
  for (let i = 0; i < count; i += 1) {
    const at = socket(i);
    marks.push(
      fills === 'pearl'
        ? addProp(scene, 'shell', at.x, at.y).setScale(SOCKET_SCALE).setDepth(WORLD_DEPTH.locks + 0.1)
        : addTrek(scene, 'lampDim', at.x, at.y).setScale(LAMP_SOCKET_SCALE).setDepth(WORLD_DEPTH.lit + 0.1)
    );
  }
  return {
    socket,
    fill(index: number): void {
      const at = socket(index);
      if (fills === 'lamp') {
        marks[index].setFrame('lampLit');
        scene.tweens.add({ targets: marks[index], scale: LAMP_SOCKET_SCALE * 1.3, duration: 200, yoyo: true });
        return;
      }
      const pearl = addProp(scene, 'pearl', at.x, at.y - 4).setScale(0).setDepth(WORLD_DEPTH.locks + 0.2);
      marks.push(pearl);
      scene.tweens.add({ targets: pearl, scale: SOCKET_FILL_SCALE, duration: 240, ease: 'Back.easeOut' });
    },
    open(): void {
      scene.tweens.add({ targets: [halves[0], ...marks], y: `-=${DOOR_SLIDE}`, alpha: 0, duration: DOOR_OPEN_MS, ease: 'Sine.easeIn', delay: 300 });
      scene.tweens.add({ targets: halves[1], y: `+=${DOOR_SLIDE}`, alpha: 0, duration: DOOR_OPEN_MS, ease: 'Sine.easeIn', delay: 300 });
    },
  };
}

export interface Thought {
  show(): void;
  hide(): void;
  pulse(): void;
}

export function createThought(scene: Phaser.Scene, near: Point, icon: (at: Point) => Phaser.GameObjects.Image | Phaser.GameObjects.Sprite): Thought {
  const centre = { x: near.x - THOUGHT_SIDE, y: near.y - THOUGHT_RISE };
  const parts = [
    addProp(scene, 'bubble', near.x - THOUGHT_SIDE * 0.25, near.y - THOUGHT_RISE * 0.35).setScale(0.14),
    addProp(scene, 'bubble', near.x - THOUGHT_SIDE * 0.55, near.y - THOUGHT_RISE * 0.6).setScale(0.22),
    addProp(scene, 'bubble', centre.x, centre.y).setScale(THOUGHT_SCALE),
    icon(centre),
  ];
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

export function thoughtOfFriend(scene: Phaser.Scene, look: AxoLook): (at: Point) => Phaser.GameObjects.Sprite {
  return (at) => addAxolotl(scene, look, at.x, at.y).setScale(THOUGHT_ICON_SCALE);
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

export function createBoulder(scene: Phaser.Scene, gap: Gap): Phaser.GameObjects.Image {
  return addTrek(scene, 'boulder', gap.x, gap.bottom).setOrigin(0.5, 1).setDepth(WORLD_DEPTH.locks);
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
            duration: 2600,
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
