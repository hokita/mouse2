import Phaser from 'phaser';
import { HEIGHT, WIDTH } from '../../gameConfig';
import { AXO_LOOKS } from '../../core/axo/axoSprites';
import { PALETTE, displayStyle } from '../../ui/theme';
import { DEPTH, containerHitArea } from '../../ui/widgets';
import { prefersReducedMotion } from '../../ui/motion';
import { joyPose } from '../../core/axo/joy';
import { happyBubbles } from './joy';
import { ART_DETAIL, addAxolotl, addTrek } from './axoArt';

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
  if (!prefersReducedMotion()) {
    button.setScale(0);
    scene.tweens.add({ targets: button, scale: 1, duration: 360, delay: 700, ease: 'Back.easeOut' });
  }
  let pressed:Phaser.Input.Pointer|null=null;
  button.on('pointerdown',(pointer:Phaser.Input.Pointer,_x:number,_y:number,event:Phaser.Types.Input.EventData)=>{event.stopPropagation();pressed=pointer;});
  button.on('pointerout',()=>{pressed=null;});
  button.on('pointerup',(pointer:Phaser.Input.Pointer,_x:number,_y:number,event:Phaser.Types.Input.EventData)=>{
    if(pressed!==pointer)return;
    pressed=null;event.stopPropagation();onTap();
  });
}

export function createFinale(scene: Phaser.Scene, onReplay: () => void, onHome: () => void, party?: readonly Phaser.GameObjects.Sprite[]): Finale {
  const reduced = prefersReducedMotion();
  const swimmers = party ?? AXO_LOOKS.map((look) => addAxolotl(scene, look, CENTRE.x, CENTRE.y));
  const starts = swimmers.map((sprite) => ({ x: Phaser.Math.Clamp(sprite.x - scene.cameras.main.scrollX, -60, WIDTH+60), y: Phaser.Math.Clamp(sprite.y - scene.cameras.main.scrollY, 320, 680) }));
  scene.add.rectangle(WIDTH/2,HEIGHT/2,WIDTH,HEIGHT,0x91c6be).setScrollFactor(0).setDepth(DEPTH.hud-4);
  swimmers.forEach((sprite) => {
    scene.tweens.killTweensOf(sprite);
    sprite.setAlpha(1).setScrollFactor(0);
    sprite.anims.timeScale = reduced ? 0.5 : 1.2;
  });
  const treasure = addTrek(scene, 'treasure', CENTRE.x, CENTRE.y + 5).setScale(0.6).setDepth(DEPTH.hud - 2).setScrollFactor(0);
  if (!reduced) scene.tweens.add({ targets: treasure, y: CENTRE.y - 3, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  happyBubbles(scene, CENTRE, DEPTH.hud - 0.1, true, 18);
  let elapsed = 0;
  let previous: number | null = null;
  scene.add.text(WIDTH / 2, CHEER_Y, 'やったね!', displayStyle(52, PALETTE.skyTop)).setOrigin(0.5).setDepth(DEPTH.hud).setScrollFactor(0);
  roundButton(scene, WIDTH / 2 - BUTTON_SPREAD, 'replay', onReplay);
  roundButton(scene, WIDTH / 2 + BUTTON_SPREAD, 'home', onHome);

  return {
    update(timeMs: number): void {
      elapsed += previous === null ? 0 : Math.max(0, timeMs - previous);
      previous = timeMs;
      const entrance = reduced ? 1 : Phaser.Math.Easing.Sine.Out(Math.min(1, elapsed / 800));
      swimmers.forEach((sprite, index) => {
        const angle = (reduced ? 0 : (2 * Math.PI * elapsed) / LAP_MS) + (index * 2 * Math.PI) / swimmers.length;
        const depthScale = 0.85 + 0.15 * Math.sin(angle);
        const x = CENTRE.x + RADII.x * Math.cos(angle);
        const y = CENTRE.y + RADII.y * Math.sin(angle);
        const pose = joyPose(elapsed, index, elapsed % 3300, reduced);
        sprite.setPosition(Phaser.Math.Linear(starts[index].x, x, entrance), Phaser.Math.Linear(starts[index].y, y, entrance));
        sprite.setScale(depthScale / ART_DETAIL * pose.stretch, depthScale / ART_DETAIL / pose.stretch)
          .setAngle(pose.angle).setFlipX(Math.sin(angle) > 0).setDepth(DEPTH.hud - 1 + Math.sin(angle) / 2);
      });
    },
  };
}
