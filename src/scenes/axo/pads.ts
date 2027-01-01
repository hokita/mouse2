import Phaser from 'phaser';
import type { Point } from '../../core/axo/point';
import { LOCKS } from '../../core/axo/stages';
import { hasSeats } from '../../core/axo/trek';
import type { PadsLock } from '../../core/axo/trek';
import { addTrek } from './axoArt';
import { WORLD_DEPTH } from './pondWorld';

const PAD_SCALE = 0.5;
const PAD_SINK = 30;
const GATE_SCALE = 0.5;
const GATE_SLIDE = 150;
const GATE_MS = 450;
const SEAT_RISE = 26;

export interface Pads {
  seat(lock: string, index: number): Point;
  light(lock: string, index: number, on: boolean): void;
  pad(lock: string, index: number): Phaser.GameObjects.Image;
}

const key = (lock: string, index: number): string => `${lock}:${index}`;

export function createPads(scene: Phaser.Scene): Pads {
  const images = new Map<string, Phaser.GameObjects.Image>();
  const spots = new Map<string, Point>();
  const lit = new Map<string, boolean>();
  for (const lock of LOCKS.filter(hasSeats)) {
    lock.pads.forEach((at, index) => {
      images.set(key(lock.id, index), addTrek(scene, 'pad', at.x, at.y + PAD_SINK).setOrigin(0.5, 1).setScale(PAD_SCALE).setDepth(WORLD_DEPTH.pearls - 0.5));
      spots.set(key(lock.id, index), at);
    });
  }
  const imageOf = (lock: string, index: number): Phaser.GameObjects.Image => {
    const image = images.get(key(lock, index));
    if (!image) {
      throw new Error(`no pad ${key(lock, index)}`);
    }
    return image;
  };
  return {
    pad: imageOf,
    seat(lock: string, index: number): Point {
      const at = spots.get(key(lock, index)) ?? { x: 0, y: 0 };
      return { x: at.x, y: at.y - SEAT_RISE };
    },
    light(lock: string, index: number, on: boolean): void {
      if ((lit.get(key(lock, index)) ?? false) === on) {
        return;
      }
      lit.set(key(lock, index), on);
      const image = imageOf(lock, index);
      image.setFrame(on ? 'padLit' : 'pad');
      scene.tweens.add({ targets: image, scaleY: PAD_SCALE * 0.9, duration: 90, yoyo: true });
    },
  };
}

export interface KelpGate {
  hold(held: readonly boolean[]): void;
}

export function createKelpGate(scene: Phaser.Scene, lock: PadsLock): KelpGate {
  const { gap } = lock;
  const count = lock.pads.length;
  const height = (gap.bottom - gap.top) / count;
  const middle = (gap.top + gap.bottom) / 2;
  const parts = Array.from({ length: count }, (_, index) => {
    const top = gap.top + index * height;
    const upper = top + height / 2 <= middle;
    const part = addTrek(scene, 'gate', gap.x, upper ? top : top + height).setOrigin(0.5, upper ? 0 : 1).setFlipY(upper).setDepth(WORLD_DEPTH.locks);
    part.setScale(GATE_SCALE, height / part.height);
    return { part, home: part.y, away: part.y + (upper ? -GATE_SLIDE : GATE_SLIDE), open: false };
  });
  return {
    hold(held: readonly boolean[]): void {
      parts.forEach((slot, index) => {
        const open = held[index] ?? false;
        if (slot.open === open) {
          return;
        }
        slot.open = open;
        scene.tweens.killTweensOf(slot.part);
        scene.tweens.add({ targets: slot.part, y: open ? slot.away : slot.home, duration: GATE_MS, ease: open ? 'Back.easeOut' : 'Sine.easeIn' });
      });
    },
  };
}
