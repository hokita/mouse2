import { describe, expect, it } from 'vitest';
import { CLAM_RISE_MS, clamPearlAt, opensClam } from '../clam';
import { headOf, touchPoints, turn } from '../heading';
import type { Pose } from '../heading';
import { FRIEND_RADIUS, PEARL_RADIUS, reaches } from '../pickup';
import type { Point } from '../point';
import { blowHorn, createQuest, findPearl, gapOpen, goals, joinFriend, lightLamp, pushBoulder, reachTreasure } from '../quest';
import type { Goal, Quest } from '../quest';
import { GAPS, TREK, pearlAt, routeToward } from '../trek';
import { LOCK_REACH, gapRect, swimThrough, touchesRect, wallRects } from '../walls';

const FRAME_MS = 1000 / 60;
const GIVE_UP_MS = 120_000;
const boulderGap = GAPS[1];

interface Bot {
  quest: Quest;
  at: Point;
  pose: Pose;
  clamOpenedAt: number | null;
  clockMs: number;
}

function pearlSpot(bot: Bot, index: number): Point {
  const spot = TREK.pearls[index];
  return spot.kind === 'clam' ? clamPearlAt(spot, bot.clamOpenedAt, bot.clockMs) : pearlAt(spot, bot.clockMs);
}

function spotOf(bot: Bot, goal: Goal): Point {
  switch (goal.kind) {
    case 'pearl':
      return pearlSpot(bot, goal.index);
    case 'friend':
      return TREK.gold;
    case 'boulder':
      return { x: boulderGap.x, y: (boulderGap.top + boulderGap.bottom) / 2 };
    case 'horn':
      return TREK.horn;
    case 'lamp':
      return TREK.lamps[goal.index];
    case 'treasure':
      return TREK.treasure;
  }
}

function act(bot: Bot, goal: Goal): Quest {
  const touching = touchPoints(bot.at, bot.pose);
  const near = (p: Point, radius: number): boolean => touching.some((t) => reaches(t, p, radius));
  switch (goal.kind) {
    case 'pearl': {
      const spot = TREK.pearls[goal.index];
      if (spot.kind === 'clam' && bot.clamOpenedAt === null) {
        if (touching.some((t) => opensClam(t, spot))) {
          bot.clamOpenedAt = bot.clockMs;
        }
        return bot.quest;
      }
      const ready = spot.kind !== 'clam' || bot.clockMs - (bot.clamOpenedAt ?? 0) >= CLAM_RISE_MS;
      return ready && near(pearlSpot(bot, goal.index), PEARL_RADIUS) ? findPearl(bot.quest, goal.index) : bot.quest;
    }
    case 'friend':
      return near(TREK.gold, FRIEND_RADIUS) ? joinFriend(bot.quest, 'gold') : bot.quest;
    case 'boulder':
      return touchesRect(touching, gapRect(boulderGap), LOCK_REACH) ? pushBoulder(bot.quest) : bot.quest;
    case 'horn':
      return near(TREK.horn, FRIEND_RADIUS) ? blowHorn(bot.quest) : bot.quest;
    case 'lamp':
      return near(TREK.lamps[goal.index], FRIEND_RADIUS) ? lightLamp(bot.quest, goal.index) : bot.quest;
    case 'treasure':
      return near(TREK.treasure, FRIEND_RADIUS) ? reachTreasure(bot.quest) : bot.quest;
  }
}

function play(): Bot {
  const bot: Bot = { quest: createQuest(), at: { ...TREK.entry }, pose: { facing: 1, pitch: 0 }, clamOpenedAt: null, clockMs: 0 };
  while (!bot.quest.finished && bot.clockMs < GIVE_UP_MS) {
    const head = headOf(bot.at, bot.pose);
    const [goal] = goals(bot.quest).sort((a, b) => Math.hypot(spotOf(bot, a).x - head.x, spotOf(bot, a).y - head.y) - Math.hypot(spotOf(bot, b).x - head.x, spotOf(bot, b).y - head.y));
    const rects = wallRects(GAPS, (gap) => gapOpen(bot.quest, gap.lock));
    const before = bot.at;
    bot.at = swimThrough(bot.at, routeToward(bot.at, spotOf(bot, goal)), FRAME_MS, rects);
    bot.pose = turn(bot.pose, { x: (bot.at.x - before.x) / (FRAME_MS / 1000), y: (bot.at.y - before.y) / (FRAME_MS / 1000) }, FRAME_MS);
    bot.quest = act(bot, goal);
    bot.clockMs += FRAME_MS;
  }
  return bot;
}

describe('a bot that only follows the hint goals', () => {
  it('reaches the treasure, opening every passage on the way', () => {
    const bot = play();
    expect({ quest: bot.quest, at: bot.at }).toMatchObject({ quest: { finished: true } });
    expect(bot.at.x).toBeGreaterThan(GAPS[3].x);
  });

  it('needs under a minute of straight swimming, so a child has room to explore within five', () => {
    expect(play().clockMs).toBeLessThan(60_000);
  });
});
