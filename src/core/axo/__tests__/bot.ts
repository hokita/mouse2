import { clamPearlAt, clamPearlOut, opensClam } from '../clam';
import { padUnder, touch } from '../contact';
import type { Findables } from '../contact';
import { goalSpot } from '../goalSpot';
import { goals } from '../goals';
import type { Goal } from '../goals';
import { headOf, touchPoints, turn } from '../heading';
import type { Pose } from '../heading';
import { HINT_TRAIL_MS } from '../hint';
import { distance } from '../point';
import type { Point } from '../point';
import { activeCurrents, createQuest, gapOpen, holds, openWalls } from '../quest';
import type { Quest } from '../quest';
import { routeToward } from '../route';
import { ENTRY, GAPS, LOCKS, lockById } from '../stages';
import { AREA_WIDTH, hasFinds, isTucked, pearlAt } from '../trek';
import type { FindLock, Gap, PearlSpot } from '../trek';
import { swimThrough, wallRects } from '../walls';

const FRAME_MS = 1000 / 60;
const FIND_LOCKS: readonly FindLock[] = LOCKS.filter(hasFinds);

export interface Bot {
  quest: Quest;
  at: Point;
  pose: Pose;
  finger: Point;
  opened: Record<string, number>;
  clockMs: number;
  steps: number;
  wallAtMs: number[];
}

function newBot(): Bot {
  return { quest: createQuest(), at: { ...ENTRY }, pose: { facing: 1, pitch: 0 }, finger: { ...ENTRY }, opened: {}, clockMs: 0, steps: 0, wallAtMs: [] };
}

const key = (lock: string, index: number): string => `${lock}-${index}`;

function spotAt(lock: string, index: number): PearlSpot {
  const found = lockById(lock);
  if (!hasFinds(found)) {
    throw new Error(`${lock} has no finds`);
  }
  return found.finds[index];
}

function findAt(bot: Bot, lock: string, index: number): Point {
  const spot = spotAt(lock, index);
  return isTucked(spot.kind) ? clamPearlAt(spot, bot.opened[key(lock, index)] ?? null, bot.clockMs) : pearlAt(spot, bot.clockMs);
}

function openTucked(bot: Bot): void {
  const touching = touchPoints(bot.at, bot.pose);
  for (const lock of FIND_LOCKS) {
    lock.finds.forEach((spot, index) => {
      if (isTucked(spot.kind) && bot.opened[key(lock.id, index)] === undefined && touching.some((p) => opensClam(p, spot))) {
        bot.opened[key(lock.id, index)] = bot.clockMs;
        bot.steps += 1;
      }
    });
  }
}

function findables(bot: Bot): Findables {
  const table: Record<string, { x: number; y: number; found: boolean; hidden: boolean }[]> = {};
  for (const lock of FIND_LOCKS) {
    table[lock.id] = lock.finds.map((spot, index) => ({
      ...findAt(bot, lock.id, index),
      found: bot.quest.found[lock.id]?.[index] ?? true,
      hidden: isTucked(spot.kind) && !clamPearlOut(bot.opened[key(lock.id, index)] ?? null, bot.clockMs),
    }));
  }
  return table;
}

function isOpenFor(bot: Bot): (gap: Gap) => boolean {
  const axoPad = padUnder(bot.at);
  return (gap) => (lockById(gap.lock).kind === 'pads' ? holds(bot.quest, gap.lock, axoPad) : gapOpen(bot.quest, gap.lock));
}

function walls(bot: Bot) {
  return wallRects(GAPS, isOpenFor(bot));
}

function routeFor(bot: Bot, to: Point): Point {
  return routeToward(bot.at, to, isOpenFor(bot), activeCurrents(bot.quest), walls(bot));
}

function spotOf(bot: Bot, goal: Goal): Point {
  return goalSpot(goal, (lock, index) => findAt(bot, lock, index));
}

function nearestGoal(bot: Bot, prefer: (goal: Goal) => boolean = () => true): Goal | null {
  const head = headOf(bot.at, bot.pose);
  const all = goals(bot.quest);
  const pool = all.some(prefer) ? all.filter(prefer) : all;
  return pool.reduce<Goal | null>((best, goal) => (best === null || distance(head, spotOf(bot, goal)) < distance(head, spotOf(bot, best)) ? goal : best), null);
}

function tick(bot: Bot, target: Point): number {
  const before = bot.at;
  bot.at = swimThrough(bot.at, target, FRAME_MS, walls(bot), activeCurrents(bot.quest));
  bot.pose = turn(bot.pose, { x: (bot.at.x - before.x) / (FRAME_MS / 1000), y: (bot.at.y - before.y) / (FRAME_MS / 1000) }, FRAME_MS);
  openTucked(bot);
  const { quest, happened } = touch(bot.quest, { body: bot.at, touching: touchPoints(bot.at, bot.pose), finds: findables(bot) });
  const wallsBefore = openWalls(bot.quest);
  bot.quest = quest;
  bot.clockMs += FRAME_MS;
  for (let wall = wallsBefore; wall < openWalls(quest); wall += 1) {
    bot.wallAtMs[wall] = bot.clockMs;
  }
  const moved = happened.filter((h) => h.kind !== 'bump' && h.kind !== 'opened').length;
  bot.steps += moved;
  return moved;
}

export function playStraight(prefer: (goal: Goal) => boolean = () => true, giveUpMs = 600_000): Bot {
  const bot = newBot();
  while (!bot.quest.finished && bot.clockMs < giveUpMs) {
    const goal = nearestGoal(bot, prefer);
    if (!goal) {
      break;
    }
    tick(bot, routeFor(bot, spotOf(bot, goal)));
  }
  return bot;
}

const LIGHT_RADIUS = 210;

function visible(bot: Bot, goal: Goal, spot: Point): boolean {
  if (goal.kind !== 'find') {
    return true;
  }
  if (isTucked(spotAt(goal.lock, goal.index).kind)) {
    return bot.opened[key(goal.lock, goal.index)] !== undefined;
  }
  const lock = lockById(goal.lock);
  return lock.kind !== 'door' || !lock.dark || distance(bot.at, spot) < LIGHT_RADIUS;
}

export interface ChildHabits {
  fingerSpeed: number;
  wanderEveryMs: [number, number];
  noticeAfterMs: [number, number];
  watchMs: number;
}

const CHILD: ChildHabits = { fingerSpeed: 260, wanderEveryMs: [1500, 3500], noticeAfterMs: [4000, 11000], watchMs: 1500 };

function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

const between = (rand: () => number, [low, high]: [number, number]): number => low + (high - low) * rand();

export function playLikeAChild(seed: number, habits: ChildHabits = CHILD, giveUpMs = 1_800_000): Bot {
  const rand = seeded(seed);
  const bot = newBot();
  let idleMs = 0;
  let watchLeft = 0;
  let wanderLeft = 0;
  let notice = between(rand, habits.noticeAfterMs);
  let wander: Point = { ...ENTRY };
  while (!bot.quest.finished && bot.clockMs < giveUpMs) {
    const goal = nearestGoal(bot);
    if (!goal) {
      break;
    }
    const spot = spotOf(bot, goal);
    const onScreen = Math.abs(spot.x - bot.at.x) < AREA_WIDTH / 2 && visible(bot, goal, spot);
    const shown = idleMs >= HINT_TRAIL_MS;
    const sees = onScreen && idleMs >= notice;
    wanderLeft -= FRAME_MS;
    if (wanderLeft <= 0) {
      wanderLeft = between(rand, habits.wanderEveryMs);
      const reach = AREA_WIDTH * (openWalls(bot.quest) + 1);
      wander = { x: Math.max(60, Math.min(reach - 60, bot.at.x + (rand() - 0.5) * AREA_WIDTH)), y: 220 + rand() * 600 };
    }
    const aim = watchLeft > 0 ? bot.at : shown ? routeFor(bot, spot) : sees ? spot : wander;
    const step = (habits.fingerSpeed * FRAME_MS) / 1000;
    const gap = distance(bot.finger, aim);
    bot.finger = gap <= step ? { ...aim } : { x: bot.finger.x + ((aim.x - bot.finger.x) / gap) * step, y: bot.finger.y + ((aim.y - bot.finger.y) / gap) * step };
    watchLeft -= FRAME_MS;
    if (tick(bot, bot.finger) > 0) {
      idleMs = 0;
      watchLeft = habits.watchMs;
      notice = between(rand, habits.noticeAfterMs);
    } else {
      idleMs += FRAME_MS;
    }
  }
  return bot;
}

