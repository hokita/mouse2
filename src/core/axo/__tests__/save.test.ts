import { describe, expect, it } from 'vitest';
import { createQuest, openWalls, raiseRoof, seat } from '../quest';
import { decodeTrip, encodeTrip, restorable } from '../save';
import { lockById } from '../stages';
import { WALL_COUNT } from '../trek';
import { joinUpTo, solveUpTo } from './solve';

describe('saving a trip', () => {
  it('round-trips the progress at every passage', () => {
    for (let wall = 0; wall <= WALL_COUNT; wall += 1) {
      const quest = solveUpTo(createQuest(), wall);
      expect(decodeTrip(encodeTrip(quest, openWalls(quest)))).toEqual({ quest, area: openWalls(quest) });
    }
  });

  it('saves only when no friend is sitting or holding a roof', () => {
    const garden = joinUpTo(solveUpTo(createQuest(), lockById('garden').gap.wall), lockById('garden').gap.wall);
    expect(restorable(garden)).toBe(true);
    expect(restorable(seat(garden, 'garden', 0))).toBe(false);
    const falls = joinUpTo(solveUpTo(createQuest(), lockById('waterfall').gap.wall), lockById('waterfall').gap.wall);
    expect(restorable(raiseRoof(falls, 'waterfall'))).toBe(false);
  });

  it('starts over on anything it cannot read', () => {
    const good = JSON.parse(encodeTrip(createQuest(), 0));
    const broken = [
      null,
      '',
      'not json',
      '[]',
      JSON.stringify({ ...good, version: 0 }),
      JSON.stringify({ ...good, area: 5 }),
      JSON.stringify({ ...good, area: -1 }),
      JSON.stringify({ ...good, quest: { ...good.quest, followers: ['nobody'] } }),
      JSON.stringify({ ...good, quest: { ...good.quest, followers: ['gold', 'gold'] } }),
      JSON.stringify({ ...good, quest: { ...good.quest, opened: ['nowhere'] } }),
      JSON.stringify({ ...good, quest: { ...good.quest, found: { ...good.quest.found, shallows: [true] } } }),
      JSON.stringify({ ...good, quest: { ...good.quest, found: {} } }),
    ];
    for (const text of broken) {
      expect(decodeTrip(text)).toBeNull();
    }
  });
});
