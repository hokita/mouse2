import { PASS_MARGIN } from './contact';
import type { Goal } from './goals';
import type { Point } from './point';
import { FRIEND_SPOTS, TREASURE, lockById } from './stages';
import { WALL_HALF, gapMiddle, hasLamps, hasSeats } from './trek';
import { BODY_RADIUS } from './walls';

const PASS_BEYOND = 30;
const INTO_FALL = 30;
const PUSH_FRONT = WALL_HALF + BODY_RADIUS / 2;

function hornOf(id: string): Point {
  const lock = lockById(id);
  if (lock.kind !== 'fish') {
    throw new Error(`${id} has no horn`);
  }
  return lock.horn;
}

function padOf(id: string, index: number): Point {
  const lock = lockById(id);
  if (!hasSeats(lock)) {
    throw new Error(`${id} has no pads`);
  }
  return lock.pads[index];
}

function lampOf(id: string, index: number): Point {
  const lock = lockById(id);
  if (!hasLamps(lock)) {
    throw new Error(`${id} has no lamps`);
  }
  return lock.lamps[index];
}

export function goalSpot(goal: Goal, findAt: (lock: string, index: number) => Point): Point {
  switch (goal.kind) {
    case 'find':
      return findAt(goal.lock, goal.index);
    case 'friend':
      return FRIEND_SPOTS[goal.look];
    case 'push': {
      const { gap } = lockById(goal.lock);
      return { x: gap.x - PUSH_FRONT, y: gapMiddle(gap).y };
    }
    case 'horn':
      return hornOf(goal.lock);
    case 'pad':
      return padOf(goal.lock, goal.index);
    case 'lamp':
      return lampOf(goal.lock, goal.index);
    case 'pass': {
      const { gap } = lockById(goal.lock);
      return { x: gap.x + PASS_MARGIN + PASS_BEYOND, y: gapMiddle(gap).y };
    }
    case 'fall': {
      const lock = lockById(goal.lock);
      if (lock.kind !== 'roof') {
        throw new Error(`${goal.lock} has no waterfall`);
      }
      return { x: lock.fall.left + INTO_FALL, y: gapMiddle(lock.gap).y };
    }
    case 'treasure':
      return TREASURE;
  }
}
