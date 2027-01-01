import { crossesRect, insideRect } from './currents';
import type { Current } from './currents';
import { distance } from './point';
import type { Point } from './point';
import { POND } from './swim';
import { wallGaps } from './stages';
import { WALL_HALF, areaOf, gapMiddle } from './trek';
import type { Gap } from './trek';
import { BODY_RADIUS } from './walls';
import type { Rect } from './walls';

const CORNER_MARGIN = BODY_RADIUS + 16;
const ARRIVED = 12;

const inPond = (p: Point): boolean => p.x >= POND.left && p.x <= POND.right && p.y >= POND.top && p.y <= POND.bottom;

function corners(rect: Rect): Point[] {
  const xs = [rect.left - CORNER_MARGIN, rect.right + CORNER_MARGIN];
  const ys = [rect.top - CORNER_MARGIN, rect.bottom + CORNER_MARGIN];
  return xs.flatMap((x) => ys.map((y) => ({ x, y })));
}

function shortestFirstStep(from: Point, to: Point, nodes: readonly Point[], clear: (a: Point, b: Point) => boolean): Point {
  const points = [from, ...nodes, to];
  const goal = points.length - 1;
  const cost = points.map((_, i) => (i === 0 ? 0 : Infinity));
  const via = points.map(() => -1);
  const done = points.map(() => false);
  for (;;) {
    let here = -1;
    cost.forEach((c, i) => {
      if (!done[i] && c < Infinity && (here === -1 || c < cost[here])) {
        here = i;
      }
    });
    if (here === -1 || here === goal) {
      break;
    }
    done[here] = true;
    points.forEach((p, next) => {
      const step = cost[here] + distance(points[here], p);
      if (!done[next] && step < cost[next] && clear(points[here], p)) {
        cost[next] = step;
        via[next] = here;
      }
    });
  }
  if (cost[goal] === Infinity) {
    return to;
  }
  let step = goal;
  while (via[step] !== 0 && via[step] !== -1) {
    step = via[step];
  }
  return points[step];
}

export function detour(from: Point, to: Point, currents: readonly Current[], blocked: readonly Rect[]): Point {
  const inWay = currents.filter((current) => !insideRect(to, current) && !insideRect(from, current));
  const reach = (a: Point, current: Current): number => (insideRect(a, current, BODY_RADIUS) ? 0 : BODY_RADIUS);
  const clear = (a: Point, b: Point): boolean => !inWay.some((current) => crossesRect(a, b, current, reach(a, current)));
  if (clear(from, to)) {
    return to;
  }
  const open = (p: Point): boolean =>
    inPond(p) && !currents.some((c) => insideRect(p, c, BODY_RADIUS)) && !blocked.some((rect) => insideRect(p, rect, BODY_RADIUS));
  const nodes = inWay
    .flatMap(corners)
    .filter((corner) => areaOf(corner.x) === areaOf(from.x) && open(corner) && distance(from, corner) > ARRIVED);
  return shortestFirstStep(from, to, nodes, clear);
}

export function chooseGap(from: Point, wall: number, isOpen: (gap: Gap) => boolean): Gap {
  const gaps = wallGaps(wall);
  const open = gaps.filter(isOpen);
  const pool = open.length > 0 ? open : gaps;
  return pool.reduce((best, gap) => (Math.abs(gapMiddle(gap).y - from.y) < Math.abs(gapMiddle(best).y - from.y) ? gap : best));
}

const THROUGH = WALL_HALF + BODY_RADIUS;

export function throughGap(gap: Gap, forward: boolean): Point {
  const middle = gapMiddle(gap);
  return { x: middle.x + (forward ? THROUGH : -THROUGH), y: middle.y };
}

export function routeToward(from: Point, to: Point, isOpen: (gap: Gap) => boolean, currents: readonly Current[], blocked: readonly Rect[]): Point {
  const here = areaOf(from.x);
  const there = areaOf(to.x);
  if (here === there) {
    return detour(from, to, currents, blocked);
  }
  const forward = there > here;
  return detour(from, throughGap(chooseGap(from, forward ? here : here - 1, isOpen), forward), currents, blocked);
}
