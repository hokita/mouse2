import { FRIEND_SPOTS, LOCKS, wallLocks } from './stages';
import { freeFollowers, holds, nextSitter, openWalls } from './quest';
import type { Quest } from './quest';
import { FRIENDS, LIGHT_BEARER, areaOf, hasFinds, hasLamps, hasSeats } from './trek';
import type { Friend, Lock } from './trek';

export type Goal =
  | { kind: 'find'; lock: string; index: number }
  | { kind: 'friend'; look: Friend }
  | { kind: 'push'; lock: string }
  | { kind: 'horn'; lock: string }
  | { kind: 'pad'; lock: string; index: number }
  | { kind: 'pass'; lock: string }
  | { kind: 'fall'; lock: string }
  | { kind: 'lamp'; lock: string; index: number }
  | { kind: 'treasure' };

const missingFriends = (quest: Quest, wall: number): Goal[] =>
  FRIENDS.filter((look) => areaOf(FRIEND_SPOTS[look].x) <= wall && !quest.followers.includes(look)).map((look) => ({ kind: 'friend', look }));

function finds(quest: Quest, lock: Lock): Goal[] {
  if (!hasFinds(lock) || (lock.kind === 'door' && lock.dark && !quest.followers.includes(LIGHT_BEARER))) {
    return [];
  }
  return (quest.found[lock.id] ?? []).flatMap((done, index): Goal[] => (done ? [] : [{ kind: 'find', lock: lock.id, index }]));
}

function lamps(quest: Quest, lock: Lock): Goal[] {
  if (!hasLamps(lock) || !freeFollowers(quest).includes(LIGHT_BEARER)) {
    return [];
  }
  return (quest.lit[lock.id] ?? []).flatMap((done, index): Goal[] => (done ? [] : [{ kind: 'lamp', lock: lock.id, index }]));
}

function pads(quest: Quest, lock: Lock): Goal[] {
  if (!hasSeats(lock) || nextSitter(quest) === null) {
    return [];
  }
  return (quest.seats[lock.id] ?? []).flatMap((sitter, index): Goal[] => (sitter === null ? [{ kind: 'pad', lock: lock.id, index }] : []));
}

function lockGoals(quest: Quest, lock: Lock): Goal[] {
  switch (lock.kind) {
    case 'push': {
      const free = freeFollowers(quest);
      return lock.crew.every((look) => free.includes(look)) ? [{ kind: 'push', lock: lock.id }] : [];
    }
    case 'fish':
      return [{ kind: 'horn', lock: lock.id }];
    case 'roof':
      return freeFollowers(quest).length >= lock.row.length ? [{ kind: 'fall', lock: lock.id }] : [];
    default:
      return [...finds(quest, lock), ...pads(quest, lock), ...lamps(quest, lock)];
  }
}

function pendingPass(quest: Quest): Goal[] {
  if (quest.roof) {
    return [{ kind: 'pass', lock: quest.roof.lock }];
  }
  const held = LOCKS.find((lock) => lock.kind === 'pads' && !quest.opened.includes(lock.id) && holds(quest, lock.id, null));
  return held ? [{ kind: 'pass', lock: held.id }] : [];
}

export function goals(quest: Quest): Goal[] {
  if (quest.finished) {
    return [];
  }
  const passing = pendingPass(quest);
  if (passing.length > 0) {
    return passing;
  }
  const wall = openWalls(quest);
  const locks = wallLocks(wall);
  if (locks.length === 0) {
    return [{ kind: 'treasure' }];
  }
  return [...missingFriends(quest, wall), ...locks.flatMap((lock) => lockGoals(quest, lock))];
}
