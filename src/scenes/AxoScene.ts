import Phaser from 'phaser';
import { playMusic, playSfx } from '../audio/bus';
import { PLAYER_LOOK } from '../core/axo/axoSprites';
import { hintLevel } from '../core/axo/hint';
import { headOf, spriteAngle, tailBeat, touchPoints, turn } from '../core/axo/heading';
import type { Pose } from '../core/axo/heading';
import { FRIEND_RADIUS, collectPearls, nearestPearl, reaches } from '../core/axo/pickup';
import type { Point } from '../core/axo/point';
import { SCENES } from '../core/axo/scenes';
import type { PondScene } from '../core/axo/scenes';
import { createSession, findPearls, meetFriend, nextScene, pearlsLeft } from '../core/axo/session';
import type { Session } from '../core/axo/session';
import { fingerTarget, swimToward } from '../core/axo/swim';
import { PALETTE } from '../ui/theme';
import { createBackButton, createSoundButton, transitionTo } from '../ui/widgets';
import { addAxolotl, loadAxoArt } from './axo/axoArt';
import { createFinale } from './axo/finale';
import type { Finale } from './axo/finale';
import { celebrate, createFriend, revealFriend } from './axo/friend';
import { HintPrompter } from './axo/hintPrompter';
import { collectPearl, createPearls, findable, hintTarget, openClams, placePearls } from './axo/pearls';
import type { PearlView } from './axo/pearls';
import { WORLD_DEPTH, createPondBackdrop, placeDecor } from './axo/pondWorld';
import { createTray } from './axo/tray';
import type { Tray } from './axo/tray';

const ACCENT = PALETTE.axolotl;
const LEAVE_HOLD_MS = 1000;
const ENTRY = { x: -90, y: 400 };
const ENTRY_SWIM_TO = { x: 120, y: 400 };
const PEARL_DETUNE_CENTS = 200;

interface AxoSceneData {
  scene?: number;
}

export class AxoScene extends Phaser.Scene {
  private session!: Session;
  private pond!: PondScene;
  private swimmer!: Point;
  private pose!: Pose;
  private player!: Phaser.GameObjects.Sprite;
  private friend!: Phaser.GameObjects.Sprite;
  private pearls: PearlView[] = [];
  private tray!: Tray;
  private target: Point | null = null;
  private press: Point = { x: 0, y: 0 };
  private clockMs = 0;
  private idleMs = 0;
  private hints!: HintPrompter;
  private finale: Finale | null = null;
  private friendOut = false;

  constructor() {
    super('AxoScene');
  }

  init(data: AxoSceneData): void {
    this.session = createSession(data.scene ?? 0);
    this.pond = SCENES[this.session.scene];
    this.target = { ...ENTRY_SWIM_TO };
    this.clockMs = 0;
    this.idleMs = 0;
    this.finale = null;
    this.friendOut = false;
  }

  preload(): void {
    loadAxoArt(this);
  }

  create(): void {
    createPondBackdrop(this);
    placeDecor(this, this.pond.decor);
    this.pearls = createPearls(this, this.pond.pearls);
    this.tray = createTray(this, this.pond.pearls.length, 0);
    this.friend = createFriend(this, this.pond.friend);
    this.swimmer = { ...ENTRY };
    this.pose = { facing: 1, pitch: 0 };
    this.player = addAxolotl(this, PLAYER_LOOK, ENTRY.x, ENTRY.y).setDepth(WORLD_DEPTH.player);
    this.hints = new HintPrompter(this);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.press = { x: pointer.worldX, y: pointer.worldY };
      this.steer(pointer);
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => pointer.isDown && this.steer(pointer));

    createBackButton(this, { accent: ACCENT, holdMs: LEAVE_HOLD_MS, onTap: () => transitionTo(this, 'MenuScene') });
    createSoundButton(this, { accent: ACCENT });
    playMusic(this, 'pond');
    this.cameras.main.fadeIn(320, 0, 0, 0);
  }

  update(_time: number, delta: number): void {
    this.clockMs += delta;
    if (this.finale) {
      this.finale.update(this.clockMs);
      return;
    }
    placePearls(this.pearls, this.session.found, this.clockMs);
    if (this.session.phase === 'reunion') {
      return;
    }
    this.swim(delta);
    this.checkReach();
    this.prompt(delta);
  }

  private steer(pointer: Phaser.Input.Pointer): void {
    if (this.session.phase === 'reunion' || this.finale) {
      return;
    }
    this.target = fingerTarget({ x: pointer.worldX, y: pointer.worldY }, this.press);
  }

  private swim(delta: number): void {
    if (!this.target) {
      return;
    }
    const before = this.swimmer;
    this.swimmer = swimToward(before, this.target, delta);
    const seconds = Math.max(delta, 1) / 1000;
    const velocity = { x: (this.swimmer.x - before.x) / seconds, y: (this.swimmer.y - before.y) / seconds };
    this.pose = turn(this.pose, velocity, delta);
    this.player
      .setPosition(this.swimmer.x, this.swimmer.y)
      .setFlipX(this.pose.facing < 0)
      .setAngle(spriteAngle(this.pose));
    this.player.anims.timeScale = tailBeat(Math.hypot(velocity.x, velocity.y));
  }

  private head(): Point {
    return headOf(this.swimmer, this.pose);
  }

  private checkReach(): void {
    if (this.session.phase === 'collecting') {
      const touching = touchPoints(this.swimmer, this.pose);
      if (openClams(this, this.pearls, touching, this.clockMs) > 0) {
        this.idleMs = 0;
        playSfx(this, 'clam');
      }
      const found = collectPearls(findable(this.pearls, this.session.found, this.clockMs), touching);
      if (found.length > 0) {
        this.collect(found);
      }
      return;
    }
    if (this.session.phase === 'friend' && this.friendOut && touchPoints(this.swimmer, this.pose).some((point) => reaches(point, this.friend, FRIEND_RADIUS))) {
      this.reunite();
    }
  }

  private collect(indexes: number[]): void {
    const already = this.pond.pearls.length - pearlsLeft(this.session);
    this.session = findPearls(this.session, indexes);
    this.idleMs = 0;
    indexes.forEach((index, order) => {
      const slot = already + order;
      playSfx(this, 'pearl', { detune: slot * PEARL_DETUNE_CENTS });
      collectPearl(this, this.pearls[index], this.tray.slot(slot), () => this.tray.fill(slot));
    });
    if (this.session.phase === 'friend') {
      revealFriend(this, this.friend, this.pond.friend, () => {
        this.friendOut = true;
        this.idleMs = 0;
        playSfx(this, 'friend');
      });
    }
  }

  private reunite(): void {
    this.session = meetFriend(this.session);
    this.hints.clear();
    playSfx(this, 'hooray');
    celebrate(this, [this.player, this.friend], () => this.advance());
  }

  private advance(): void {
    this.session = nextScene(this.session);
    if (this.session.phase === 'finale') {
      this.finale = createFinale(
        this,
        () => this.scene.restart({ scene: 0 }),
        () => transitionTo(this, 'MenuScene')
      );
      playSfx(this, 'hooray');
      return;
    }
    this.cameras.main.fadeOut(260, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.restart({ scene: this.session.scene });
    });
  }

  private prompt(delta: number): void {
    this.idleMs += delta;
    const goal = this.goal();
    if (goal) {
      this.hints.update(delta, hintLevel(this.idleMs), this.head(), goal);
    }
  }

  private goal(): Phaser.GameObjects.Image | Phaser.GameObjects.Sprite | null {
    if (this.session.phase === 'friend') {
      return this.friendOut ? this.friend : null;
    }
    const index = nearestPearl(findable(this.pearls, this.session.found, this.clockMs), this.head());
    return index === null ? null : hintTarget(this.pearls[index], this.clockMs);
  }
}

