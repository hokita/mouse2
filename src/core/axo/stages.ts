import type { Current } from './currents';
import type { Point } from './point';
import { gapAt } from './trek';
import type { Decor, DecorKind, Friend, Gap, Lock, PearlKind, PearlSpot } from './trek';

const PUSH_BACK = 1100;
const FALL_DOWN = 500;
const OFF_POND = { top: -1000, bottom: 2000 } as const;
const ROOF_Y = 325;
const ROOF_SPACING = 32;

const pearl = (x: number, y: number, kind: PearlKind = 'still'): PearlSpot => ({ x, y, kind });
const band = (left: number, right: number, top: number, bottom: number, push: Point): Current => ({ left, right, top, bottom, push });
const left = { x: -PUSH_BACK, y: 0 };
const down = { x: 0, y: PUSH_BACK };
const up = { x: 0, y: -PUSH_BACK };
const decor = (kind: DecorKind, x: number, y: number, flip = false): Decor => ({ kind, x, y, flip });
const pads = (...xs: number[]): Point[] => xs.map((x) => ({ x, y: 800 }));
const roofRow = (from: number, count: number): Point[] => Array.from({ length: count }, (_, i) => ({ x: from + i * ROOF_SPACING, y: ROOF_Y }));
const fallOver = (gapX: number): Current => band(gapX - 130, gapX, OFF_POND.top, OFF_POND.bottom, { x: -PUSH_BACK, y: FALL_DOWN });

export const LOCKS: readonly Lock[] = [
  {
    kind: 'door',
    id: 'shallows',
    gap: gapAt(0, 400, 640, 'shallows'),
    dark: false,
    finds: [pearl(150, 300), pearl(280, 540, 'wander'), pearl(110, 780, 'clam'), pearl(330, 790, 'weed'), pearl(330, 250)],
  },
  { kind: 'push', id: 'boulder', gap: gapAt(1, 600, 780, 'boulder'), crew: ['gold'] },
  { kind: 'fish', id: 'fish', gap: gapAt(2, 330, 530, 'fish'), horn: { x: 1170, y: 790 }, fish: { x: 1290, y: 430 } },
  { kind: 'door', id: 'forkDoor', gap: gapAt(3, 230, 400, 'forkDoor'), dark: false, finds: [pearl(1370, 790, 'weed'), pearl(1460, 330, 'wander'), pearl(1600, 250)] },
  { kind: 'push', id: 'rock', gap: gapAt(3, 620, 800, 'rock'), crew: ['gold', 'sky'] },
  { kind: 'pads', id: 'garden', gap: gapAt(4, 400, 640, 'garden'), pads: pads(1830, 1990) },
  {
    kind: 'door',
    id: 'cave',
    gap: gapAt(5, 400, 640, 'cave'),
    dark: true,
    finds: [pearl(2250, 250), pearl(2510, 260), pearl(2390, 400), pearl(2400, 640), pearl(2260, 790), pearl(2500, 770)],
  },
  { kind: 'roof', id: 'waterfall', gap: gapAt(6, 360, 600, 'waterfall'), fall: fallOver(3010), row: roofRow(2900, 4) },
  { kind: 'door', id: 'maze', gap: gapAt(7, 190, 300, 'maze'), dark: false, finds: [pearl(3110, 240), pearl(3100, 790), pearl(3360, 770)] },
  {
    kind: 'blocks',
    id: 'grand',
    gap: gapAt(8, 380, 680, 'grand'),
    finds: [pearl(3560, 300, 'wander'), pearl(3500, 790, 'clam'), pearl(3720, 790, 'weed'), pearl(3760, 450)],
    pads: pads(3610),
    lamps: [{ x: 3810, y: 790 }],
  },
  { kind: 'lamps', id: 'lanterns', gap: gapAt(9, 380, 640, 'lanterns'), lamps: [{ x: 3950, y: 790 }, { x: 4090, y: 790 }, { x: 4230, y: 790 }] },
  { kind: 'push', id: 'reef', gap: gapAt(10, 560, 780, 'reef'), crew: ['gold', 'sky', 'moon'] },
  {
    kind: 'door',
    id: 'nursery',
    gap: gapAt(11, 400, 640, 'nursery'),
    dark: false,
    finds: [pearl(4845, 300, 'wander'), pearl(4845, 530, 'wander'), pearl(4810, 790, 'clam'), pearl(4950, 790, 'weed'), pearl(5090, 790, 'clam'), pearl(5060, 300)],
  },
  { kind: 'pads', id: 'trio', gap: gapAt(12, 300, 720, 'trio'), pads: pads(5240, 5375, 5510) },
  {
    kind: 'door',
    id: 'deepCave',
    gap: gapAt(13, 400, 640, 'deepCave'),
    dark: true,
    finds: [
      pearl(5660, 250),
      pearl(5800, 250),
      pearl(5940, 260),
      pearl(5670, 470),
      pearl(5930, 470),
      pearl(5700, 640),
      pearl(5660, 790),
      pearl(5940, 790),
    ],
  },
  { kind: 'roof', id: 'bigFalls', gap: gapAt(14, 360, 600, 'bigFalls'), fall: fallOver(6450), row: roofRow(6322, 5) },
  { kind: 'door', id: 'fork2Door', gap: gapAt(15, 230, 400, 'fork2Door'), dark: false, finds: [pearl(6560, 300, 'wander'), pearl(6530, 790, 'clam'), pearl(6800, 280), pearl(6720, 790, 'weed')] },
  { kind: 'push', id: 'fork2Rock', gap: gapAt(15, 620, 800, 'fork2Rock'), crew: ['sky', 'mint', 'coral', 'teal'] },
  { kind: 'door', id: 'maze2', gap: gapAt(16, 190, 300, 'maze2'), dark: false, finds: [pearl(6980, 240), pearl(6970, 790), pearl(7230, 770), pearl(7080, 460)] },
  {
    kind: 'lamps',
    id: 'lanterns2',
    gap: gapAt(17, 380, 640, 'lanterns2'),
    lamps: [{ x: 7380, y: 790 }, { x: 7545, y: 790 }, { x: 7545, y: 300 }, { x: 7680, y: 300 }, { x: 7680, y: 790 }],
  },
  {
    kind: 'blocks',
    id: 'great',
    gap: gapAt(18, 300, 780, 'great'),
    finds: [pearl(7855, 300, 'wander'), pearl(7800, 790, 'clam'), pearl(8105, 790, 'weed'), pearl(7960, 430), pearl(8060, 600, 'wander')],
    pads: pads(7900, 8010),
    lamps: [{ x: 8000, y: 270 }],
  },
];

export const GAPS: readonly Gap[] = LOCKS.map((lock) => lock.gap);

export const CURRENTS: readonly Current[] = [
  band(990, 1080, 470, OFF_POND.bottom, left),
  band(1520, 1600, 560, OFF_POND.bottom, left),
  band(2580, 2750, 320, 400, down),
  band(3010, 3300, 300, 360, down),
  band(3150, 3440, 560, 620, up),
  band(4480, 4550, OFF_POND.top, 500, left),
  band(4930, 4980, OFF_POND.top, 560, left),
  band(5760, 5820, 420, OFF_POND.bottom, left),
  band(6150, 6210, 480, OFF_POND.bottom, left),
  band(6600, 6650, 600, OFF_POND.bottom, left),
  band(6880, 7170, 300, 360, down),
  band(7020, 7310, 560, 620, up),
  band(7450, 7500, OFF_POND.top, 560, left),
  band(7590, 7640, 460, OFF_POND.bottom, left),
];

export const FRIEND_SPOTS: Readonly<Record<Friend, Point>> = {
  gold: { x: 580, y: 770 },
  sky: { x: 1650, y: 790 },
  moon: { x: 2240, y: 480 },
  mint: { x: 2690, y: 250 },
  coral: { x: 4810, y: 470 },
  teal: { x: 6790, y: 480 },
};

export const START: Point = { x: -90, y: 420 };
export const ENTRY: Point = { x: 120, y: 420 };
export const TREASURE: Point = { x: 8470, y: 770 };
export const FISH_PARTY: Point = { x: 8370, y: 540 };

export const DECOR: readonly Decor[] = [
  decor('weedTall', 40, 880),
  decor('weed', 190, 885, true),
  decor('stone', 250, 870),
  decor('weedTall', 530, 880),
  decor('weedTall', 590, 875, true),
  decor('weedTall', 640, 885),
  decor('weed', 760, 890),
  decor('weed', 930, 890),
  decor('stone', 1240, 875, true),
  decor('weed', 1480, 890, true),
  decor('weedTall', 1700, 880),
  decor('stone', 1910, 870),
  decor('weed', 2080, 890),
  decor('stone', 2380, 875),
  decor('weedTall', 2640, 880, true),
  decor('weed', 2800, 890),
  decor('weed', 3200, 890),
  decor('weedTall', 3660, 880),
  decor('stone', 3990, 870),
  decor('weedTall', 4160, 880, true),
  decor('stone', 4400, 870),
  decor('weedTall', 4620, 880),
  decor('weed', 4880, 890, true),
  decor('stone', 5020, 875),
  decor('weed', 5300, 890),
  decor('weedTall', 5450, 880, true),
  decor('stone', 5740, 870),
  decor('weed', 5880, 890),
  decor('weedTall', 6080, 880),
  decor('stone', 6260, 875, true),
  decor('weed', 6650, 890),
  decor('weedTall', 6860, 880, true),
  decor('weed', 7100, 890),
  decor('stone', 7420, 870),
  decor('weed', 7620, 890, true),
  decor('weedTall', 7860, 880),
  decor('stone', 8140, 870),
  decor('weedTall', 8300, 880),
  decor('weed', 8560, 890, true),
];

export function lockById(id: string): Lock {
  const lock = LOCKS.find((l) => l.id === id);
  if (!lock) {
    throw new Error(`no lock named ${id}`);
  }
  return lock;
}

export function wallGaps(wall: number): Gap[] {
  return GAPS.filter((gap) => gap.wall === wall);
}

export function wallLocks(wall: number): Lock[] {
  return LOCKS.filter((lock) => lock.gap.wall === wall);
}
