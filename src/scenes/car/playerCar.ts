import Phaser from 'phaser';
import { playerSweep } from '../../core/roadContact';
import type { PlayerSweep } from '../../core/roadContact';
import { type LeanState, stepLean, steerFrameIndex } from '../../core/steer';
import { TEX } from '../../ui/textures';
import { DEPTH } from '../../ui/widgets';
import { CAR_ART_HEIGHT, CAR_ART_WIDTH, CAR_SPRITES, CAR_WIDTH, STEER_FRAMES, STRAIGHT, playerFrame } from './carSprites';
import { CAR_LENGTH, SHADOW_COLOR } from './roadTraffic';
import { PLAYER_Y, ROAD_LEFT, ROAD_WIDTH } from './road';

const MAX_LEAN = 0.2;
const LEAN_PER_PIXEL = 0.022;
const PLAYER_DEPTH = DEPTH.world + 8;
const SPIN_OUT_MAX_ROTATION = 0.35;
const SPIN_OUT_MS = 380;

export class PlayerCar {
  private readonly scene: Phaser.Scene;
  private readonly body: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private previousX: number;
  private lean: LeanState = { target: 0, shown: 0 };

  constructor(scene: Phaser.Scene, x: number) {
    this.scene = scene;
    this.shadow = scene.add
      .image(x, PLAYER_Y, TEX.glow)
      .setDisplaySize(CAR_WIDTH * 1.5, CAR_ART_HEIGHT * 0.42)
      .setTint(SHADOW_COLOR)
      .setAlpha(0.42)
      .setDepth(PLAYER_DEPTH - 0.05);
    this.body = scene.add
      .image(x, PLAYER_Y, CAR_SPRITES, playerFrame(STRAIGHT))
      .setOrigin(0.5, 1)
      .setDisplaySize(CAR_ART_WIDTH, CAR_ART_HEIGHT)
      .setDepth(PLAYER_DEPTH);
    this.previousX = x;
  }

  get x(): number {
    return this.body.x;
  }

  reset(x: number): void {
    this.scene.tweens.killTweensOf(this.body);
    this.body.setVisible(true).setRotation(0);
    this.showLean({ target: 0, shown: 0 });
    this.shadow.setVisible(true);
    this.steerTo(x, { lean: false });
    this.previousX = x;
  }

  settleLean(deltaMs: number): void {
    this.showLean(stepLean(this.lean, deltaMs, MAX_LEAN));
  }

  steerTo(x: number, options: { lean?: boolean } = {}): void {
    const half = CAR_WIDTH / 2;
    const next = Phaser.Math.Clamp(x, ROAD_LEFT + half, ROAD_LEFT + ROAD_WIDTH - half);
    if (options.lean !== false) {
      const target = Phaser.Math.Clamp((next - this.body.x) * LEAN_PER_PIXEL, -MAX_LEAN, MAX_LEAN);
      this.lean = { ...this.lean, target };
    }
    this.body.x = next;
    this.shadow.x = next;
  }

  sweep(): PlayerSweep {
    return playerSweep(this.body.x, this.previousX, CAR_WIDTH, CAR_LENGTH);
  }

  endFrame(): void {
    this.previousX = this.body.x;
  }

  spinOut(): void {
    this.scene.tweens.add({
      targets: this.body,
      rotation: Phaser.Math.FloatBetween(-SPIN_OUT_MAX_ROTATION, SPIN_OUT_MAX_ROTATION),
      duration: SPIN_OUT_MS,
      ease: 'Quad.easeOut',
    });
  }

  private showLean(lean: LeanState): void {
    this.lean = lean;
    const frame = playerFrame(steerFrameIndex(lean.shown, MAX_LEAN, STEER_FRAMES));
    if (this.body.frame.name !== frame) {
      this.body.setFrame(frame);
    }
  }
}
