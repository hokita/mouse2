import Phaser from 'phaser';
import { WIDTH } from '../../gameConfig';
import { AXO_ATLAS, PLAYER_LOOK, TREK_ATLAS, swimFrames } from '../../core/axo/axoSprites';
import { AREA_COUNT } from '../../core/axo/trek';
import { PALETTE, RADIUS } from '../../ui/theme';
import { DEPTH, SOUND_BUTTON_EDGE } from '../../ui/widgets';

const STRIP_Y = 112;
const EDGE_GAP = 14;
const PAD = 14;
const HEIGHT = 40;
const DOT = 4.5;
const FACE_WIDTH = 34;
const TREASURE_SIZE = 26;
const LATER_ALPHA = 0.4;
const START_OVER_MS = 2000;
const RING_RADIUS = 15;
const RING_WIDTH = 4;

export interface MapStrip {
  show(area: number, done: number): void;
}

function holdToStartOver(scene: Phaser.Scene, x: number, onStartOver: () => void): void {
  const ring = scene.add.graphics().setDepth(DEPTH.hud + 3).setScrollFactor(0);
  const zone = scene.add.zone(x, STRIP_Y, HEIGHT, HEIGHT).setScrollFactor(0).setDepth(DEPTH.hud + 3).setInteractive();
  let heldMs = 0;
  let holding = false;
  const draw = (): void => {
    ring.clear();
    if (!holding) {
      return;
    }
    ring.lineStyle(RING_WIDTH, PALETTE.axolotl, 1);
    ring.beginPath();
    ring.arc(x, STRIP_Y, RING_RADIUS, -Math.PI / 2, -Math.PI / 2 + (2 * Math.PI * heldMs) / START_OVER_MS);
    ring.strokePath();
  };
  const stop = (): void => {
    holding = false;
    heldMs = 0;
    draw();
  };
  zone.on('pointerdown', () => {
    holding = true;
  });
  zone.on('pointerup', stop);
  zone.on('pointerout', stop);
  const tick = (_time: number, delta: number): void => {
    if (!holding) {
      return;
    }
    heldMs += delta;
    draw();
    if (heldMs >= START_OVER_MS) {
      stop();
      onStartOver();
    }
  };
  scene.events.on('update', tick);
  scene.events.once('shutdown', () => scene.events.off('update', tick));
}

export function createMapStrip(scene: Phaser.Scene, onStartOver: () => void): MapStrip {
  const left = SOUND_BUTTON_EDGE + EDGE_GAP;
  const right = WIDTH - EDGE_GAP;
  const first = left + PAD;
  const pitch = (right - left - 2 * PAD) / (AREA_COUNT - 1);
  const stopX = (index: number): number => first + index * pitch;
  const bg = scene.add.graphics().setDepth(DEPTH.hud).setScrollFactor(0);
  bg.fillStyle(PALETTE.skyTop, 0.4);
  bg.fillRoundedRect(left, STRIP_Y - HEIGHT / 2, right - left, HEIGHT, RADIUS.card);
  const dots = scene.add.graphics().setDepth(DEPTH.hud + 1).setScrollFactor(0);
  const treasure = scene.add.image(stopX(AREA_COUNT - 1), STRIP_Y, TREK_ATLAS, 'treasure').setDepth(DEPTH.hud + 1).setScrollFactor(0);
  treasure.setScale(TREASURE_SIZE / treasure.width);
  const face = scene.add.image(stopX(0), STRIP_Y, AXO_ATLAS, swimFrames(PLAYER_LOOK)[1]).setDepth(DEPTH.hud + 2).setScrollFactor(0);
  face.setScale(FACE_WIDTH / face.width);
  holdToStartOver(scene, stopX(0), onStartOver);
  let shown = '';
  return {
    show(area: number, done: number): void {
      const key = `${area}:${done}`;
      if (key === shown) {
        return;
      }
      const first = shown === '';
      shown = key;
      dots.clear();
      for (let index = 0; index < AREA_COUNT - 1; index += 1) {
        dots.fillStyle(0xffffff, index <= done ? 0.95 : LATER_ALPHA);
        dots.fillCircle(stopX(index), STRIP_Y, index < done ? DOT : DOT * 0.7);
      }
      treasure.setAlpha(done >= AREA_COUNT - 1 ? 1 : 0.6);
      scene.tweens.killTweensOf(face);
      if (first) {
        face.setX(stopX(area));
        return;
      }
      scene.tweens.add({ targets: face, x: stopX(area), duration: 300, ease: 'Sine.easeInOut' });
    },
  };
}
