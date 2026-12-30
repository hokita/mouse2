import Phaser from 'phaser';
import { bestLine, recordBest } from '../core/best';
import { browserStorage } from '../browserStorage';
import { fadeOutMusic, playMusic, playSfx } from '../audio/bus';
import { createDistance, getDistanceValue, tickDistance } from '../core/distance';
import type { DistanceState } from '../core/distance';
import { laneCenterX } from '../core/lanes';
import { WIDTH } from '../gameConfig';
import { PALETTE } from '../ui/theme';
import { TEX, ensureBoostTexture, ensureFxTextures } from '../ui/textures';
import {
  DEPTH,
  createBackButton,
  createGameOverOverlay,
  createSoundButton,
  createStatPill,
  transitionTo,
} from '../ui/widgets';
import type { GameOverOverlay, StatPill } from '../ui/widgets';
import { CAR_ART_HEIGHT, loadCarSprites } from './car/carSprites';
import { createPalmAvenue } from './car/palms';
import type { PalmAvenue } from './car/palms';
import { PlayerCar } from './car/playerCar';
import { LANE_COUNT, PLAYER_Y, ROAD_LEFT, ROAD_WIDTH, createRoad } from './car/road';
import type { Road } from './car/road';
import { RoadTraffic } from './car/roadTraffic';
import { createSky } from './car/sky';
import type { Sky } from './car/sky';

const ACCENT = PALETTE.amber;

// Speed is a function of pickups collected, not of time survived, and it has
// no ceiling: every disc is another 10 km/h on the pill, for as long as you
// can keep taking them. Sit out every pickup and you crawl at SPEED_BASE
// forever. What ends a run is not topping out, it is that traffic covers the
// road from the horizon to your bumper in less and less time — a second of
// warning at 175 km/h, half that at 350.
const SPEED_BASE = 120;
const SPEED_PER_GEAR = 20;

// Caps how much sim time a single frame advances the road by, so a stalled
// frame (a backgrounded tab, say) doesn't teleport the whole field of traffic
// down the road the moment it resumes. Collision is swept (see update()), so
// this bound is about fairness — the player gets no chance to react to motion
// that happened while the tab was hidden — not about tunnelling.
const MAX_DELTA_MS = 100;

/** How far apart the distance chimes are. */
const MILESTONE_METRES = 500;

/**
 * How hard a bend throws the car toward the outside of it, in pixels per
 * second at full tilt.
 *
 * The one place the corners reach into the driving rather than just the
 * picture. Kept gentle, and capped well below the speeds a good run reaches,
 * because steering here is a finger held at an absolute position: any drag at
 * all takes the car straight back, so the drift has to be something the player
 * corrects rather than something that takes the car away from them.
 */
const CENTRIFUGAL = 150;
/** The speed at which the drift is at full strength. */
const CENTRIFUGAL_FULL_SPEED = 300;

type GameState = 'playing' | 'gameOver';

export class CarScene extends Phaser.Scene {
  private player!: PlayerCar;
  private traffic!: RoadTraffic;
  private road!: Road;
  private sky!: Sky;
  private palms!: PalmAvenue;
  private distanceState!: DistanceState;
  /** Pickups collected this run — the only thing that sets the car's speed. */
  private gears!: number;
  /** Metres at the last chime, so each 500 m boundary is announced once. */
  private lastMilestone = 0;
  private distancePill!: StatPill;
  private speedPill!: StatPill;
  private overlay!: GameOverOverlay;
  private overlayShown = false;
  private state!: GameState;
  private dragging = false;

  constructor() {
    super('CarScene');
  }

  preload(): void {
    loadCarSprites(this);
  }

  create(): void {
    ensureFxTextures(this);
    ensureBoostTexture(this);

    this.road = createRoad(this);
    this.sky = createSky(this);
    this.palms = createPalmAvenue(this, this.road);

    const startX = laneCenterX(1, LANE_COUNT, ROAD_LEFT, ROAD_WIDTH);

    this.player = new PlayerCar(this, startX);
    this.traffic = new RoadTraffic(this, this.road);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.handlePointerDown(pointer));
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => this.handlePointerMove(pointer));

    this.distancePill = createStatPill(this, {
      x: 18,
      y: 18,
      width: 150,
      label: 'Distance',
      accent: PALETTE.text,
    });
    this.speedPill = createStatPill(this, {
      x: WIDTH - 18,
      y: 18,
      width: 150,
      label: 'Speed km/h',
      align: 'right',
      accent: ACCENT,
    });

    createBackButton(this, {
      accent: ACCENT,
      onTap: () => transitionTo(this, 'MenuScene'),
      // See GameScene: live runs only, the card owns the exit after a crash.
      isArmed: () => this.state === 'playing',
    });

    createSoundButton(this, { accent: ACCENT, depth: DEPTH.overlay + 1 });

    this.overlay = createGameOverOverlay(this, {
      accent: ACCENT,
      onRestart: () => this.resetState(),
      onMenu: () => transitionTo(this, 'MenuScene'),
      // See GameScene: armed only once the card is actually on screen.
      isArmed: () => this.state === 'gameOver' && this.overlayShown,
    });

    this.cameras.main.fadeIn(280, 0, 0, 0);
    this.resetState();
  }

  private resetState(): void {
    this.state = 'playing';
    this.overlayShown = false;
    this.overlay.hide();
    this.distanceState = createDistance();
    this.gears = 0;
    this.distancePill.setValue('0 m');
    this.speedPill.setValue(`${this.displaySpeed(SPEED_BASE)}`);
    this.traffic.reset();
    this.road.reset();
    this.palms.reset();
    this.sky.update(this.road.sway(), 0);
    this.tweens.killTweensOf(this.speedPill.container);
    this.speedPill.container.setScale(1);
    const startX = laneCenterX(1, LANE_COUNT, ROAD_LEFT, ROAD_WIDTH);
    this.player.reset(startX);
    this.dragging = false;
    this.lastMilestone = 0;
    playMusic(this, 'car');
  }

  update(_time: number, delta: number): void {
    if (this.state !== 'playing') {
      return;
    }

    const safeDelta = Math.min(delta, MAX_DELTA_MS);
    const seconds = safeDelta / 1000;

    // One quantity now, not two: metres of road. The distance readout counts
    // them, the traffic closes them, and how many pixels of screen a metre is
    // worth is the projection's business rather than the game's.
    const speed = SPEED_BASE + SPEED_PER_GEAR * this.gears;
    const travel = speed * seconds;

    // The road moves first, before anything is stood on it: everything below
    // asks it where a given depth has ended up, and asking a road that is
    // still a frame behind would leave the traffic sliding about on it.
    this.road.advance(travel);

    this.player.settleLean(safeDelta);

    // A bend throws the car toward the outside of it. The road's own curve is
    // the only input: no bend, no drift.
    const lean = this.road.curveHere() * Math.min(1, speed / CENTRIFUGAL_FULL_SPEED);
    if (lean !== 0) {
      this.player.steerTo(this.player.x - lean * CENTRIFUGAL * seconds, { lean: false });
    }

    this.distanceState = tickDistance(this.distanceState, speed, safeDelta);
    this.distancePill.setValue(`${getDistanceValue(this.distanceState)} m`);
    this.speedPill.setValue(`${this.displaySpeed(speed)}`);

    // Floored to the boundary rather than incremented by 500, so a single
    // frame that crosses two boundaries still leaves the counter honest.
    const metres = getDistanceValue(this.distanceState);
    if (metres >= this.lastMilestone + MILESTONE_METRES) {
      this.lastMilestone = Math.floor(metres / MILESTONE_METRES) * MILESTONE_METRES;
      playSfx(this, 'milestone');
    }

    this.traffic.spawn(safeDelta);
    const frame = this.traffic.advance(travel, this.player.sweep());
    if (frame.collected > 0) {
      this.bankBoosts(frame.collected);
    }

    this.palms.advance(travel);
    this.sky.update(this.road.sway(), travel);

    if (frame.crashed) {
      this.triggerGameOver();
    }
    this.player.endFrame();
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.state === 'playing') {
      this.dragging = true;
      this.player.steerTo(pointer.x);
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.state !== 'playing' || !this.dragging || !pointer.isDown) {
      return;
    }
    this.player.steerTo(pointer.x);
  }

  private bankBoosts(count: number): void {
    this.gears += count;
    playSfx(this, 'levelup');
    this.tweens.killTweensOf(this.speedPill.container);
    this.speedPill.container.setScale(1);
    this.tweens.add({
      targets: this.speedPill.container,
      scale: 1.09,
      duration: 120,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  /** Cosmetic readout only — the metres-per-second scaled into km/h. */
  private displaySpeed(speed: number): number {
    return Math.round(speed / 2);
  }

  private triggerGameOver(): void {
    this.state = 'gameOver';
    fadeOutMusic(this);
    playSfx(this, 'crash');
    // A beat behind the impact, so the two do not smear into one noise.
    this.time.delayedCall(260, () => playSfx(this, 'gameover'));

    const debris = this.add.particles(this.player.x, PLAYER_Y - CAR_ART_HEIGHT / 2, TEX.spark, {
      speed: { min: 80, max: 300 },
      lifespan: { min: 300, max: 800 },
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [ACCENT, 0xffffff, PALETTE.rose],
      blendMode: 'ADD',
      emitting: false,
    });
    debris.setDepth(DEPTH.effects);
    debris.explode(26);
    this.time.delayedCall(1100, () => debris.destroy());

    this.cameras.main.shake(300, 0.016);
    this.cameras.main.flash(180, 255, 179, 71);
    this.player.spinOut();

    const best = bestLine(recordBest(browserStorage(), 'car', getDistanceValue(this.distanceState)), ' m');
    this.time.delayedCall(360, () => {
      if (this.state !== 'gameOver') {
        return;
      }
      this.overlayShown = true;
      this.overlay.show('CRASHED', 'Distance', `${getDistanceValue(this.distanceState)} m`, best);
    });
  }
}
