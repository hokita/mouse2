import type { AxoLook } from './axoSprites';
import type { Point } from './point';

export type PearlKind = 'still' | 'wander' | 'clam';

export interface PearlSpot extends Point {
  kind: PearlKind;
}

export type DecorKind = 'weed' | 'weedTall' | 'stone' | 'shell';

export interface Decor extends Point {
  kind: DecorKind;
  flip: boolean;
}

export interface Friend {
  look: AxoLook;
  rock: Point;
  meet: Point;
}

export interface PondScene {
  pearls: readonly PearlSpot[];
  friend: Friend;
  decor: readonly Decor[];
}

export const PEARL_SPACING = 130;
export const SAND_TOP = 700;
const WANDER = { x: 50, y: 35, lapMs: 7000 } as const;

const still = (x: number, y: number): PearlSpot => ({ x, y, kind: 'still' });
const wander = (x: number, y: number): PearlSpot => ({ x, y, kind: 'wander' });
const clam = (x: number, y: number): PearlSpot => ({ x, y, kind: 'clam' });
const decor = (kind: DecorKind, x: number, y: number, flip = false): Decor => ({ kind, x, y, flip });

export const SCENES: readonly PondScene[] = [
  {
    pearls: [still(110, 520), still(330, 380), still(250, 730), still(150, 300)],
    friend: { look: 'gold', rock: { x: 330, y: 820 }, meet: { x: 300, y: 700 } },
    decor: [decor('weedTall', 40, 860), decor('weed', 80, 870, true), decor('stone', 330, 830), decor('shell', 150, 880), decor('weed', 400, 880)],
  },
  {
    pearls: [still(100, 330), wander(310, 500), wander(130, 610), still(270, 300), clam(230, 770)],
    friend: { look: 'sky', rock: { x: 100, y: 820 }, meet: { x: 140, y: 700 } },
    decor: [decor('stone', 100, 830, true), decor('weedTall', 390, 860, true), decor('weed', 350, 880), decor('shell', 250, 885, true)],
  },
  {
    pearls: [still(90, 300), wander(250, 420), still(350, 620), wander(110, 590), clam(200, 770), still(330, 250)],
    friend: { look: 'mint', rock: { x: 330, y: 820 }, meet: { x: 290, y: 690 } },
    decor: [decor('weedTall', 30, 860), decor('weedTall', 70, 875, true), decor('stone', 330, 830, true), decor('weed', 190, 885), decor('weedTall', 405, 870, true)],
  },
];

export function pearlAt(pearl: PearlSpot, timeMs: number): Point {
  if (pearl.kind !== 'wander') {
    return { x: pearl.x, y: pearl.y };
  }
  const phase = (2 * Math.PI * timeMs) / WANDER.lapMs + pearl.x;
  return { x: pearl.x + WANDER.x * Math.cos(phase), y: pearl.y + WANDER.y * Math.sin(phase) };
}
