export type BestGame = 'dodger' | 'car' | 'fish' | 'bite';

export interface BestStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface BestResult {
  best: number;
  isNew: boolean;
}

const WHOLE_NUMBER = /^\d+$/;

export function bestKey(game: BestGame): string {
  return `mouse2:best:${game}`;
}

function parseBest(raw: string | null): number | null {
  if (raw === null || !WHOLE_NUMBER.test(raw)) {
    return null;
  }
  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : null;
}

export function readBest(storage: BestStorage | null, game: BestGame): number | null {
  if (storage === null) {
    return null;
  }
  try {
    return parseBest(storage.getItem(bestKey(game)));
  } catch {
    return null;
  }
}

function writeBest(storage: BestStorage | null, game: BestGame, value: number): void {
  try {
    storage?.setItem(bestKey(game), String(value));
  } catch {
    return;
  }
}

export function recordBest(storage: BestStorage | null, game: BestGame, value: number): BestResult {
  const previous = readBest(storage, game);
  if (previous !== null && previous >= value) {
    return { best: previous, isNew: false };
  }
  writeBest(storage, game, value);
  return { best: value, isNew: previous !== null };
}

export interface BestLine {
  text: string;
  isNew: boolean;
}

export function bestLine(result: BestResult, unit: string): BestLine {
  return { text: `${result.best}${unit}`, isNew: result.isNew };
}
