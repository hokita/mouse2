import { insideRect } from './currents';
import { FRIEND_RADIUS, collectPearls, reaches } from './pickup';
import type { FindablePearl } from './pickup';
import { distance } from './point';
import type { Point } from './point';
import {
  activeCurrents,
  find,
  freeFollowers,
  gapOpen,
  holds,
  joinFriend,
  lightLamp,
  openWalls,
  passPads,
  passRoof,
  push,
  raiseRoof,
  reachTreasure,
  seat,
  wakeFish,
  wallOpen,
} from './quest';
import type { PadRef, Quest } from './quest';
import { FRIEND_SPOTS, LOCKS, TREASURE } from './stages';
import { FRIENDS, WALL_COUNT, hasFinds, hasLamps, hasSeats } from './trek';
import type { Friend, Lock, RoofLock } from './trek';
import { BODY_RADIUS, LOCK_REACH, gapRect, touchesRect } from './walls';

const PAD_REACH = 50;
export const PASS_MARGIN = 70;

export type Happening =
  | { kind: 'find'; lock: string; index: number; slot: number }
  | { kind: 'join'; look: Friend }
  | { kind: 'bump'; lock: string }
  | { kind: 'push'; lock: string }
  | { kind: 'horn'; lock: string }
  | { kind: 'seat'; lock: string; index: number; look: Friend }
  | { kind: 'padsPassed'; lock: string; freed: Friend[] }
  | { kind: 'roofUp'; lock: string; crew: readonly Friend[] }
  | { kind: 'roofPassed'; lock: string; crew: readonly Friend[] }
  | { kind: 'lamp'; lock: string; index: number }
  | { kind: 'flicker'; lock: string; index: number }
  | { kind: 'opened'; lock: string }
  | { kind: 'treasure' };

export type Findables = Readonly<Record<string, readonly FindablePearl[]>>;

export interface Contact {
  body: Point;
  touching: readonly Point[];
  finds: Findables;
}

export interface Touched {
  quest: Quest;
  happened: Happening[];
}

export function padUnder(body: Point): PadRef | null {
  for (const lock of LOCKS) {
    if (!hasSeats(lock)) {
      continue;
    }
    const index = lock.pads.findIndex((pad) => distance(body, pad) < PAD_REACH);
    if (index !== -1) {
      return { lock: lock.id, index };
    }
  }
  return null;
}

function inFall(quest: Quest, lock: RoofLock, body: Point): boolean {
  const fall = activeCurrents(quest).find((current) => current.left === lock.fall.left && current.right === lock.fall.right);
  return fall !== undefined && insideRect(body, fall, BODY_RADIUS);
}

class Step {
  readonly happened: Happening[] = [];

  constructor(
    public quest: Quest,
    private readonly contact: Contact
  ) {}

  near(spot: Point, radius = FRIEND_RADIUS): boolean {
    return this.contact.touching.some((point) => reaches(point, spot, radius));
  }

  touchesLock(lock: Lock): boolean {
    return touchesRect(this.contact.touching, gapRect(lock.gap), LOCK_REACH);
  }

  apply(next: Quest, happening: Happening): boolean {
    if (next === this.quest) {
      return false;
    }
    this.quest = next;
    this.happened.push(happening);
    return true;
  }

  bump(lock: string): void {
    this.happened.push({ kind: 'bump', lock });
  }

  finds(lock: Lock): void {
    if (!hasFinds(lock) || (lock.kind === 'door' ? wallOpen(this.quest, lock.gap.wall) : gapOpen(this.quest, lock.id))) {
      return;
    }
    for (const index of collectPearls(this.contact.finds[lock.id] ?? [], this.contact.touching)) {
      const slot = (this.quest.found[lock.id] ?? []).filter(Boolean).length;
      this.apply(find(this.quest, lock.id, index), { kind: 'find', lock: lock.id, index, slot });
    }
  }

  friends(): void {
    for (const look of FRIENDS) {
      if (!this.quest.followers.includes(look) && this.near(FRIEND_SPOTS[look])) {
        this.apply(joinFriend(this.quest, look), { kind: 'join', look });
      }
    }
  }

  push(lock: Lock): void {
    if (lock.kind !== 'push' || wallOpen(this.quest, lock.gap.wall) || !this.touchesLock(lock)) {
      return;
    }
    if (!this.apply(push(this.quest, lock.id), { kind: 'push', lock: lock.id })) {
      this.bump(lock.id);
    }
  }

  fish(lock: Lock): void {
    if (lock.kind !== 'fish' || gapOpen(this.quest, lock.id) || openWalls(this.quest) < lock.gap.wall) {
      return;
    }
    if (this.touchesLock(lock)) {
      this.bump(lock.id);
    }
    if (this.near(lock.horn)) {
      this.apply(wakeFish(this.quest, lock.id), { kind: 'horn', lock: lock.id });
    }
  }

  pad(): void {
    const pad = padUnder(this.contact.body);
    const free = freeFollowers(this.quest);
    const look = free[free.length - 1];
    if (pad && look) {
      this.apply(seat(this.quest, pad.lock, pad.index), { kind: 'seat', lock: pad.lock, index: pad.index, look });
    }
  }

  pass(lock: Lock): void {
    const beyond = this.contact.body.x > lock.gap.x + PASS_MARGIN;
    if (!beyond) {
      return;
    }
    if (lock.kind === 'pads' && !this.quest.opened.includes(lock.id) && holds(this.quest, lock.id, null)) {
      const freed = (this.quest.seats[lock.id] ?? []).filter((sitter): sitter is Friend => sitter !== null);
      this.apply(passPads(this.quest, lock.id), { kind: 'padsPassed', lock: lock.id, freed });
    }
    const roof = this.quest.roof;
    if (lock.kind === 'roof' && roof?.lock === lock.id) {
      this.apply(passRoof(this.quest), { kind: 'roofPassed', lock: lock.id, crew: roof.crew });
    }
  }

  fall(lock: Lock): void {
    if (lock.kind !== 'roof' || this.quest.roof !== null || gapOpen(this.quest, lock.id) || !inFall(this.quest, lock, this.contact.body)) {
      return;
    }
    const next = raiseRoof(this.quest, lock.id);
    if (!this.apply(next, { kind: 'roofUp', lock: lock.id, crew: next.roof?.crew ?? [] })) {
      this.bump(lock.id);
    }
  }

  lamps(lock: Lock): void {
    if (!hasLamps(lock)) {
      return;
    }
    lock.lamps.forEach((lamp, index) => {
      if (this.quest.lit[lock.id]?.[index] !== false || !this.near(lamp)) {
        return;
      }
      if (!this.apply(lightLamp(this.quest, lock.id, index), { kind: 'lamp', lock: lock.id, index })) {
        this.happened.push({ kind: 'flicker', lock: lock.id, index });
      }
    });
  }

  treasure(): void {
    if (openWalls(this.quest) === WALL_COUNT && this.near(TREASURE)) {
      this.apply(reachTreasure(this.quest), { kind: 'treasure' });
    }
  }
}

export function touch(quest: Quest, contact: Contact): Touched {
  const step = new Step(quest, contact);
  for (const lock of LOCKS) {
    step.finds(lock);
  }
  step.friends();
  for (const lock of LOCKS) {
    step.push(lock);
    step.fish(lock);
  }
  step.pad();
  for (const lock of LOCKS) {
    step.pass(lock);
    step.fall(lock);
    step.lamps(lock);
  }
  step.treasure();
  const opened = LOCKS.filter((lock) => !gapOpen(quest, lock.id) && gapOpen(step.quest, lock.id)).map((lock): Happening => ({ kind: 'opened', lock: lock.id }));
  return { quest: step.quest, happened: [...step.happened, ...opened] };
}
