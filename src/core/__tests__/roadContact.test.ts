import { describe, expect, it } from 'vitest';
import { arrivalFade, busyLanes, collected, crashed, footprint, playerSweep } from '../roadContact';

const CAR_WIDTH = 60;
const CAR_LENGTH = 20;

describe('footprint', () => {
  it('runs forward from the depth where the thing meets the road', () => {
    expect(footprint(200, 50, CAR_WIDTH, CAR_LENGTH)).toEqual({ x: 170, y: 50, width: 60, height: 20 });
  });
});

describe('playerSweep', () => {
  it('stands the car at depth zero and sweeps it across from where it was', () => {
    const sweep = playerSweep(200, 100, CAR_WIDTH, CAR_LENGTH);
    expect(sweep.body).toEqual({ x: 170, y: 0, width: 60, height: 20 });
    expect(sweep.steerPath).toEqual({ x: 70, y: 0, width: 160, height: 20 });
  });
});

describe('crashed', () => {
  const player = playerSweep(200, 200, CAR_WIDTH, CAR_LENGTH);

  it('is false when every car stays clear', () => {
    const before = [footprint(400, 100, CAR_WIDTH, CAR_LENGTH)];
    const after = [footprint(400, 90, CAR_WIDTH, CAR_LENGTH)];
    expect(crashed(player, before, after, 10)).toBe(false);
  });

  it('catches a car the steer swept across before the road moved', () => {
    const swerve = playerSweep(400, 200, CAR_WIDTH, CAR_LENGTH);
    const before = [footprint(300, 5, CAR_WIDTH, CAR_LENGTH)];
    const after = [footprint(300, -100, CAR_WIDTH, CAR_LENGTH)];
    expect(crashed(swerve, before, after, 105)).toBe(true);
  });

  it('catches a car that closed straight through the player in one frame', () => {
    const before = [footprint(200, 60, CAR_WIDTH, CAR_LENGTH)];
    const after = [footprint(200, -60, CAR_WIDTH, CAR_LENGTH)];
    expect(crashed(player, before, after, 120)).toBe(true);
  });

  it('ignores a car the player had already cleared before it closed', () => {
    const swerve = playerSweep(400, 200, CAR_WIDTH, CAR_LENGTH);
    const before = [footprint(200, 60, CAR_WIDTH, CAR_LENGTH)];
    const after = [footprint(200, -60, CAR_WIDTH, CAR_LENGTH)];
    expect(crashed(swerve, before, after, 120)).toBe(false);
  });
});

describe('collected', () => {
  const player = playerSweep(200, 200, CAR_WIDTH, CAR_LENGTH);

  it('takes a pickup the car closed on during the frame', () => {
    const before = footprint(200, 40, 30, 8);
    const after = footprint(200, -40, 30, 8);
    expect(collected(player, before, after)).toBe(true);
  });

  it('takes a pickup the steer swept across', () => {
    const swerve = playerSweep(400, 100, CAR_WIDTH, CAR_LENGTH);
    expect(collected(swerve, footprint(250, 5, 30, 8), footprint(250, 0, 30, 8))).toBe(true);
  });

  it('leaves a pickup in another lane', () => {
    expect(collected(player, footprint(400, 40, 30, 8), footprint(400, -40, 30, 8))).toBe(false);
  });
});

describe('busyLanes', () => {
  it('lists the lanes holding anything beyond the blocked line', () => {
    const things = [
      { lane: 0, z: 1000 },
      { lane: 1, z: 500 },
      { lane: 2, z: 801 },
    ];
    expect(busyLanes(things, 1100, 300)).toEqual([0, 2]);
  });
});

describe('arrivalFade', () => {
  it('starts invisible at the spawn line', () => {
    expect(arrivalFade(900, 900, 150)).toBe(0);
  });

  it('is halfway up halfway through the fade', () => {
    expect(arrivalFade(825, 900, 150)).toBe(0.5);
  });

  it('stays fully up once past the fade', () => {
    expect(arrivalFade(100, 900, 150)).toBe(1);
  });

  it('never goes negative beyond the spawn line', () => {
    expect(arrivalFade(1000, 900, 150)).toBe(0);
  });
});
