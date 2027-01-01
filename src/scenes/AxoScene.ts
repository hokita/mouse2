import Phaser from 'phaser';
import { playMusic, playSfx } from '../audio/bus';
import { PLAYER_LOOK } from '../core/axo/axoSprites';
import { cameraGoal, easeCamera } from '../core/axo/camera';
import { extendTrail } from '../core/axo/follow';
import { hintLevel } from '../core/axo/hint';
import { headOf, spriteAngle, tailBeat, touchPoints, turn } from '../core/axo/heading';
import type { Pose } from '../core/axo/heading';
import { FRIEND_RADIUS, collectPearls, reaches } from '../core/axo/pickup';
import { distance } from '../core/axo/point';
import type { Point } from '../core/axo/point';
import { blowHorn, createQuest, findPearl, gapOpen, goals, joinFriend, lightLamp, openGaps, progress, pushBoulder, reachTreasure } from '../core/axo/quest';
import type { Follower, Goal, Quest } from '../core/axo/quest';
import { fingerTarget } from '../core/axo/swim';
import { AREA_WIDTH, GAPS, TREK, areaOf, routeToward } from '../core/axo/trek';
import { LOCK_REACH, gapRect, swimThrough, touchesRect, wallRects } from '../core/axo/walls';
import type { Rect } from '../core/axo/walls';
import { WIDTH } from '../gameConfig';
import { PALETTE } from '../ui/theme';
import { createBackButton, createSoundButton, transitionTo } from '../ui/widgets';
import { addAxolotl, loadAxoArt } from './axo/axoArt';
import { createFinale } from './axo/finale';
import type { Finale } from './axo/finale';
import { Followers } from './axo/followers';
import { greet } from './axo/friend';
import { HintPrompter } from './axo/hintPrompter';
import { rollAway, sendNotes, wobble } from './axo/locks';
import { collectPearl, findable, hintTarget, openClams, placePearls } from './axo/pearls';
import { WORLD_DEPTH } from './axo/pondWorld';
import { createProgressStrip } from './axo/progressStrip';
import type { ProgressStrip } from './axo/progressStrip';
import { buildStage } from './axo/trekStage';
import type { TrekStage } from './axo/trekStage';

const ACCENT = PALETTE.axolotl;
const LEAVE_HOLD_MS = 1000;
const PEARL_DETUNE_CENTS = 200;
const FOLLOWER_DEPTH = WORLD_DEPTH.player - 0.5;
const BOULDER_GAP = 1;
const FISH_GAP = 2;

type Target = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;

export class AxoScene extends Phaser.Scene {
  private quest!: Quest;
  private stage!: TrekStage;
  private strip!: ProgressStrip;
  private followers!: Followers;
  private swimmer!: Point;
  private pose!: Pose;
  private player!: Phaser.GameObjects.Sprite;
  private trail: Point[] = [];
  private target: Point = { ...TREK.entry };
  private finger: Phaser.Input.Pointer | null = null;
  private press: Point = { x: 0, y: 0 };
  private clockMs = 0;
  private idleMs = 0;
  private hints!: HintPrompter;
  private finale: Finale | null = null;

  constructor() {
    super('AxoScene');
  }

  init(): void {
    this.quest = createQuest();
    this.target = { ...TREK.entry };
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
    this.strip = createProgressStrip(this);
    this.followers = new Followers(this);
    this.swimmer = { ...TREK.start };
    this.pose = { facing: 1, pitch: 0 };
    this.player = addAxolotl(this, PLAYER_LOOK, TREK.start.x, TREK.start.y).setDepth(WORLD_DEPTH.player);
    this.hints = new HintPrompter(this);
    this.cameras.main.setScroll(0, 0);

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
    placePearls(this.stage.pearls, this.quest.pearls, this.clockMs);
    this.steer();
    this.swim(delta);
    this.followCamera(delta);
    this.checkTouches();
    this.strip.show(progress(this.quest));
    this.prompt(delta);
  }

  private steer(): void {
    if (!this.finger?.isDown || this.finale) {
      return;
    }
    const scroll = this.cameras.main.scrollX;
    this.target = fingerTarget({ x: this.finger.x + scroll, y: this.finger.y }, { x: this.press.x + scroll, y: this.press.y });
  }

  private walls(): Rect[] {
    return wallRects(GAPS, (gap) => gapOpen(this.quest, gap.lock));
  }

  private swim(delta: number): void {
    const before = this.swimmer;
    const walls = this.walls();
    this.swimmer = swimThrough(before, this.target, delta, walls);
    const seconds = Math.max(delta, 1) / 1000;
    const velocity = { x: (this.swimmer.x - before.x) / seconds, y: (this.swimmer.y - before.y) / seconds };
    this.pose = turn(this.pose, velocity, delta);
    this.player.setPosition(this.swimmer.x, this.swimmer.y).setFlipX(this.pose.facing < 0).setAngle(spriteAngle(this.pose));
    this.player.anims.timeScale = tailBeat(Math.hypot(velocity.x, velocity.y));
    this.trail = extendTrail(this.trail, this.swimmer);
    this.followers.update(this.trail, delta, walls);
  }

  private followCamera(delta: number): void {
    const camera = this.cameras.main;
    const reach = AREA_WIDTH * (openGaps(this.quest) + 1);
    camera.setScroll(easeCamera(camera.scrollX, cameraGoal(this.swimmer.x, reach, WIDTH), delta), 0);
  }

  private head(): Point {
    return headOf(this.swimmer, this.pose);
  }

  private progressed(next: Quest): void {
    this.quest = next;
    this.idleMs = 0;
  }

  private near(target: Point, radius: number): boolean {
    return touchPoints(this.swimmer, this.pose).some((point) => reaches(point, target, radius));
  }

  private touchesGap(index: number): boolean {
    return touchesRect(touchPoints(this.swimmer, this.pose), gapRect(GAPS[index]), LOCK_REACH);
  }

  private checkTouches(): void {
    this.checkPearls();
    this.checkFriend('gold', this.stage.gold);
    this.checkBoulder();
    this.checkFish();
    this.checkLamps();
    this.checkFriend('sky', this.stage.sky);
    this.checkTreasure();
  }

  private checkPearls(): void {
    if (gapOpen(this.quest, 'door')) {
      return;
    }
    const touching = touchPoints(this.swimmer, this.pose);
    if (openClams(this, this.stage.pearls, touching, this.clockMs) > 0) {
      this.idleMs = 0;
      playSfx(this, 'clam');
    }
    const found = collectPearls(findable(this.stage.pearls, this.quest.pearls, this.clockMs), touching);
    for (const index of found) {
      const slot = this.quest.pearls.filter(Boolean).length;
      this.progressed(findPearl(this.quest, index));
      playSfx(this, 'pearl', { detune: slot * PEARL_DETUNE_CENTS });
      const opens = gapOpen(this.quest, 'door');
      collectPearl(this, this.stage.pearls[index], this.stage.door.socket(slot), () => {
        this.stage.door.fill(slot);
        if (opens) {
          playSfx(this, 'door');
          this.stage.door.open();
        }
      });
    }
  }

  private checkFriend(look: Follower, sprite: Phaser.GameObjects.Sprite): void {
    if (this.quest.followers.includes(look) || !this.near(sprite, FRIEND_RADIUS)) {
      return;
    }
    this.progressed(joinFriend(this.quest, look));
    playSfx(this, 'friend');
    greet(this, sprite, () => this.followers.join(sprite, FOLLOWER_DEPTH));
  }

  private checkBoulder(): void {
    if (this.quest.boulderMoved) {
      return;
    }
    const { boulder, boulderThought } = this.stage;
    const hasFriend = this.quest.followers.includes('gold');
    if (!hasFriend && areaOf(this.swimmer.x) === BOULDER_GAP) {
      boulderThought.show();
    }
    if (!this.touchesGap(BOULDER_GAP)) {
      return;
    }
    if (!hasFriend) {
      if (wobble(this, boulder)) {
        playSfx(this, 'bonk');
        boulderThought.pulse();
      }
      return;
    }
    this.progressed(pushBoulder(this.quest));
    boulderThought.hide();
    playSfx(this, 'roll');
    rollAway(this, boulder);
  }

  private checkFish(): void {
    if (this.quest.fishAwake || openGaps(this.quest) < FISH_GAP) {
      return;
    }
    const { fish, fishThought, horn } = this.stage;
    if (areaOf(this.swimmer.x) === FISH_GAP) {
      fishThought.show();
    }
    if (this.touchesGap(FISH_GAP) && wobble(this, fish.sprite)) {
      playSfx(this, 'bonk');
      fishThought.pulse();
    }
    if (!this.near(TREK.horn, FRIEND_RADIUS)) {
      return;
    }
    this.progressed(blowHorn(this.quest));
    playSfx(this, 'horn');
    fishThought.hide();
    this.tweens.add({ targets: horn, angle: -20, duration: 200, yoyo: true, repeat: 1 });
    sendNotes(this, TREK.horn, TREK.fish, () => fish.wake(TREK.fishParty));
  }

  private checkLamps(): void {
    this.quest.lamps.forEach((lit, index) => {
      if (lit || openGaps(this.quest) <= FISH_GAP || !this.near(TREK.lamps[index], FRIEND_RADIUS)) {
        return;
      }
      this.progressed(lightLamp(this.quest, index));
      playSfx(this, 'lamp');
      this.stage.cave.light(index);
      this.stage.caveDoor.fill(index);
      if (gapOpen(this.quest, 'caveDoor')) {
        playSfx(this, 'door');
        this.stage.caveDoor.open();
      }
    });
  }

  private checkTreasure(): void {
    if (openGaps(this.quest) < GAPS.length || !this.near(TREK.treasure, FRIEND_RADIUS)) {
      return;
    }
    this.progressed(reachTreasure(this.quest));
    this.hints.clear();
    this.strip.show(progress(this.quest));
    for (const sprite of [this.player, this.stage.mint, ...this.followers.sprites]) {
      this.tweens.add({ targets: sprite, alpha: 0, duration: 400 });
    }
    this.tweens.add({ targets: this.stage.treasure, scale: this.stage.treasure.scale * 1.12, duration: 300, yoyo: true, repeat: 2 });
    playSfx(this, 'hooray');
    this.finale = createFinale(
      this,
      () => this.scene.restart(),
      () => transitionTo(this, 'MenuScene')
    );
  }

  private prompt(delta: number): void {
    this.idleMs += delta;
    const goal = this.nearestGoal();
    if (goal) {
      const head = this.head();
      this.hints.update(delta, hintLevel(this.idleMs), head, goal, routeToward(head, goal));
    }
  }

  private goalTarget(goal: Goal): Target {
    const { stage } = this;
    switch (goal.kind) {
      case 'pearl':
        return hintTarget(stage.pearls[goal.index], this.clockMs);
      case 'friend':
        return stage.gold;
      case 'boulder':
        return stage.boulder;
      case 'horn':
        return stage.horn;
      case 'lamp':
        return stage.cave.lamps[goal.index];
      case 'treasure':
        return stage.treasure;
    }
  }

  private nearestGoal(): Target | null {
    const head = this.head();
    const targets = goals(this.quest).map((goal) => this.goalTarget(goal));
    return targets.reduce<Target | null>((best, target) => (best === null || distance(head, target) < distance(head, best) ? target : best), null);
  }
}
