import Phaser from 'phaser';
import { WIDTH } from '../../gameConfig';
import { AXO_LOOKS } from '../../core/axo/axoSprites';
import { PALETTE, displayStyle } from '../../ui/theme';
import { DEPTH, containerHitArea } from '../../ui/widgets';
import { ART_DETAIL, addAxolotl } from './axoArt';

const CENTRE = { x: WIDTH / 2, y: 500 };
const RADII = { x: 120, y: 90 };
const LAP_MS = 9000;
const CHEER_Y = 230;
const BUTTON_Y = 790;
const BUTTON_RADIUS = 48;
const BUTTON_SPREAD = 80;

export interface Finale {
  update(timeMs: number): void;
}

type Icon = 'replay' | 'home';

function drawIcon(g: Phaser.GameObjects.Graphics, icon: Icon): void {
  g.lineStyle(7, PALETTE.skyTop, 1);
  if (icon === 'replay') {
    g.beginPath();
    g.arc(0, 0, 20, Phaser.Math.DegToRad(-60), Phaser.Math.DegToRad(240));
    g.strokePath();
    g.fillStyle(PALETTE.skyTop, 1);
    g.fillTriangle(4, -30, 18, -14, -2, -10);
    return;
  }
  g.beginPath();
  g.moveTo(-22, -2);
  g.lineTo(0, -22);
  g.lineTo(22, -2);
  g.strokePath();
  g.strokeRect(-14, -4, 28, 24);
}

function roundButton(scene: Phaser.Scene, x: number, icon: Icon, onTap: () => void): void {
  const button = scene.add.container(x, BUTTON_Y).setDepth(DEPTH.hud).setScrollFactor(0);
  const disc = scene.add.graphics();
  disc.fillStyle(PALETTE.axolotl, 1);
  disc.fillCircle(0, 0, BUTTON_RADIUS);
  const glyph = scene.add.graphics();
  drawIcon(glyph, icon);
  button.add([disc, glyph]);
  button.setSize(BUTTON_RADIUS * 2, BUTTON_RADIUS * 2);
  button.setInteractive(containerHitArea(BUTTON_RADIUS * 2, BUTTON_RADIUS * 2));
  button.setScale(0);
  scene.tweens.add({ targets: button, scale: 1, duration: 360, delay: 700, ease: 'Back.easeOut' });
  button.once('pointerup', onTap);
}

export function createFinale(scene: Phaser.Scene, onReplay: () => void, onHome: () => void): Finale {
  const swimmers = AXO_LOOKS.map((look) => addAxolotl(scene, look, CENTRE.x, CENTRE.y).setDepth(DEPTH.hud - 1).setScrollFactor(0));
  scene.add.text(WIDTH / 2, CHEER_Y, 'やったね!', displayStyle(52, PALETTE.skyTop)).setOrigin(0.5).setDepth(DEPTH.hud).setScrollFactor(0);
  roundButton(scene, WIDTH / 2 - BUTTON_SPREAD, 'replay', onReplay);
  roundButton(scene, WIDTH / 2 + BUTTON_SPREAD, 'home', onHome);

  return {
    update(timeMs: number): void {
      swimmers.forEach((sprite, index) => {
        const angle = (2 * Math.PI * timeMs) / LAP_MS + (index * 2 * Math.PI) / swimmers.length;
        const depthScale = 0.85 + 0.15 * Math.sin(angle);
        sprite.setPosition(CENTRE.x + RADII.x * Math.cos(angle), CENTRE.y + RADII.y * Math.sin(angle));
        sprite.setScale(depthScale / ART_DETAIL).setFlipX(Math.sin(angle) > 0).setDepth(DEPTH.hud - 1 + Math.sin(angle) / 2);
      });
    },
  };
}
