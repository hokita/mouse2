import { GAPS } from './trek';
import type { LockKind } from './trek';

export type Follower = 'gold' | 'sky';

export interface Quest {
  pearls: readonly boolean[];
  followers: readonly Follower[];
  boulderMoved: boolean;
  fishAwake: boolean;
  lamps: readonly boolean[];
  finished: boolean;
}

export type Goal =
  | { kind: 'pearl'; index: number }
  | { kind: 'friend' }
  | { kind: 'boulder' }
  | { kind: 'horn' }
  | { kind: 'lamp'; index: number }
  | { kind: 'treasure' };

const PEARLS = 3;
const LAMPS = 3;

export function createQuest(): Quest {
  return {
    pearls: Array.from({ length: PEARLS }, () => false),
    followers: [],
    boulderMoved: false,
    fishAwake: false,
    lamps: Array.from({ length: LAMPS }, () => false),
    finished: false,
  };
}

const mark = (flags: readonly boolean[], index: number): boolean[] => flags.map((was, i) => was || i === index);

export function findPearl(quest: Quest, index: number): Quest {
  return { ...quest, pearls: mark(quest.pearls, index) };
}

export function joinFriend(quest: Quest, look: Follower): Quest {
  return quest.followers.includes(look) ? quest : { ...quest, followers: [...quest.followers, look] };
}

export function pushBoulder(quest: Quest): Quest {
  return quest.followers.includes('gold') ? { ...quest, boulderMoved: true } : quest;
}

export function blowHorn(quest: Quest): Quest {
  return { ...quest, fishAwake: true };
}

export function lightLamp(quest: Quest, index: number): Quest {
  return { ...quest, lamps: mark(quest.lamps, index) };
}

export function gapOpen(quest: Quest, lock: LockKind): boolean {
  switch (lock) {
    case 'door':
      return quest.pearls.every(Boolean);
    case 'boulder':
      return quest.boulderMoved;
    case 'fish':
      return quest.fishAwake;
    case 'caveDoor':
      return quest.lamps.every(Boolean);
  }
}

export function openGaps(quest: Quest): number {
  const shut = GAPS.findIndex((gap) => !gapOpen(quest, gap.lock));
  return shut === -1 ? GAPS.length : shut;
}

export function reachTreasure(quest: Quest): Quest {
  return openGaps(quest) === GAPS.length ? { ...quest, finished: true } : quest;
}

export function progress(quest: Quest): number {
  return openGaps(quest) + (quest.finished ? 1 : 0);
}

const unset = (flags: readonly boolean[]): number[] => flags.flatMap((done, index) => (done ? [] : [index]));

export function goals(quest: Quest): Goal[] {
  if (quest.finished) {
    return [];
  }
  switch (GAPS[openGaps(quest)]?.lock) {
    case 'door':
      return unset(quest.pearls).map((index) => ({ kind: 'pearl', index }));
    case 'boulder':
      return quest.followers.includes('gold') ? [{ kind: 'boulder' }] : [{ kind: 'friend' }];
    case 'fish':
      return [{ kind: 'horn' }];
    case 'caveDoor':
      return unset(quest.lamps).map((index) => ({ kind: 'lamp', index }));
    case undefined:
      return [{ kind: 'treasure' }];
  }
}
