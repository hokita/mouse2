import type { Point } from './point';
import type { Friend } from './trek';

export const POND_SIZE = { width: 2800, height: 2300 };
export const HOME: Point = { x: 1050, y: 1100 };
export type Theme = 'shell' | 'garden' | 'moon' | 'song' | 'picnic' | 'home';
export type Discovery = Theme | 'reef' | 'lilies' | 'bells' | 'nursery' | 'cove' | 'glade';
export interface Find extends Point { id: string; hidden: boolean }
export interface Landmark extends Point {
  id: Discovery;
  theme: Theme;
  friend?: Friend;
  helper?: Friend;
  targets: readonly Find[];
}
function place(id: Discovery, theme: Theme, x: number, y: number, friend?: Friend, helper?: Friend): Landmark {
  const offsets = [{ x: 145, y: 0 }, { x: 0, y: 200 }, { x: -230, y: 0 }, { x: 0, y: -210 }];
  return { id, theme, x, y, friend, helper, targets: offsets.map((p, i) => ({
    id: `${id}-${i}`, x: x + p.x, y: y + p.y, hidden: !friend && i === 3,
  })) };
}
export const LANDMARKS: readonly Landmark[] = [
  place('shell', 'shell', 350, 400, 'gold'),
  place('garden', 'garden', 2450, 1900, 'mint'),
  place('moon', 'moon', 2450, 400, 'moon'),
  place('song', 'song', 350, 1100, 'sky'),
  place('picnic', 'picnic', 1050, 1900, 'coral'),
  place('home', 'home', HOME.x, HOME.y, 'teal'),
  place('reef', 'shell', 1750, 400, undefined, 'gold'),
  place('lilies', 'garden', 1050, 400, undefined, 'mint'),
  place('bells', 'moon', 1750, 1100, undefined, 'moon'),
  place('nursery', 'song', 2450, 1100, undefined, 'sky'),
  place('cove', 'home', 350, 1900, undefined, 'teal'),
  place('glade', 'picnic', 1750, 1900, undefined, 'coral'),
];
export const COMPANIONS = LANDMARKS.flatMap(l => l.friend ? [l.friend] : []);
const targets = LANDMARKS.flatMap(l => l.targets);
const oldCounts: Record<Theme, number> = { shell: 3, garden: 3, moon: 3, song: 1, picnic: 1, home: 3 };
const oldTargets = Object.entries(oldCounts).flatMap(([id, count]) => Array.from({ length: count }, (_, i) => `${id}-${i}`));
export interface PondSave {
  version: 3;
  position: Point;
  friends: Friend[];
  collected: string[];
  completed: Discovery[];
  ended: boolean;
}
export const freshPond = (): PondSave => ({ version: 3, position: { ...HOME }, friends: [], collected: [], completed: [], ended: false });
export function pondPoint(p: Point): Point {
  return { x: Math.max(60, Math.min(POND_SIZE.width - 60, p.x)), y: Math.max(160, Math.min(POND_SIZE.height - 60, p.y)) };
}
export function moveInPond(from: Point, target: Point, dtMs: number): Point {
  const goal = pondPoint(target), dx = goal.x - from.x, dy = goal.y - from.y, d = Math.hypot(dx, dy);
  if (d < 0.5) return goal;
  const step = Math.min(d * (1 - Math.exp(-Math.max(0, dtMs) / 80)), 500 * Math.max(0, dtMs) / 1000);
  return { x: from.x + dx / d * step, y: from.y + dy / d * step };
}
export const allComplete = (save: PondSave): boolean => LANDMARKS.every(l => save.completed.includes(l.id)) && COMPANIONS.every(f => save.friends.includes(f));
export type PondEvent = { kind: 'friend'; look: Friend } | { kind: 'target'; id: string; landmark: Discovery } | { kind: 'complete'; landmark: Discovery } | { kind: 'celebrate' };
export function touchPond(before: PondSave, at: Point): { save: PondSave; events: PondEvent[] } {
  if (before.ended) return { save: before, events: [] };
  const save = { ...before, friends: [...before.friends], collected: [...before.collected], completed: [...before.completed] };
  const events: PondEvent[] = [];
  for (const l of LANDMARKS) {
    if (l.friend && !save.friends.includes(l.friend) && Math.hypot(at.x - (l.x - 90), at.y - (l.y + 50)) < 70) {
      save.friends.push(l.friend); events.push({ kind: 'friend', look: l.friend });
    }
    for (const t of l.targets) if (!save.collected.includes(t.id) && Math.hypot(at.x - t.x, at.y - t.y) < 55) {
      save.collected.push(t.id); events.push({ kind: 'target', id: t.id, landmark: l.id });
    }
    if (!save.completed.includes(l.id) && l.targets.every(t => save.collected.includes(t.id))) {
      save.completed.push(l.id); events.push({ kind: 'complete', landmark: l.id });
    }
  }
  if (allComplete(save)) { save.ended = true; events.push({ kind: 'celebrate' }); }
  return { save: events.length ? save : before, events };
}
export const writePond = (save: PondSave): string => JSON.stringify(save);
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const list = (v: unknown, allowed: readonly string[]): v is string[] => Array.isArray(v) && v.every(x => typeof x === 'string' && allowed.includes(x)) && new Set(v).size === v.length;
function position(v: unknown): v is Point {
  return record(v) && typeof v.x === 'number' && typeof v.y === 'number' && Number.isFinite(v.x) && Number.isFinite(v.y);
}
function completedFrom(collected: string[]): Discovery[] {
  return LANDMARKS.filter(l => l.targets.every(t => collected.includes(t.id))).map(l => l.id);
}
export function readPond(text: string | null): PondSave | null {
  try {
    const v: unknown = JSON.parse(text ?? 'null');
    if (!record(v)) return null;
    if (v.version === 1) {
      if (!Number.isInteger(v.area) || Number(v.area) < 0 || Number(v.area) > 19 || !record(v.quest) || !list(v.quest.followers, COMPANIONS)) return null;
      const state = freshPond(); state.friends = v.quest.followers as Friend[];
      state.collected = LANDMARKS.slice(0, Math.floor(Number(v.area) / 4)).flatMap(l => oldTargets.filter(id => id.startsWith(`${l.id}-`)));
      state.completed = completedFrom(state.collected); return state;
    }
    if (!position(v.position) || !list(v.friends, COMPANIONS)) return null;
    if (v.version === 2) {
      if (!list(v.collected, oldTargets) || !list(v.completed, Object.keys(oldCounts)) || typeof v.celebrated !== 'boolean') return null;
      const oldComplete = Object.entries(oldCounts).filter(([id, count]) => Array.from({ length: count }, (_, i) => `${id}-${i}`).every(id => (v.collected as string[]).includes(id))).map(([id]) => id);
      if (oldComplete.length !== v.completed.length || !oldComplete.every(id => (v.completed as string[]).includes(id)) || (v.celebrated && oldComplete.length !== 6)) return null;
      return { ...freshPond(), position: pondPoint(v.position), friends: v.friends as Friend[], collected: v.collected, completed: completedFrom(v.collected) };
    }
    if (v.version !== 3 || !list(v.collected, targets.map(t => t.id)) || !list(v.completed, LANDMARKS.map(l => l.id)) || typeof v.ended !== 'boolean') return null;
    const completed = completedFrom(v.collected);
    if (completed.length !== v.completed.length || !completed.every(id => (v.completed as string[]).includes(id))) return null;
    const state: PondSave = { version: 3, position: pondPoint(v.position), friends: v.friends as Friend[], collected: v.collected, completed: v.completed as Discovery[], ended: v.ended };
    if (state.ended && !allComplete(state)) return null;
    return state;
  } catch { return null; }
}
