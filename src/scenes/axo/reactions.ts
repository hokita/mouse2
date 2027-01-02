import Phaser from 'phaser';
import { playSfx } from '../../audio/bus';
import { pushSpots } from '../../core/axo/help';
import type { Happening } from '../../core/axo/contact';
import { freeFollowers } from '../../core/axo/quest';
import type { Quest } from '../../core/axo/quest';
import { throughGap } from '../../core/axo/route';
import { FISH_PARTY, lockById } from '../../core/axo/stages';
import type { Friend } from '../../core/axo/trek';
import { prefersReducedMotion } from '../../ui/motion';
import { addProp } from './axoArt';
import { WORLD_DEPTH } from './pondWorld';
import type { Followers } from './followers';
import { greet } from './friend';
import { rollAway, sendNotes, wobble } from './locks';
import { collectPearl } from './pearls';
import type { TrekStage } from './trekStage';

const PEARL_DETUNE_CENTS = 200;
const DOOR_AFTER_LANDING_MS = 650;
const SIT_BEFORE_LEAVING_MS = 900;

export class Reactions {
  private readonly sitters = new Map<string, Friend[]>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly stage: TrekStage,
    private readonly followers: Followers
  ) {}

  play(happening: Happening, before: Quest, after: Quest): void {
    switch (happening.kind) {
      case 'find':
        return this.found(happening.lock, happening.index, happening.slot, after);
      case 'join':
        return this.joined(happening.look);
      case 'bump':
        return this.bumped(happening.lock, after);
      case 'push':
        return this.pushed(happening.lock);
      case 'horn':
        return this.tooted();
      case 'seat':
        return this.seated(happening.lock, happening.index, happening.look);
      case 'padsPassed':
        return this.passedPads(happening.lock, happening.freed);
      case 'roofUp':
        return this.roofed(happening.lock, happening.crew);
      case 'roofPassed':
        return this.unroofed(happening.lock, happening.crew);
      case 'lamp':
        return this.litLamp(happening.lock, happening.index);
      case 'flicker':
        return this.stage.lamps.flicker(happening.lock, happening.index);
      case 'opened':
        return this.opened(happening.lock, before);
      case 'treasure':
        return;
    }
  }

  private found(lock: string, index: number, slot: number, after: Quest): void {
    const view = this.stage.pearls[lock]?.[index];
    if (!view) {
      return;
    }
    playSfx(this.scene, 'pearl', { detune: slot * PEARL_DETUNE_CENTS });
    const gate = this.stage.blockGates[lock];
    if (gate) {
      const complete = (after.found[lock] ?? []).every(Boolean);
      collectPearl(this.scene, view, gate.socket(slot), () => {
        gate.fill(slot);
        if (complete && gate.clear({ kind: 'pearls' })) {
          playSfx(this.scene, 'block');
        }
      });
      return;
    }
    const door = this.stage.doors[lock];
    collectPearl(this.scene, view, door.socket(slot), () => door.fill(slot));
  }

  private joined(look: Friend): void {
    const sprite = this.stage.friends[look];
    playSfx(this.scene, 'friend');
    greet(this.scene, sprite, () => this.followers.join(look, sprite));
  }

  private bumped(lock: string, after: Quest): void {
    const roof = this.stage.roofs[lock];
    if (roof) {
      roof.show(freeFollowers(after));
      return;
    }
    const stone = this.stage.stones[lock];
    const fish = this.stage.fish;
    const target = stone?.image ?? (fish?.lock === lock ? fish.fish.sprite : null);
    if (!target || !wobble(this.scene, target)) {
      return;
    }
    playSfx(this.scene, 'bonk');
    (stone?.thought ?? fish?.thought)?.pulse();
  }

  private pushed(lock: string): void {
    const stone = this.stage.stones[lock];
    stone.thought.hide();
    playSfx(this.scene, 'roll');
    const found = lockById(lock);
    if (found.kind !== 'push') return;
    const spots = pushSpots(found.gap, found.crew.length);
    found.crew.forEach((look, index) => this.followers.help(look, spots[index], 1300));
    if (prefersReducedMotion()) {
      stone.image.setVisible(false);
    } else {
      this.scene.time.delayedCall(350, () => rollAway(this.scene, stone.image));
    }
  }

  private tooted(): void {
    const scene = this.stage.fish;
    if (!scene) {
      return;
    }
    const lock = lockById(scene.lock);
    playSfx(this.scene, 'horn');
    scene.thought.hide();
    this.scene.tweens.add({ targets: scene.horn, angle: -20, duration: 200, yoyo: true, repeat: 1 });
    if (lock.kind === 'fish') {
      sendNotes(this.scene, lock.horn, lock.fish, () => scene.fish.wake(FISH_PARTY));
    }
  }

  private seated(lock: string, index: number, look: Friend): void {
    playSfx(this.scene, 'pad');
    this.followers.sendTo(look, this.stage.pads.seat(lock, index));
    this.sitters.set(lock, [...(this.sitters.get(lock) ?? []), look]);
    this.stage.pads.light(lock, index, true);
    const gate = this.stage.blockGates[lock];
    if (gate) {
      gate.light({ kind: 'pad', index });
      if (gate.clear({ kind: 'pad', index })) {
        playSfx(this.scene, 'block');
      }
    }
  }

  private passedPads(lock: string, freed: readonly Friend[]): void {
    const via = throughGap(lockById(lock).gap, true);
    freed.forEach((look) => this.followers.callBack(look, via));
    this.sitters.delete(lock);
  }

  private roofed(lock: string, crew: readonly Friend[]): void {
    const found = lockById(lock);
    if (found.kind !== 'roof') {
      return;
    }
    playSfx(this.scene, 'calm');
    crew.forEach((look, index) => this.followers.sendTo(look, found.row[index]));
  }

  private unroofed(lock: string, crew: readonly Friend[]): void {
    const via = throughGap(lockById(lock).gap, true);
    crew.forEach((look) => this.followers.callBack(look, via));
  }

  private litLamp(lock: string, index: number): void {
    playSfx(this.scene, 'lamp');
    const lamp = this.stage.lamps.image(lock, index);
    const moon = this.followers.spriteOf('moon');
    this.followers.help('moon', { x: lamp.x - 50, y: lamp.y - 35 }, 900);
    if (moon && !prefersReducedMotion()) {
      const bubble = addProp(this.scene, 'bubble', moon.x, moon.y).setScale(0.12).setDepth(WORLD_DEPTH.player + 0.1);
      this.scene.tweens.add({ targets: bubble, x: lamp.x, y: lamp.y - 40, alpha: 0, duration: 400, onComplete: () => bubble.destroy() });
    }
    this.stage.lamps.light(lock, index);
    this.stage.doors[lock]?.fill(index);
    const gate = this.stage.blockGates[lock];
    if (gate) {
      gate.light({ kind: 'lamp', index });
      if (gate.clear({ kind: 'lamp', index })) {
        playSfx(this.scene, 'block');
      }
    }
  }

  private opened(lock: string, before: Quest): void {
    const found = lockById(lock);
    const door = this.stage.doors[lock];
    if (door) {
      this.scene.time.delayedCall(DOOR_AFTER_LANDING_MS, () => {
        playSfx(this.scene, 'door');
        door.open();
      });
      return;
    }
    if (found.kind === 'pads') {
      playSfx(this.scene, 'gate');
      return;
    }
    if (found.kind === 'blocks') {
      playSfx(this.scene, 'door');
      const sitters = this.sitters.get(lock) ?? (before.seats[lock] ?? []).filter((s): s is Friend => s !== null);
      this.sitters.delete(lock);
      this.scene.time.delayedCall(SIT_BEFORE_LEAVING_MS, () => {
        found.pads.forEach((_, index) => this.stage.pads.light(lock, index, false));
        sitters.forEach((look) => this.followers.callBack(look, throughGap(found.gap, false)));
      });
    }
  }
}
