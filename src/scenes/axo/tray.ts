import Phaser from 'phaser';
import { WIDTH } from '../../gameConfig';
import type { Point } from '../../core/axo/point';
import { TRAY_PAD, TRAY_SLOT, trayLayout } from '../../core/axo/trayLayout';
import { PALETTE, RADIUS } from '../../ui/theme';
import { DEPTH, SOUND_BUTTON_EDGE } from '../../ui/widgets';
import { ART_DETAIL, addProp } from './axoArt';

const TRAY_Y = 112;
const BUTTON_CLEARANCE = 10;
const TRAY_ROOM = WIDTH - 2 * (SOUND_BUTTON_EDGE + BUTTON_CLEARANCE);
const RING_RADIUS = 13;

export interface Tray {
  slot(index: number): Point;
  fill(index: number): void;
}

export function createTray(scene: Phaser.Scene, count: number, filled: number): Tray {
  const { pitch, width } = trayLayout(count, TRAY_ROOM);
  const left = WIDTH / 2 - width / 2 + TRAY_PAD + TRAY_SLOT / 2;
  const slot = (index: number): Point => ({ x: left + index * pitch, y: TRAY_Y });

  const bg = scene.add.graphics().setDepth(DEPTH.hud);
  bg.fillStyle(PALETTE.skyTop, 0.4);
  bg.fillRoundedRect(WIDTH / 2 - width / 2, TRAY_Y - TRAY_SLOT / 2 - 8, width, TRAY_SLOT + 16, RADIUS.card);
  bg.lineStyle(3, 0xffffff, 0.75);
  for (let i = 0; i < count; i += 1) {
    const { x, y } = slot(i);
    bg.strokeCircle(x, y, RING_RADIUS);
  }

  const fill = (index: number): void => {
    const { x, y } = slot(index);
    const pearl = addProp(scene, 'pearl', x, y).setDepth(DEPTH.hud + 1).setScale(0.4 / ART_DETAIL);
    scene.tweens.add({ targets: pearl, scale: 0.75 / ART_DETAIL, duration: 240, ease: 'Back.easeOut' });
  };
  for (let i = 0; i < filled; i += 1) {
    fill(i);
  }
  return { slot, fill };
}
