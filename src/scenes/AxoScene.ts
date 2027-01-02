import Phaser from 'phaser';
import { playMusic, playSfx } from '../audio/bus';
import { celebrates } from '../core/axo/joy';
import { PLAYER_LOOK } from '../core/axo/axoSprites';
import { cameraGoal, easeCamera } from '../core/axo/camera';
import { padUnder, touch } from '../core/axo/contact';
import { extendTrail } from '../core/axo/follow';
import { hintLevel } from '../core/axo/hint';
import { headOf, spriteAngle, tailBeat, touchPoints, turn } from '../core/axo/heading';
import type { Pose } from '../core/axo/heading';
import { distance } from '../core/axo/point';
import type { Point } from '../core/axo/point';
import { goals } from '../core/axo/goals';
import type { Goal } from '../core/axo/goals';
import { activeCurrents, createQuest, freeFollowers, gapOpen, holds, openWalls, progress } from '../core/axo/quest';
import type { Quest } from '../core/axo/quest';
import { routeToward } from '../core/axo/route';
import { restorable } from '../core/axo/save';
import { ENTRY, GAPS, LOCKS, START, lockById, wallLocks } from '../core/axo/stages';
import { fingerTarget } from '../core/axo/swim';
import { AREA_WIDTH, areaOf } from '../core/axo/trek';
import type { Gap } from '../core/axo/trek';
import { swimThrough, wallRects } from '../core/axo/walls';
import type { Rect } from '../core/axo/walls';
import { WIDTH } from '../gameConfig';
import { prefersReducedMotion } from '../ui/motion';
import { PALETTE } from '../ui/theme';
import { createBackButton, createSoundButton, transitionTo } from '../ui/widgets';
import { addAxolotl, loadAxoArt } from './axo/axoArt';
import { createFinale } from './axo/finale';
import type { Finale } from './axo/finale';
import { Followers } from './axo/followers';
import { PondJoy } from './axo/joy';
import { goalPoint, goalTarget } from './axo/goalTargets';
import { HintPrompter } from './axo/hintPrompter';
import { createMapStrip } from './axo/mapStrip';
import type { MapStrip } from './axo/mapStrip';
import { findables, openHidingPlaces, placePearls } from './axo/pearls';
import { WORLD_DEPTH } from './axo/pondWorld';
import { Reactions } from './axo/reactions';
import { SwimFeedback } from './axo/swimFeedback';
import { restoreStage } from './axo/restore';
import { buildStage } from './axo/trekStage';
import { clearTrip, loadTrip, saveTrip } from './axo/tripStore';
import type { TrekStage } from './axo/trekStage';

const ACCENT = PALETTE.axolotl;
const LEAVE_HOLD_MS = 1000;
const FOLLOWER_DEPTH = WORLD_DEPTH.player - 0.5;
const THOUGHT_REACH = AREA_WIDTH / 3;

export class AxoScene extends Phaser.Scene {
  private quest!: Quest;
  private stage!: TrekStage;
  private strip!: MapStrip;
  private followers!: Followers;
  private reactions!: Reactions;
  private joy!: PondJoy;
  private swimmer!: Point;
  private pose!: Pose;
  private player!: Phaser.GameObjects.Sprite;
  private trail: Point[] = [];
  private target: Point = { ...ENTRY };
  private savedArea = 0;
  private finger: Phaser.Input.Pointer | null = null;
  private press: Point = { x: 0, y: 0 };
  private clockMs = 0;
  private idleMs = 0;
  private hints!: HintPrompter;
  private swimFeedback!: SwimFeedback;
  private finale: Finale | null = null;

  constructor() {
    super('AxoScene');
  }

  init(): void {
    const trip = loadTrip();
    this.quest = trip?.quest ?? createQuest();
    this.savedArea = trip?.area ?? 0;
    this.target = this.entryOf(this.savedArea);
    this.trail = [];
    this.finger = null;
    this.clockMs = 0;
    this.idleMs = 0;
    this.finale = null;
  }

  preload(): void {
    loadAxoArt(this);
  }

  create(): void {
    this.stage = buildStage(this);
    this.joy = new PondJoy(this);
    this.followers = new Followers(this, FOLLOWER_DEPTH, this.joy);
    this.reactions = new Reactions(this, this.stage, this.followers);
    this.strip = createMapStrip(this, () => this.startOver());
    this.swimmer = this.savedArea === 0 ? { ...START } : { ...this.target };
    this.pose = { facing: 1, pitch: 0 };
    this.player = addAxolotl(this, PLAYER_LOOK, this.swimmer.x, this.swimmer.y).setDepth(WORLD_DEPTH.player);
    this.hints = new HintPrompter(this);
    this.swimFeedback = new SwimFeedback(this);
    restoreStage(this, this.stage, this.quest, this.followers, this.swimmer);
    this.cameras.main.setScroll(Math.max(0, this.savedArea * AREA_WIDTH), 0);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.finger = pointer;
      this.press = { x: pointer.x, y: pointer.y };
      this.steer();
    });
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.finger === pointer) {
        this.finger = null;
      }
    });

    const release = (): void => {
      this.finger = null;
      this.swimFeedback.aim(null);
    };
    this.input.on('pointerup', () => {
      if (!this.finger) this.swimFeedback.aim(null);
    });
    this.input.on('pointerupoutside', release);
    this.input.on('gameout', release);
    this.game.events.on(Phaser.Core.Events.BLUR, release);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off(Phaser.Core.Events.BLUR, release));

    createBackButton(this, { accent: ACCENT, holdMs: LEAVE_HOLD_MS, onTap: () => transitionTo(this, 'MenuScene') }).setScrollFactor(0);
    createSoundButton(this, { accent: ACCENT }).setScrollFactor(0);
    playMusic(this, 'pond');
    this.cameras.main.fadeIn(320, 0, 0, 0);
  }

  update(_time: number, delta: number): void {
    this.clockMs += delta;
    if (this.finale) {
      this.finale.update(this.clockMs);
      return;
    }
    placePearls(this.stage.pearls, this.quest.found, this.clockMs);
    this.steer();
    this.swim(delta);
    this.followCamera(delta);
    this.checkTouches();
    this.showLocks(delta);
    this.strip.show(areaOf(this.swimmer.x), progress(this.quest));
    this.prompt(delta);
  }

  private steer(): void {
    if (!this.finger?.isDown || this.finale) {
      return;
    }
    const scroll = this.cameras.main.scrollX;
    this.target = fingerTarget({ x: this.finger.x + scroll, y: this.finger.y }, { x: this.press.x + scroll, y: this.press.y });
    this.swimFeedback.aim(this.target);
  }

  private entryOf(area: number): Point {
    return area === 0 ? { ...ENTRY } : { x: area * AREA_WIDTH + ENTRY.x, y: ENTRY.y };
  }

  private startOver(): void {
    clearTrip();
    this.scene.restart();
  }

  private isOpen = (gap: Gap): boolean => (lockById(gap.lock).kind === 'pads' ? holds(this.quest, gap.lock, padUnder(this.swimmer)) : gapOpen(this.quest, gap.lock));

  private walls(): Rect[] {
    return wallRects(GAPS, this.isOpen);
  }

  private swim(delta: number): void {
    const before = this.swimmer;
    const walls = this.walls();
    this.swimmer = swimThrough(before, this.target, delta, walls, activeCurrents(this.quest));
    const seconds = Math.max(delta, 1) / 1000;
    const velocity = { x: (this.swimmer.x - before.x) / seconds, y: (this.swimmer.y - before.y) / seconds };
    this.pose = turn(this.pose, velocity, delta);
    this.player.setPosition(this.swimmer.x, this.swimmer.y).setFlipX(this.pose.facing < 0).setAngle(spriteAngle(this.pose));
    this.joy.pose(this.player, 0, 0.5, spriteAngle(this.pose));
    this.player.anims.timeScale = tailBeat(Math.hypot(velocity.x, velocity.y));
    this.swimFeedback.update(this.swimmer, delta);
    this.trail = extendTrail(this.trail, this.swimmer);
    this.followers.update(this.trail, delta, walls);
  }

  private followCamera(delta: number): void {
    const camera = this.cameras.main;
    const reach = AREA_WIDTH * (openWalls(this.quest) + 1);
    camera.setScroll(easeCamera(camera.scrollX, cameraGoal(this.swimmer.x, reach, WIDTH), delta), 0);
  }

  private checkTouches(): void {
    const touching = touchPoints(this.swimmer, this.pose);
    if (openHidingPlaces(this, this.stage.pearls, touching, this.clockMs) > 0) {
      this.idleMs = 0;
      playSfx(this, 'clam');
    }
    const before = this.quest;
    const { quest, happened } = touch(before, { body: this.swimmer, touching, finds: findables(this.stage.pearls, before.found, this.clockMs) });
    this.quest = quest;
    if (happened.some((h) => h.kind !== 'bump')) {
      this.idleMs = 0;
    }
    happened.forEach((happening) => this.reactions.play(happening, before, quest));
    if (happened.some((h) => celebrates(h.kind))) this.joy.cheer(this.swimmer);
    if (happened.some((h) => h.kind === 'treasure')) {
      this.celebrate();
      return;
    }
    this.keepProgress();
  }

  private keepProgress(): void {
    const area = areaOf(this.swimmer.x);
    if (area > this.savedArea && area <= openWalls(this.quest) && restorable(this.quest)) {
      this.savedArea = area;
      saveTrip(this.quest, area);
    }
  }

  private showLocks(delta: number): void {
    const { stage, quest } = this;
    const area = areaOf(this.swimmer.x);
    const axoPad = padUnder(this.swimmer);
    const present = freeFollowers(quest);
    for (const lock of LOCKS) {
      const here = lock.gap.wall === area;
      if (lock.kind === 'pads') {
        const passed = quest.opened.includes(lock.id);
        const held = lock.pads.map((_, index) => passed || quest.seats[lock.id]?.[index] !== null || (axoPad?.lock === lock.id && axoPad.index === index));
        stage.kelpGates[lock.id]?.hold(held);
        held.forEach((on, index) => stage.pads.light(lock.id, index, !passed && on));
        const thought = stage.padThoughts[lock.id];
        if (here && !passed && !holds(quest, lock.id, null)) {
          thought?.show();
        } else {
          thought?.hide();
        }
      }
      if (lock.kind === 'push') {
        const stone = stage.stones[lock.id];
        const waiting = !quest.opened.includes(lock.id) && !wallLocks(lock.gap.wall).some((other) => gapOpen(quest, other.id));
        if (waiting && here && this.swimmer.y > lock.gap.top - THOUGHT_REACH) {
          stone.thought.show();
          stone.thought.light(present);
        } else {
          stone.thought.hide();
        }
      }
    }
    const fish = stage.fish;
    if (fish && !quest.opened.includes(fish.lock) && area === lockById(fish.lock).gap.wall && openWalls(quest) >= area) {
      fish.thought.show();
    }
    const light = this.followers.spriteOf('moon') ?? stage.friends.moon;
    const view = this.cameras.main.worldView;
    for (const { area: caveArea, cave, shells } of stage.caves) {
      const left = caveArea * AREA_WIDTH;
      if (left < view.right && left + AREA_WIDTH > view.left) {
        cave.update(light, shells, this.clockMs);
      }
    }
    stage.streaks.update(delta, activeCurrents(quest));
  }

  private celebrate(): void {
    this.hints.clear();
    this.swimFeedback.clear();
    this.strip.show(areaOf(this.swimmer.x), progress(this.quest));
    this.time.removeAllEvents();
    if (!prefersReducedMotion()) this.tweens.add({ targets: this.stage.treasure, scale: this.stage.treasure.scale * 1.12, duration: 300, yoyo: true, repeat: 2 });
    playSfx(this, 'hooray');
    clearTrip();
    this.finale = createFinale(
      this,
      () => this.scene.restart(),
      () => transitionTo(this, 'MenuScene'),
      [this.player, ...this.quest.followers.map((look) => this.stage.friends[look])]
    );
  }

  private prompt(delta: number): void {
    this.idleMs += delta;
    const head = headOf(this.swimmer, this.pose);
    const nearest = goals(this.quest)
      .map((goal) => ({ goal, at: goalPoint(this.stage, goal) }))
      .reduce<{ goal: Goal; at: Point } | null>((best, next) => (best === null || distance(head, next.at) < distance(head, best.at) ? next : best), null);
    if (!nearest) {
      return;
    }
    const toward = routeToward(head, nearest.at, this.isOpen, activeCurrents(this.quest), this.walls());
    this.hints.update(delta, hintLevel(this.idleMs), head, goalTarget(this.stage, nearest.goal, this.clockMs), toward);
  }
}
