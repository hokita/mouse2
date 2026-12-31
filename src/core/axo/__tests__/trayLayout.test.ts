import { describe, expect, it } from 'vitest';
import { TRAY_FULL_PITCH, TRAY_PEARL, trayLayout } from '../trayLayout';

const ROOM = 290;

describe('trayLayout', () => {
  it('keeps the roomy spacing when the pearls fit', () => {
    expect(trayLayout(4, ROOM).pitch).toBe(TRAY_FULL_PITCH);
  });

  it('tightens the spacing so six pearls fit beside the sound button', () => {
    expect(trayLayout(6, ROOM).width).toBeLessThanOrEqual(ROOM);
  });

  it('never packs slots so tight that two caught pearls touch', () => {
    for (let count = 1; count <= 6; count += 1) {
      expect(trayLayout(count, ROOM).pitch).toBeGreaterThan(TRAY_PEARL);
    }
  });
});
