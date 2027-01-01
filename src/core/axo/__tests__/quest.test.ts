import { describe, expect, it } from 'vitest';
import { FRIEND_SPOTS, LOCKS, lockById } from '../stages';
import {
  activeCurrents,
  createQuest,
  find,
  freeFollowers,
  gapOpen,
  holds,
  joinFriend,
  lightLamp,
  openWalls,
  passPads,
  passRoof,
  progress,
  push,
  raiseRoof,
  reachTreasure,
  seat,
  wakeFish,
} from '../quest';
import type { Quest } from '../quest';
import { WALL_COUNT, areaOf } from '../trek';
import type { Friend } from '../trek';
import { joinUpTo, solveLock, solveUpTo } from './solve';

const at = (wall: number, pick?: Parameters<typeof solveUpTo>[2]): Quest => joinUpTo(solveUpTo(createQuest(), wall, pick), wall);
const wallOf = (id: string): number => lockById(id).gap.wall;
const join = (q: Quest, ...looks: Friend[]): Quest => looks.reduce(joinFriend, q);

describe('quest', () => {
  it('starts with every passage shut and nothing found', () => {
    const q = createQuest();
    expect(openWalls(q)).toBe(0);
    expect(progress(q)).toBe(0);
    expect(q.followers).toEqual([]);
  });

  it('opens every passage in turn, each one only once its own rule is met', () => {
    let q = createQuest();
    for (let wall = 0; wall < WALL_COUNT; wall += 1) {
      expect(openWalls(q)).toBe(wall);
      q = solveUpTo(q, wall + 1);
    }
    expect(openWalls(q)).toBe(WALL_COUNT);
  });

  it('opens a shell door on the last find and not before', () => {
    const last = lockById('shallows');
    if (last.kind !== 'door') {
      throw new Error('shallows is a door');
    }
    const most = last.finds.slice(1).reduce((q, _, i) => find(q, 'shallows', i + 1), createQuest());
    expect(gapOpen(most, 'shallows')).toBe(false);
    expect(gapOpen(find(most, 'shallows', 0), 'shallows')).toBe(true);
  });

  it('pushes a stone only with every friend drawn in its bubble following and free', () => {
    const q = at(wallOf('reef'));
    expect(gapOpen(push(join(createQuest(), 'gold', 'sky'), 'reef'), 'reef')).toBe(false);
    expect(gapOpen(push(q, 'reef'), 'reef')).toBe(true);
    expect(gapOpen(push(joinFriend(createQuest(), 'gold'), 'boulder'), 'boulder')).toBe(true);
  });

  it('opens either way at a fork, and either lets Axo on', () => {
    for (const [door, rock] of [['forkDoor', 'rock'], ['fork2Door', 'fork2Rock']]) {
      const wall = wallOf(door);
      const byDoor = solveLock(at(wall), lockById(door));
      const byRock = solveLock(at(wall), lockById(rock));
      expect(openWalls(byDoor)).toBe(wall + 1);
      expect(openWalls(byRock)).toBe(wall + 1);
    }
  });

  it('wakes the fish with the horn', () => {
    expect(gapOpen(wakeFish(at(wallOf('fish')), 'fish'), 'fish')).toBe(true);
  });

  it('seats the last free friend on an empty pad, one per pad', () => {
    const q = seat(at(wallOf('garden')), 'garden', 0);
    expect(q.seats.garden).toEqual(['sky', null]);
    expect(freeFollowers(q)).toEqual(['gold']);
    expect(seat(q, 'garden', 0)).toBe(q);
    expect(seat(createQuest(), 'garden', 0).seats.garden).toEqual([null, null]);
  });

  it('holds a pad gate while every pad is sat on, counting Axo on one', () => {
    const one = seat(at(wallOf('garden')), 'garden', 0);
    expect(holds(one, 'garden', null)).toBe(false);
    expect(holds(one, 'garden', { lock: 'garden', index: 1 })).toBe(true);
    expect(gapOpen(seat(one, 'garden', 1), 'garden')).toBe(true);
  });

  it('keeps a pad gate open once Axo is through and frees the friends', () => {
    const trio = lockById('trio');
    const held = [0, 1, 2].reduce((q, i) => seat(q, 'trio', i), at(wallOf('trio')));
    expect(trio.kind === 'pads' && trio.pads).toHaveLength(3);
    const passed = passPads(held, 'trio');
    expect(gapOpen(passed, 'trio')).toBe(true);
    expect(passed.seats.trio).toEqual([null, null, null]);
    expect(freeFollowers(passed)).toEqual(passed.followers);
    expect(passPads(seat(at(wallOf('trio')), 'trio', 0), 'trio').opened).not.toContain('trio');
  });

  it('raises a roof only with as many free friends as it has spots, and frees them once Axo is through', () => {
    const short = raiseRoof(join(createQuest(), 'gold', 'sky', 'moon'), 'waterfall');
    expect(short.roof).toBeNull();
    const up = raiseRoof(at(wallOf('waterfall')), 'waterfall');
    expect(up.roof).toEqual({ lock: 'waterfall', crew: ['gold', 'sky', 'moon', 'mint'] });
    expect(gapOpen(up, 'waterfall')).toBe(true);
    expect(freeFollowers(up)).toEqual([]);
    expect(freeFollowers(passRoof(up))).toHaveLength(4);
    const five = raiseRoof(at(wallOf('bigFalls')), 'bigFalls');
    expect(five.roof?.crew).toHaveLength(5);
  });

  it('calms a waterfall under the roof and stops it once Axo is through', () => {
    const lock = lockById('waterfall');
    if (lock.kind !== 'roof') {
      throw new Error('waterfall is a roof');
    }
    const fall = (q: Quest) => activeCurrents(q).find((c) => c.left === lock.fall.left);
    const before = at(wallOf('waterfall'));
    expect(fall(before)?.bottom).toBe(lock.fall.bottom);
    expect(fall(raiseRoof(before, 'waterfall'))?.bottom).toBeLessThan(lock.row[0].y);
    expect(fall(passRoof(raiseRoof(before, 'waterfall')))).toBeUndefined();
  });

  it('lights a lamp only while the glowing friend follows free', () => {
    expect(lightLamp(join(createQuest(), 'gold'), 'lanterns', 0).lit.lanterns).toEqual([false, false, false]);
    const q = [0, 1, 2].reduce((acc, i) => lightLamp(acc, 'lanterns', i), at(wallOf('lanterns')));
    expect(gapOpen(q, 'lanterns')).toBe(true);
  });

  it('opens a block gate only when every part is done, in any order, and frees the sitters', () => {
    const start = at(wallOf('great'));
    const lit = lightLamp(start, 'great', 0);
    const seated = seat(seat(lit, 'great', 0), 'great', 1);
    expect(gapOpen(seated, 'great')).toBe(false);
    const done = [0, 1, 2, 3, 4].reduce((q, i) => find(q, 'great', i), seated);
    expect(gapOpen(done, 'great')).toBe(true);
    expect(done.seats.great).toEqual([null, null]);
    expect(freeFollowers(done)).toEqual(done.followers);
  });

  it('finishes only when the treasure is reached with every passage open', () => {
    expect(reachTreasure(at(WALL_COUNT - 1)).finished).toBe(false);
    const done = reachTreasure(solveUpTo(createQuest(), WALL_COUNT));
    expect(done.finished).toBe(true);
    expect(progress(done)).toBe(WALL_COUNT + 1);
  });

  it('meets every friend before the lock that needs them', () => {
    for (const lock of LOCKS) {
      if (lock.kind === 'push') {
        for (const look of lock.crew) {
          expect(areaOf(FRIEND_SPOTS[look].x)).toBeLessThanOrEqual(lock.gap.wall);
        }
      }
    }
  });

  it('never seats the glowing friend, so a lamp it must light is never locked away', () => {
    const q = join(createQuest(), 'gold', 'sky', 'mint', 'moon');
    expect(seat(q, 'grand', 0).seats.grand).toEqual(['mint']);
    expect(seat(join(createQuest(), 'moon'), 'grand', 0).seats.grand).toEqual([null]);
    const great = seat(seat(join(createQuest(), 'gold', 'coral', 'moon'), 'great', 0), 'great', 1);
    expect(great.seats.great).toEqual(['coral', 'gold']);
    expect(freeFollowers(great)).toEqual(['moon']);
  });
});
