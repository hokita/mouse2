import { describe, expect, it } from 'vitest';
import {
  blowHorn,
  createQuest,
  findPearl,
  gapOpen,
  goals,
  joinFriend,
  lightLamp,
  openGaps,
  progress,
  pushBoulder,
  reachTreasure,
} from '../quest';
import type { Quest } from '../quest';

const allPearls = (q: Quest): Quest => [0, 1, 2].reduce(findPearl, q);
const allLamps = (q: Quest): Quest => [0, 1, 2].reduce(lightLamp, q);
const throughBoulder = (q: Quest): Quest => pushBoulder(joinFriend(allPearls(q), 'gold'));
const toCave = (q: Quest): Quest => blowHorn(throughBoulder(q));
const toParty = (q: Quest): Quest => allLamps(toCave(q));

describe('quest', () => {
  it('starts with every passage shut and nothing found', () => {
    const q = createQuest();
    expect(openGaps(q)).toBe(0);
    expect(progress(q)).toBe(0);
    expect(q.followers).toEqual([]);
  });

  it('opens the shell door on the third pearl and not before', () => {
    const two = findPearl(findPearl(createQuest(), 0), 2);
    expect(gapOpen(two, 'door')).toBe(false);
    expect(gapOpen(findPearl(two, 1), 'door')).toBe(true);
  });

  it('counts a pearl once', () => {
    const q = findPearl(findPearl(createQuest(), 1), 1);
    expect(q.pearls.filter(Boolean)).toHaveLength(1);
  });

  it('moves the boulder only when the gold friend is following', () => {
    const alone = pushBoulder(allPearls(createQuest()));
    expect(gapOpen(alone, 'boulder')).toBe(false);
    expect(gapOpen(throughBoulder(createQuest()), 'boulder')).toBe(true);
  });

  it('lets a friend join once', () => {
    const q = joinFriend(joinFriend(createQuest(), 'gold'), 'gold');
    expect(q.followers).toEqual(['gold']);
    expect(joinFriend(q, 'sky').followers).toEqual(['gold', 'sky']);
  });

  it('wakes the fish with the horn', () => {
    expect(gapOpen(throughBoulder(createQuest()), 'fish')).toBe(false);
    expect(gapOpen(toCave(createQuest()), 'fish')).toBe(true);
  });

  it('opens the cave door only when all three lamps are lit', () => {
    const two = lightLamp(lightLamp(toCave(createQuest()), 0), 2);
    expect(gapOpen(two, 'caveDoor')).toBe(false);
    expect(gapOpen(lightLamp(two, 1), 'caveDoor')).toBe(true);
  });

  it('counts open passages only up to the first shut one', () => {
    const fishFirst = blowHorn(allPearls(createQuest()));
    expect(gapOpen(fishFirst, 'fish')).toBe(true);
    expect(openGaps(fishFirst)).toBe(1);
  });

  it('finishes only when the treasure is reached with every passage open', () => {
    expect(reachTreasure(toCave(createQuest())).finished).toBe(false);
    const done = reachTreasure(toParty(createQuest()));
    expect(done.finished).toBe(true);
    expect(progress(done)).toBe(5);
  });

  it('counts progress stops as passages open', () => {
    expect(progress(allPearls(createQuest()))).toBe(1);
    expect(progress(throughBoulder(createQuest()))).toBe(2);
    expect(progress(toCave(createQuest()))).toBe(3);
    expect(progress(toParty(createQuest()))).toBe(4);
  });
});

describe('goals', () => {
  it('points at the pearls still to find', () => {
    expect(goals(findPearl(createQuest(), 1))).toEqual([
      { kind: 'pearl', index: 0 },
      { kind: 'pearl', index: 2 },
    ]);
  });

  it('points at the gold friend, then the boulder', () => {
    expect(goals(allPearls(createQuest()))).toEqual([{ kind: 'friend' }]);
    expect(goals(joinFriend(allPearls(createQuest()), 'gold'))).toEqual([{ kind: 'boulder' }]);
  });

  it('points at the horn, then the unlit lamps, then the treasure', () => {
    expect(goals(throughBoulder(createQuest()))).toEqual([{ kind: 'horn' }]);
    expect(goals(lightLamp(toCave(createQuest()), 1))).toEqual([
      { kind: 'lamp', index: 0 },
      { kind: 'lamp', index: 2 },
    ]);
    expect(goals(toParty(createQuest()))).toEqual([{ kind: 'treasure' }]);
  });

  it('points nowhere once the treasure is reached', () => {
    expect(goals(reachTreasure(toParty(createQuest())))).toEqual([]);
  });
});
