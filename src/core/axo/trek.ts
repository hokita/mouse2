import type { Point } from './point';

export const AREA_WIDTH = 430;
export const AREA_COUNT = 5;
export const WORLD_WIDTH = AREA_WIDTH * AREA_COUNT;
export const WALL_HALF = 34;
export const SAND_TOP = 700;
export const PEARL_SPACING = 130;
const WANDER = { x: 50, y: 35, lapMs: 7000 } as const;

export type PearlKind = 'still' | 'wander' | 'clam';

export interface PearlSpot extends Point {
  kind: PearlKind;
}

export type DecorKind = 'weed' | 'weedTall' | 'stone' | 'shell';

export interface Decor extends Point {
  kind: DecorKind;
  flip: boolean;
}

export type LockKind = 'door' | 'boulder' | 'fish' | 'caveDoor';

export interface Gap {
  x: number;
  top: number;
  bottom: number;
  lock: LockKind;
}

const gapAt = (area: number, top: number, bottom: number, lock: LockKind): Gap => ({ x: area * AREA_WIDTH, top, bottom, lock });

export const GAPS: readonly Gap[] = [
  gapAt(1, 400, 640, 'door'),
  gapAt(2, 600, 780, 'boulder'),
  gapAt(3, 330, 530, 'fish'),
  gapAt(4, 400, 640, 'caveDoor'),
];

const decor = (kind: DecorKind, x: number, y: number, flip = false): Decor => ({ kind, x, y, flip });

export interface TrekLayout {
  start: Point;
  entry: Point;
  pearls: readonly PearlSpot[];
  gold: Point;
  horn: Point;
  fish: Point;
  fishParty: Point;
  lamps: readonly Point[];
  sky: Point;
  mint: Point;
  treasure: Point;
  decor: readonly Decor[];
}

export const TREK: TrekLayout = {
  start: { x: -90, y: 420 },
  entry: { x: 120, y: 420 },
  pearls: [
    { x: 150, y: 300, kind: 'still' },
    { x: 250, y: 560, kind: 'wander' },
    { x: 110, y: 780, kind: 'clam' },
  ],
  gold: { x: 580, y: 770 },
  horn: { x: 1150, y: 790 },
  fish: { x: 1290, y: 430 },
  fishParty: { x: 2070, y: 560 },
  lamps: [
    { x: 1380, y: 320 },
    { x: 1500, y: 760 },
    { x: 1640, y: 300 },
  ],
  sky: { x: 1560, y: 580 },
  mint: { x: 1860, y: 650 },
  treasure: { x: 1960, y: 770 },
  decor: [
    decor('weedTall', 40, 880),
    decor('weed', 90, 885, true),
    decor('weed', 250, 890),
    decor('stone', 330, 870),
    decor('weedTall', 530, 880),
    decor('weedTall', 590, 875, true),
    decor('weedTall', 640, 885),
    decor('weed', 760, 890),
    decor('weed', 1010, 890),
    decor('stone', 1010, 875, true),
    decor('weedTall', 1240, 880, true),
    decor('weed', 1850, 890),
    decor('stone', 2040, 870),
    decor('weedTall', 2110, 880, true),
  ],
};

export function areaOf(x: number): number {
  return Math.min(AREA_COUNT - 1, Math.max(0, Math.floor(x / AREA_WIDTH)));
}

export function pearlAt(pearl: PearlSpot, timeMs: number): Point {
  if (pearl.kind !== 'wander') {
    return { x: pearl.x, y: pearl.y };
  }
  const phase = (2 * Math.PI * timeMs) / WANDER.lapMs + pearl.x;
  return { x: pearl.x + WANDER.x * Math.cos(phase), y: pearl.y + WANDER.y * Math.sin(phase) };
}

export function routeToward(from: Point, to: Point): Point {
  const here = areaOf(from.x);
  const there = areaOf(to.x);
  if (here === there) {
    return { x: to.x, y: to.y };
  }
  return gapMiddle(GAPS[there > here ? here : here - 1]);
}

export function gapMiddle(gap: Gap): Point {
  return { x: gap.x, y: (gap.top + gap.bottom) / 2 };
}
