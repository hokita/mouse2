import { describe, expect, it } from 'vitest';
import { goals } from '../goals';
import { createQuest, find, joinFriend, raiseRoof, reachTreasure, seat } from '../quest';
import type { Quest } from '../quest';
import { lockById } from '../stages';
import { WALL_COUNT } from '../trek';
import { joinUpTo, solveLock, solveUpTo } from './solve';

const wallOf = (id: string): number => lockById(id).gap.wall;
const reach = (id: string): Quest => solveUpTo(createQuest(), wallOf(id));

describe('goals', () => {
  it('points at the pearls still to find', () => {
    expect(goals(find(createQuest(), 'shallows', 1)).map((g) => g.kind === 'find' && g.index)).toEqual([0, 2, 3, 4]);
  });

  it('points at the gold friend, then the boulder, then the horn', () => {
    expect(goals(reach('boulder'))).toEqual([{ kind: 'friend', look: 'gold' }]);
    expect(goals(joinFriend(reach('boulder'), 'gold'))).toEqual([{ kind: 'push', lock: 'boulder' }]);
    expect(goals(reach('fish'))).toEqual([{ kind: 'horn', lock: 'fish' }]);
  });

  it('offers both ways at a fork once the friends are there', () => {
    expect(goals(reach('forkDoor'))).toEqual([
      { kind: 'friend', look: 'sky' },
      { kind: 'find', lock: 'forkDoor', index: 0 },
      { kind: 'find', lock: 'forkDoor', index: 1 },
      { kind: 'find', lock: 'forkDoor', index: 2 },
    ]);
    expect(goals(joinUpTo(reach('forkDoor'), wallOf('forkDoor')))).toContainEqual({ kind: 'push', lock: 'rock' });
  });

  it('sends Axo back for a friend the small door let it skip', () => {
    const q = solveLock(reach('forkDoor'), lockById('forkDoor'));
    expect(goals(q)[0]).toEqual({ kind: 'friend', look: 'sky' });
  });

  it('points at empty pads, then through the gate', () => {
    const q = joinUpTo(reach('garden'), wallOf('garden'));
    expect(goals(q)).toEqual([
      { kind: 'pad', lock: 'garden', index: 0 },
      { kind: 'pad', lock: 'garden', index: 1 },
    ]);
    expect(goals(seat(seat(q, 'garden', 0), 'garden', 1))).toEqual([{ kind: 'pass', lock: 'garden' }]);
  });

  it('waits for the glowing friend before pointing into a dark cave', () => {
    expect(goals(reach('cave'))).toEqual([{ kind: 'friend', look: 'moon' }]);
    expect(goals(joinFriend(reach('cave'), 'moon'))).toHaveLength(6);
  });

  it('points at the waterfall only with a full roof crew, then through it', () => {
    expect(goals(reach('waterfall'))).toEqual([{ kind: 'friend', look: 'mint' }]);
    const crew = joinUpTo(reach('waterfall'), wallOf('waterfall'));
    expect(goals(crew)).toEqual([{ kind: 'fall', lock: 'waterfall' }]);
    expect(goals(raiseRoof(crew, 'waterfall'))).toEqual([{ kind: 'pass', lock: 'waterfall' }]);
  });

  it('points at every unlit lamp', () => {
    expect(goals(reach('lanterns2'))).toHaveLength(5);
  });

  it('points at every unfinished part of a block gate', () => {
    expect(goals(reach('great'))).toHaveLength(5 + 2 + 1);
  });

  it('points at the treasure at the end, then nowhere', () => {
    const all = solveUpTo(createQuest(), WALL_COUNT);
    expect(goals(all)).toEqual([{ kind: 'treasure' }]);
    expect(goals(reachTreasure(all))).toEqual([]);
  });
});
