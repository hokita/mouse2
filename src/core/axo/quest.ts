import type { Current } from './currents';
import { CURRENTS, LOCKS, lockById, wallLocks } from './stages';
import { LIGHT_BEARER, WALL_COUNT, hasFinds, hasLamps, hasSeats } from './trek';
import type { Friend, Lock } from './trek';


type Seat = Friend | null;
const ROOF_GAP = 30;

interface Roof {
  lock: string;
  crew: readonly Friend[];
}

export interface PadRef {
  lock: string;
  index: number;
}

export interface Quest {
  found: Readonly<Record<string, readonly boolean[]>>;
  lit: Readonly<Record<string, readonly boolean[]>>;
  seats: Readonly<Record<string, readonly Seat[]>>;
  followers: readonly Friend[];
  opened: readonly string[];
  roof: Roof | null;
  finished: boolean;
}

const blank = <T>(count: number, value: T): T[] => Array.from({ length: count }, () => value);

function tableOf<T>(pick: (lock: Lock) => number | null, value: T): Record<string, T[]> {
  const table: Record<string, T[]> = {};
  for (const lock of LOCKS) {
    const count = pick(lock);
    if (count !== null) {
      table[lock.id] = blank(count, value);
    }
  }
  return table;
}

export function createQuest(): Quest {
  return {
    found: tableOf((lock) => (hasFinds(lock) ? lock.finds.length : null), false),
    lit: tableOf((lock) => (hasLamps(lock) ? lock.lamps.length : null), false),
    seats: tableOf<Seat>((lock) => (hasSeats(lock) ? lock.pads.length : null), null),
    followers: [],
    opened: [],
    roof: null,
    finished: false,
  };
}

const all = (marks: readonly unknown[] | undefined): boolean => (marks ?? []).every(Boolean);
const isOpened = (quest: Quest, id: string): boolean => quest.opened.includes(id);
const emptySeats = (quest: Quest, id: string): Seat[] => (quest.seats[id] ?? []).map(() => null);

function latch(quest: Quest): Quest {
  const ready = LOCKS.filter(
    (lock) => lock.kind === 'blocks' && !isOpened(quest, lock.id) && all(quest.found[lock.id]) && all(quest.lit[lock.id]) && all(quest.seats[lock.id])
  );
  if (ready.length === 0) {
    return quest;
  }
  const seats = { ...quest.seats };
  for (const lock of ready) {
    seats[lock.id] = emptySeats(quest, lock.id);
  }
  return { ...quest, seats, opened: [...quest.opened, ...ready.map((lock) => lock.id)] };
}

const mark = (marks: readonly boolean[] | undefined, index: number): boolean[] => (marks ?? []).map((was, i) => was || i === index);

export function find(quest: Quest, lock: string, index: number): Quest {
  if (quest.found[lock]?.[index] !== false) {
    return quest;
  }
  return latch({ ...quest, found: { ...quest.found, [lock]: mark(quest.found[lock], index) } });
}

export function joinFriend(quest: Quest, look: Friend): Quest {
  return quest.followers.includes(look) ? quest : { ...quest, followers: [...quest.followers, look] };
}

export function freeFollowers(quest: Quest): Friend[] {
  const busy = new Set<Friend>([...Object.values(quest.seats).flat().filter((seat): seat is Friend => seat !== null), ...(quest.roof?.crew ?? [])]);
  return quest.followers.filter((look) => !busy.has(look));
}

const open = (quest: Quest, id: string): Quest => (isOpened(quest, id) ? quest : { ...quest, opened: [...quest.opened, id] });

export function push(quest: Quest, id: string): Quest {
  const lock = lockById(id);
  if (lock.kind !== 'push') {
    return quest;
  }
  const free = freeFollowers(quest);
  return lock.crew.every((look) => free.includes(look)) ? open(quest, id) : quest;
}

export function wakeFish(quest: Quest, id: string): Quest {
  return lockById(id).kind === 'fish' ? open(quest, id) : quest;
}

export function nextSitter(quest: Quest): Friend | null {
  const sitters = freeFollowers(quest).filter((look) => look !== LIGHT_BEARER);
  return sitters[sitters.length - 1] ?? null;
}

export function seat(quest: Quest, lock: string, index: number): Quest {
  const seats = quest.seats[lock];
  const look = nextSitter(quest);
  if (!seats || seats[index] !== null || isOpened(quest, lock) || look === null) {
    return quest;
  }
  return latch({ ...quest, seats: { ...quest.seats, [lock]: seats.map((was, i) => (i === index ? look : was)) } });
}

export function holds(quest: Quest, lock: string, axoPad: PadRef | null): boolean {
  if (isOpened(quest, lock)) {
    return true;
  }
  const seats = quest.seats[lock] ?? [];
  return seats.length > 0 && seats.every((sitter, index) => sitter !== null || (axoPad?.lock === lock && axoPad.index === index));
}

export function passPads(quest: Quest, lock: string): Quest {
  if (isOpened(quest, lock) || lockById(lock).kind !== 'pads' || !holds(quest, lock, null)) {
    return quest;
  }
  return { ...quest, seats: { ...quest.seats, [lock]: emptySeats(quest, lock) }, opened: [...quest.opened, lock] };
}

export function raiseRoof(quest: Quest, id: string): Quest {
  const lock = lockById(id);
  const free = freeFollowers(quest);
  if (lock.kind !== 'roof' || quest.roof !== null || isOpened(quest, id) || free.length < lock.row.length) {
    return quest;
  }
  return { ...quest, roof: { lock: id, crew: free.slice(0, lock.row.length) } };
}

export function passRoof(quest: Quest): Quest {
  return quest.roof === null ? quest : { ...open(quest, quest.roof.lock), roof: null };
}

export function lightLamp(quest: Quest, lock: string, index: number): Quest {
  if (quest.lit[lock]?.[index] !== false || !freeFollowers(quest).includes(LIGHT_BEARER)) {
    return quest;
  }
  return latch({ ...quest, lit: { ...quest.lit, [lock]: mark(quest.lit[lock], index) } });
}

export function gapOpen(quest: Quest, id: string): boolean {
  const lock = lockById(id);
  switch (lock.kind) {
    case 'door':
      return all(quest.found[id]);
    case 'lamps':
      return all(quest.lit[id]);
    case 'pads':
      return holds(quest, id, null);
    case 'roof':
      return isOpened(quest, id) || quest.roof?.lock === id;
    case 'push':
    case 'fish':
    case 'blocks':
      return isOpened(quest, id);
  }
}

export function wallOpen(quest: Quest, wall: number): boolean {
  return wallLocks(wall).some((lock) => gapOpen(quest, lock.id));
}

export function openWalls(quest: Quest): number {
  for (let wall = 0; wall < WALL_COUNT; wall += 1) {
    if (!wallOpen(quest, wall)) {
      return wall;
    }
  }
  return WALL_COUNT;
}

export function reachTreasure(quest: Quest): Quest {
  return openWalls(quest) === WALL_COUNT ? { ...quest, finished: true } : quest;
}

export function progress(quest: Quest): number {
  return openWalls(quest) + (quest.finished ? 1 : 0);
}

export function activeCurrents(quest: Quest): Current[] {
  const falls = LOCKS.flatMap((lock): Current[] => {
    if (lock.kind !== 'roof' || isOpened(quest, lock.id)) {
      return [];
    }
    if (quest.roof?.lock === lock.id) {
      return [{ ...lock.fall, bottom: Math.min(...lock.row.map((spot) => spot.y)) - ROOF_GAP }];
    }
    return [lock.fall];
  });
  return [...CURRENTS, ...falls];
}
