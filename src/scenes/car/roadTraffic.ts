import Phaser from 'phaser';
import type { Rect } from '../../core/collision';
import { laneCenterX, pickSpawnLane } from '../../core/lanes';
import { depthOfPixels } from '../../core/perspective';
import { arrivalFade, busyLanes, collected, crashed, footprint } from '../../core/roadContact';
import type { PlayerSweep } from '../../core/roadContact';
import { createSpawner, tickSpawner } from '../../core/spawner';
import { PALETTE } from '../../ui/theme';
import { BOOST_SIZE, TEX } from '../../ui/textures';
import { DEPTH } from '../../ui/widgets';
import { CAR_ART_HEIGHT, CAR_ART_WIDTH, CAR_SPRITES, CAR_WIDTH, STRAIGHT, carFrame } from './carSprites';
import type { Livery } from './carSprites';
import { CAMERA, LANE_COUNT, ROAD_LEFT, ROAD_WIDTH } from './road';
import type { Road } from './road';

export const CAR_LENGTH = depthOfPixels(CAMERA, CAR_ART_HEIGHT);
export const SHADOW_COLOR = 0x2a1b3a;

const BOOST_LENGTH = depthOfPixels(CAMERA, BOOST_SIZE);
const TRAFFIC_LIVERIES: Livery[] = ['rose', 'violet', 'cyan'];
const WARNING_METRES = 762;
const SPAWN_DEPTH = WARNING_METRES + CAR_LENGTH;
const LANE_BLOCKED_ZONE = 304;
const PASSED_DEPTH = -100;
const ARRIVAL_FADE_METRES = 150;
const MAX_DRAWN_SCALE = 6;

const MIN_SPAWN_INTERVAL_MS = 550;
const MAX_SPAWN_INTERVAL_MS = 1100;
const MIN_BOOST_INTERVAL_MS = 2_000;
const MAX_BOOST_INTERVAL_MS = 3_500;

interface RoadThing {
  art: Phaser.GameObjects.Container;
  lane: number;
  z: number;
  width: number;
  length: number;
}

export interface TrafficFrame {
  crashed: boolean;
  collected: number;
}

function footprintOf(thing: RoadThing): Rect {
  return footprint(laneCenterX(thing.lane, LANE_COUNT, ROAD_LEFT, ROAD_WIDTH), thing.z, thing.width, thing.length);
}

export class RoadTraffic {
  private readonly scene: Phaser.Scene;
  private readonly road: Road;
  private traffic: RoadThing[] = [];
  private boosts: RoadThing[] = [];
  private trafficSpawner = createSpawner(MIN_SPAWN_INTERVAL_MS, MAX_SPAWN_INTERVAL_MS);
  private boostSpawner = createSpawner(MIN_BOOST_INTERVAL_MS, MAX_BOOST_INTERVAL_MS);

  constructor(scene: Phaser.Scene, road: Road) {
    this.scene = scene;
    this.road = road;
  }

  reset(): void {
    this.trafficSpawner = createSpawner(MIN_SPAWN_INTERVAL_MS, MAX_SPAWN_INTERVAL_MS);
    this.boostSpawner = createSpawner(MIN_BOOST_INTERVAL_MS, MAX_BOOST_INTERVAL_MS);
    for (const car of this.traffic) {
      car.art.destroy();
    }
    this.traffic = [];
    for (const boost of this.boosts) {
      this.destroyBoost(boost);
    }
    this.boosts = [];
  }

  spawn(deltaMs: number): void {
    const traffic = tickSpawner(this.trafficSpawner, deltaMs);
    this.trafficSpawner = traffic.state;
    if (traffic.shouldSpawn) {
      this.spawnTraffic();
    }
    const boost = tickSpawner(this.boostSpawner, deltaMs);
    this.boostSpawner = boost.state;
    if (boost.shouldSpawn) {
      this.spawnBoost();
    }
  }

  advance(travel: number, player: PlayerSweep): TrafficFrame {
    const before = this.traffic.map(footprintOf);
    for (const car of this.traffic) {
      car.z -= travel;
      this.place(car);
    }
    const after = this.traffic.map(footprintOf);
    const hit = crashed(player, before, after, travel);
    const taken = this.advanceBoosts(travel, player, hit);
    this.traffic = this.traffic.filter((car) => {
      if (car.z < PASSED_DEPTH) {
        car.art.destroy();
        return false;
      }
      return true;
    });
    return { crashed: hit, collected: taken };
  }

  private advanceBoosts(travel: number, player: PlayerSweep, crashedThisFrame: boolean): number {
    let taken = 0;
    this.boosts = this.boosts.filter((boost) => {
      const before = footprintOf(boost);
      boost.z -= travel;
      this.place(boost);
      const after = footprintOf(boost);

      if (!crashedThisFrame && collected(player, before, after)) {
        taken += 1;
        this.burstAt(boost.art.x, boost.art.y);
        this.destroyBoost(boost);
        return false;
      }

      if (boost.z < PASSED_DEPTH) {
        this.destroyBoost(boost);
        return false;
      }
      return true;
    });
    return taken;
  }

  private place(thing: RoadThing): void {
    const at = this.road.place(thing.z, laneCenterX(thing.lane, LANE_COUNT, ROAD_LEFT, ROAD_WIDTH) - CAMERA.centerX);
    thing.art
      .setPosition(at.x, at.y)
      .setScale(at.scale)
      .setAlpha((1 - at.fog) * arrivalFade(thing.z, SPAWN_DEPTH, ARRIVAL_FADE_METRES))
      .setDepth(DEPTH.world + Math.min(at.scale, MAX_DRAWN_SCALE))
      .setVisible(at.visible);
  }

  private openLane(): number | null {
    return pickSpawnLane(busyLanes([...this.traffic, ...this.boosts], SPAWN_DEPTH, LANE_BLOCKED_ZONE), LANE_COUNT);
  }

  private spawnTraffic(): void {
    const lane = this.openLane();
    if (lane === null) {
      return;
    }

    const livery = TRAFFIC_LIVERIES[Phaser.Math.Between(0, TRAFFIC_LIVERIES.length - 1)];
    const shadow = this.scene.add
      .image(0, 0, TEX.glow)
      .setDisplaySize(CAR_WIDTH * 1.5, CAR_ART_HEIGHT * 0.42)
      .setTint(SHADOW_COLOR)
      .setAlpha(0.42);
    const body = this.scene.add
      .image(0, 0, CAR_SPRITES, carFrame(livery, STRAIGHT))
      .setOrigin(0.5, 1)
      .setDisplaySize(CAR_ART_WIDTH, CAR_ART_HEIGHT);

    const car: RoadThing = {
      art: this.scene.add.container(0, 0, [shadow, body]),
      lane,
      z: SPAWN_DEPTH,
      width: CAR_WIDTH,
      length: CAR_LENGTH,
    };
    this.place(car);
    this.traffic.push(car);
  }

  private spawnBoost(): void {
    const lane = this.openLane();
    if (lane === null) {
      return;
    }

    const glow = this.scene.add
      .image(0, -BOOST_SIZE * 0.5, TEX.glow)
      .setDisplaySize(BOOST_SIZE * 2.4, BOOST_SIZE * 2.4)
      .setTint(PALETTE.mint)
      .setAlpha(0.45)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.scene.tweens.add({
      targets: glow,
      alpha: 0.16,
      duration: 620,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    const disc = this.scene.add.image(0, 0, TEX.boost).setOrigin(0.5, 1);

    const boost: RoadThing = {
      art: this.scene.add.container(0, 0, [glow, disc]),
      lane,
      z: SPAWN_DEPTH,
      width: BOOST_SIZE,
      length: BOOST_LENGTH,
    };
    this.place(boost);
    this.boosts.push(boost);
  }

  private destroyBoost(boost: RoadThing): void {
    for (const child of boost.art.list) {
      this.scene.tweens.killTweensOf(child);
    }
    boost.art.destroy();
  }

  private burstAt(x: number, y: number): void {
    const sparks = this.scene.add.particles(x, y, TEX.spark, {
      speed: { min: 60, max: 190 },
      lifespan: { min: 220, max: 520 },
      scale: { start: 0.7, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [PALETTE.mint, 0xffffff],
      blendMode: 'ADD',
      emitting: false,
    });
    sparks.setDepth(DEPTH.effects);
    sparks.explode(14);
    this.scene.time.delayedCall(700, () => sparks.destroy());
  }
}
