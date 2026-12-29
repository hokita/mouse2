import { describe, expect, it } from 'vitest';
import { bestKey, bestLine, readBest, recordBest } from '../best';
import type { BestStorage } from '../best';

function memory(initial: Record<string, string> = {}): BestStorage & { values: Map<string, string> } {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}

const throwing: BestStorage = {
  getItem: () => {
    throw new Error('SecurityError');
  },
  setItem: () => {
    throw new Error('SecurityError');
  },
};

describe('bestKey', () => {
  it('namespaces each game under mouse2:best', () => {
    expect(bestKey('dodger')).toBe('mouse2:best:dodger');
    expect(bestKey('car')).toBe('mouse2:best:car');
  });
});

describe('readBest', () => {
  it('returns null when nothing is stored', () => {
    expect(readBest(memory(), 'fish')).toBeNull();
  });

  it('returns null when there is no storage', () => {
    expect(readBest(null, 'fish')).toBeNull();
  });

  it('returns null when the storage throws', () => {
    expect(readBest(throwing, 'fish')).toBeNull();
  });

  it.each(['abc', '-5', '1.5', '', '1e999', ' 12', '99999999999999999999'])(
    'returns null for the stored value %j',
    (raw) => {
      expect(readBest(memory({ 'mouse2:best:fish': raw }), 'fish')).toBeNull();
    }
  );

  it('returns a stored whole number', () => {
    expect(readBest(memory({ 'mouse2:best:fish': '1240' }), 'fish')).toBe(1240);
  });

  it('reads only its own game', () => {
    expect(readBest(memory({ 'mouse2:best:car': '50' }), 'bite')).toBeNull();
  });
});

describe('recordBest', () => {
  it('stores the first run without calling it new', () => {
    const storage = memory();
    expect(recordBest(storage, 'dodger', 300)).toEqual({ best: 300, isNew: false });
    expect(storage.values.get('mouse2:best:dodger')).toBe('300');
  });

  it('replaces a lower best and calls it new', () => {
    const storage = memory({ 'mouse2:best:dodger': '300' });
    expect(recordBest(storage, 'dodger', 450)).toEqual({ best: 450, isNew: true });
    expect(storage.values.get('mouse2:best:dodger')).toBe('450');
  });

  it('keeps a higher best', () => {
    const storage = memory({ 'mouse2:best:dodger': '450' });
    expect(recordBest(storage, 'dodger', 300)).toEqual({ best: 450, isNew: false });
    expect(storage.values.get('mouse2:best:dodger')).toBe('450');
  });

  it('does not call a tie new', () => {
    const storage = memory({ 'mouse2:best:dodger': '450' });
    expect(recordBest(storage, 'dodger', 450)).toEqual({ best: 450, isNew: false });
  });

  it('overwrites a corrupt value as if nothing were stored', () => {
    const storage = memory({ 'mouse2:best:dodger': 'abc' });
    expect(recordBest(storage, 'dodger', 10)).toEqual({ best: 10, isNew: false });
    expect(storage.values.get('mouse2:best:dodger')).toBe('10');
  });

  it('records a score of zero', () => {
    const storage = memory();
    expect(recordBest(storage, 'fish', 0)).toEqual({ best: 0, isNew: false });
    expect(storage.values.get('mouse2:best:fish')).toBe('0');
  });

  it('survives a storage that throws', () => {
    expect(recordBest(throwing, 'bite', 120)).toEqual({ best: 120, isNew: false });
  });

  it('returns the run as the best when there is no storage', () => {
    expect(recordBest(null, 'car', 49)).toEqual({ best: 49, isNew: false });
  });
});

describe('bestLine', () => {
  it('formats the best with the unit the game measures in', () => {
    expect(bestLine({ best: 49, isNew: true }, ' m')).toEqual({ text: '49 m', isNew: true });
  });

  it('formats a plain score with no unit', () => {
    expect(bestLine({ best: 1240, isNew: false }, '')).toEqual({ text: '1240', isNew: false });
  });
});
