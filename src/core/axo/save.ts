import { createQuest, openWalls } from './quest';
import type { Quest } from './quest';
import { LOCKS } from './stages';
import { FRIENDS } from './trek';
import type { Friend } from './trek';

const VERSION = 1;

export interface Trip {
  quest: Quest;
  area: number;
}

export function restorable(quest: Quest): boolean {
  return quest.roof === null && Object.values(quest.seats).every((seats) => seats.every((sitter) => sitter === null));
}

export function encodeTrip(quest: Quest, area: number): string {
  return JSON.stringify({ version: VERSION, area, quest: { found: quest.found, lit: quest.lit, followers: quest.followers, opened: quest.opened } });
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isFriend = (value: unknown): value is Friend => FRIENDS.some((look) => look === value);
const lockIds = new Set(LOCKS.map((lock) => lock.id));

function marksLike(template: Readonly<Record<string, readonly boolean[]>>, value: unknown): Record<string, boolean[]> | null {
  if (!isRecord(value)) {
    return null;
  }
  const out: Record<string, boolean[]> = {};
  for (const [id, blank] of Object.entries(template)) {
    const marks = value[id];
    if (!Array.isArray(marks) || marks.length !== blank.length || !marks.every((mark) => typeof mark === 'boolean')) {
      return null;
    }
    out[id] = marks.map((mark) => mark === true);
  }
  return Object.keys(value).length === Object.keys(template).length ? out : null;
}

function friendsOf(value: unknown): Friend[] | null {
  if (!Array.isArray(value) || !value.every(isFriend) || new Set(value).size !== value.length) {
    return null;
  }
  return value.filter(isFriend);
}

function openedOf(value: unknown): string[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const ids = value.filter((id): id is string => typeof id === 'string' && lockIds.has(id));
  return ids.length === value.length && new Set(ids).size === ids.length ? ids : null;
}

function questOf(value: unknown): Quest | null {
  if (!isRecord(value)) {
    return null;
  }
  const blank = createQuest();
  const found = marksLike(blank.found, value.found);
  const lit = marksLike(blank.lit, value.lit);
  const followers = friendsOf(value.followers);
  const opened = openedOf(value.opened);
  if (!found || !lit || !followers || !opened) {
    return null;
  }
  return { ...blank, found, lit, followers, opened };
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function decodeTrip(text: string | null): Trip | null {
  const data = text ? parse(text) : null;
  if (!isRecord(data) || data.version !== VERSION || !Number.isInteger(data.area)) {
    return null;
  }
  const quest = questOf(data.quest);
  const area = Number(data.area);
  if (!quest || area < 0 || area > openWalls(quest)) {
    return null;
  }
  return { quest, area };
}
