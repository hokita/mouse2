import { distance } from './point';
import type { Point } from './point';

export const PEARL_RADIUS = 64;
export const FRIEND_RADIUS = 90;

export interface FindablePearl extends Point {
  found: boolean;
}

export function reaches(head: Point, target: Point, radius: number): boolean {
  return distance(head, target) < radius;
}

export function collectPearls(pearls: readonly FindablePearl[], touching: readonly Point[]): number[] {
  return pearls.flatMap((pearl, index) =>
    !pearl.found && touching.some((point) => reaches(point, pearl, PEARL_RADIUS)) ? [index] : []
  );
}

export function nearestPearl(pearls: readonly FindablePearl[], from: Point): number | null {
  let best: number | null = null;
  pearls.forEach((pearl, index) => {
    if (pearl.found) {
      return;
    }
    if (best === null || distance(from, pearl) < distance(from, pearls[best])) {
      best = index;
    }
  });
  return best;
}
