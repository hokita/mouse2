import type { Current } from './currents';
import type { Point } from './point';

export const AREA_WIDTH = 430;
export const AREA_COUNT = 20;
export const WALL_COUNT = AREA_COUNT - 1;
export const WORLD_WIDTH = AREA_WIDTH * AREA_COUNT;
export const WALL_HALF = 34;
export const SAND_TOP = 700;
export const PEARL_SPACING = 130;
const WANDER = { x: 50, y: 35, lapMs: 7000 } as const;

export type PearlKind = 'still' | 'wander' | 'clam' | 'weed';

export interface PearlSpot extends Point {
  kind: PearlKind;
}

export type Friend = 'gold' | 'sky' | 'moon' | 'mint' | 'coral' | 'teal';
export const FRIENDS: readonly Friend[] = ['gold', 'sky', 'moon', 'mint', 'coral', 'teal'];
export const LIGHT_BEARER: Friend = 'moon';

export type DecorKind = 'weed' | 'weedTall' | 'stone' | 'shell';

export interface Decor extends Point {
  kind: DecorKind;
  flip: boolean;
}

export interface Gap {
  wall: number;
  x: number;
  top: number;
  bottom: number;
  lock: string;
}

interface LockBase {
  id: string;
  gap: Gap;
}

interface DoorLock extends LockBase {
  kind: 'door';
  finds: readonly PearlSpot[];
  dark: boolean;
}

interface PushLock extends LockBase {
  kind: 'push';
  crew: readonly Friend[];
}

interface FishLock extends LockBase {
  kind: 'fish';
  horn: Point;
  fish: Point;
}

export interface PadsLock extends LockBase {
  kind: 'pads';
  pads: readonly Point[];
}

export interface RoofLock extends LockBase {
  kind: 'roof';
  fall: Current;
  row: readonly Point[];
}

interface LampsLock extends LockBase {
  kind: 'lamps';
  lamps: readonly Point[];
}

export interface BlocksLock extends LockBase {
  kind: 'blocks';
  finds: readonly PearlSpot[];
  pads: readonly Point[];
  lamps: readonly Point[];
}

export type Lock = DoorLock | PushLock | FishLock | PadsLock | RoofLock | LampsLock | BlocksLock;
export type FindLock = DoorLock | BlocksLock;
export type SeatLock = PadsLock | BlocksLock;
export type LampLock = LampsLock | BlocksLock;

export function gapAt(wall: number, top: number, bottom: number, lock: string): Gap {
  return { wall, x: (wall + 1) * AREA_WIDTH, top, bottom, lock };
}

export function areaOf(x: number): number {
  return Math.min(AREA_COUNT - 1, Math.max(0, Math.floor(x / AREA_WIDTH)));
}

export function isTucked(kind: PearlKind): boolean {
  return kind === 'clam' || kind === 'weed';
}

export function pearlAt(spot: PearlSpot, timeMs: number): Point {
  if (spot.kind !== 'wander') {
    return { x: spot.x, y: spot.y };
  }
  const phase = (2 * Math.PI * timeMs) / WANDER.lapMs + spot.x;
  if (areaOf(spot.x) >= 15) {
    return { x: spot.x + WANDER.x * 0.6 * Math.sin(phase * 2), y: spot.y + WANDER.y * Math.sin(phase) };
  }
  if (areaOf(spot.x) >= 11) {
    return { x: spot.x + WANDER.x * Math.sin(phase), y: spot.y + WANDER.y * Math.sin(phase * 2) };
  }
  return { x: spot.x + WANDER.x * Math.cos(phase), y: spot.y + WANDER.y * Math.sin(phase) };
}

export function gapMiddle(gap: Gap): Point {
  return { x: gap.x, y: (gap.top + gap.bottom) / 2 };
}

export function hasFinds(lock: Lock): lock is FindLock {
  return lock.kind === 'door' || lock.kind === 'blocks';
}

export function hasSeats(lock: Lock): lock is SeatLock {
  return lock.kind === 'pads' || lock.kind === 'blocks';
}

export function hasLamps(lock: Lock): lock is LampLock {
  return lock.kind === 'lamps' || lock.kind === 'blocks';
}
