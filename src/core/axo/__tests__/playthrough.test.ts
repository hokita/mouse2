import { describe, expect, it } from 'vitest';
import type { Goal } from '../goals';
import { GAPS } from '../stages';
import { FRIENDS, WALL_COUNT } from '../trek';
import { playLikeAChild, playStraight } from './bot';

const MINUTE = 60_000;
const FORKS = [
  { door: 'forkDoor', rock: 'rock', skippable: 'sky' },
  { door: 'fork2Door', rock: 'fork2Rock', skippable: 'teal' },
] as const;
type Way = 'door' | 'rock';

function prefer(ways: readonly [Way, Way]): (goal: Goal) => boolean {
  return (goal) =>
    FORKS.every((fork, i) =>
      ways[i] === 'door'
        ? !(goal.kind === 'push' && goal.lock === fork.rock) && !(goal.kind === 'friend' && goal.look === fork.skippable)
        : !(goal.kind === 'find' && goal.lock === fork.door)
    );
}

const median = (values: readonly number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length / 2;
  return Number.isInteger(mid) ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[Math.floor(mid)];
};

describe('a bot that only follows the hint goals', () => {
  const combos: [Way, Way][] = [
    ['door', 'door'],
    ['door', 'rock'],
    ['rock', 'door'],
    ['rock', 'rock'],
  ];

  it.each(combos)('reaches the treasure through all twenty stages by the %s at the first fork and the %s at the second', (first, second) => {
    const bot = playStraight(prefer([first, second]));
    expect(bot.quest.finished).toBe(true);
    expect(bot.at.x).toBeGreaterThan(GAPS[GAPS.length - 1].x);
    FORKS.forEach((fork, i) => {
      const way = [first, second][i];
      expect(bot.quest.opened.includes(fork.rock)).toBe(way === 'rock');
      expect((bot.quest.found[fork.door] ?? []).every(Boolean)).toBe(way === 'door');
    });
  });

  it('asks for many separate touches on the way', () => {
    expect(playStraight(prefer(['rock', 'rock'])).steps).toBeGreaterThanOrEqual(80);
  });

  it('brings every friend along and frees every one who sat, held or made a roof', () => {
    const bot = playStraight();
    expect(bot.quest.followers).toEqual(FRIENDS);
    expect(Object.values(bot.quest.seats).flat().every((seat) => seat === null)).toBe(true);
    expect(bot.quest.roof).toBeNull();
  });
});

describe('a bot that dawdles like a five-year-old', () => {
  const runs = Array.from({ length: 20 }, (_, seed) => playLikeAChild(seed + 1));

  it('always finishes all twenty stages, with no fail state to get stuck in', () => {
    expect(runs.every((bot) => bot.quest.finished)).toBe(true);
  });

  it('takes between a quarter and three quarters of an hour at the median, and longer in later stages', () => {
    const total = median(runs.map((bot) => bot.clockMs)) / MINUTE;
    const stageMs = (bot: (typeof runs)[number], wall: number): number => (bot.wallAtMs[wall] ?? bot.clockMs) - (wall === 0 ? 0 : bot.wallAtMs[wall - 1] ?? 0);
    const perStage = Array.from({ length: WALL_COUNT }, (_, wall) => median(runs.map((bot) => stageMs(bot, wall))) / MINUTE);
    const firstHalf = perStage.slice(0, 10).reduce((a, b) => a + b, 0);
    const secondHalf = perStage.slice(10).reduce((a, b) => a + b, 0);
    expect(total).toBeGreaterThan(12);
    expect(total).toBeLessThan(45);
    expect(secondHalf).toBeGreaterThan(firstHalf);
  });
});
