import { describe, expect, it } from 'vitest';
import { crossesRect } from '../currents';
import type { Current } from '../currents';
import { GAPS, wallGaps } from '../stages';
import { gapMiddle } from '../trek';
import { chooseGap, detour, routeToward, throughGap } from '../route';

const band: Current = { left: 190, right: 250, top: 400, bottom: 1000, push: { x: -1100, y: 0 } };
const shutAll = (): boolean => false;

describe('detour', () => {
  it('goes straight when no current is in the way', () => {
    expect(detour({ x: 100, y: 300 }, { x: 380, y: 300 }, [band], [])).toEqual({ x: 380, y: 300 });
  });

  it('aims for a calm corner first when a current is in the way, then on past it', () => {
    const from = { x: 100, y: 700 };
    const to = { x: 380, y: 750 };
    const first = detour(from, to, [band], []);
    expect(first.y).toBeLessThan(band.top);
    expect(first.x).toBeLessThan(band.left);
    const second = detour(first, to, [band], []);
    expect(second.x).toBeGreaterThan(band.right);
    expect(crossesRect(second, to, band)).toBe(false);
  });

  it('heads straight into a current that is itself the goal', () => {
    expect(detour({ x: 100, y: 700 }, { x: 220, y: 700 }, [band], [])).toEqual({ x: 220, y: 700 });
  });
});

describe('chooseGap', () => {
  it('finds its way through two currents that leave a zigzag', () => {
    const high: Current = { left: 44, right: 300, top: 300, bottom: 360, push: { x: 0, y: 1100 } };
    const low: Current = { left: 150, right: 430, top: 560, bottom: 620, push: { x: 0, y: -1100 } };
    let at = { x: 380, y: 780 };
    const to = { x: 100, y: 240 };
    const visited: { x: number; y: number }[] = [];
    for (let hop = 0; hop < 6 && (at.x !== to.x || at.y !== to.y); hop += 1) {
      at = detour(at, to, [high, low], []);
      visited.push(at);
    }
    expect(at).toEqual(to);
    expect(visited[0].x).toBeLessThan(low.left);
    expect(visited.some((p) => p.x > high.right)).toBe(true);
  });

  it('picks an open gap in a wall with two, or else the nearer one', () => {
    const [top, bottom] = wallGaps(3);
    expect(chooseGap({ x: 1500, y: 800 }, 3, () => false)).toBe(bottom);
    expect(chooseGap({ x: 1500, y: 300 }, 3, () => false)).toBe(top);
    expect(chooseGap({ x: 1500, y: 800 }, 3, (gap) => gap === top)).toBe(top);
  });
});

describe('routeToward', () => {
  it('heads through the middle of the next gap when the goal is in a later area', () => {
    const aim = routeToward({ x: 100, y: 520 }, { x: 1500, y: 800 }, shutAll, [], []);
    expect(aim).toEqual(throughGap(GAPS[0], true));
    expect(aim.y).toBe(gapMiddle(GAPS[0]).y);
    expect(aim.x).toBeGreaterThan(GAPS[0].x);
  });

  it('heads back through the gap behind when the goal is in an earlier area, even from inside that gap', () => {
    expect(routeToward({ x: 1000, y: 700 }, { x: 100, y: 300 }, shutAll, [], [])).toEqual(throughGap(GAPS[1], false));
    const [top] = wallGaps(3);
    expect(routeToward(gapMiddle(top), { x: 1650, y: 790 }, () => true, [], []).x).toBeLessThan(top.x);
  });
});
