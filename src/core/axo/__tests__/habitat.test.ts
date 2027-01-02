import { describe, expect, it } from 'vitest';
import { habitatAt } from '../habitat';
import { AREA_COUNT } from '../trek';

describe('the twenty-stage pond', () => {
  it('has five distinct four-stage habitats with stable scenery', () => {
    const habitats = Array.from({ length: AREA_COUNT }, (_, area) => habitatAt(area));
    expect(new Set(habitats.map((h) => h.tint)).size).toBe(5);
    for (let area = 0; area < AREA_COUNT; area += 1) {
      expect(habitats[area]).toEqual(habitatAt(Math.floor(area / 4) * 4));
      expect(habitats[area].tint).toBeGreaterThan(0);
    }
    expect(habitats[4].plant).toBe('weedTall');
    expect(habitats[8].plant).toBe('shell');
  });
  it('clamps scenery queries at the world boundaries', () => {
    expect(habitatAt(-1)).toEqual(habitatAt(0));
    expect(habitatAt(20)).toEqual(habitatAt(19));
  });
});
