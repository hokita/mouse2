import { describe, expect, it } from 'vitest';
import { FRIEND_RADIUS, PEARL_RADIUS, collectPearls, nearestPearl, reaches } from '../pickup';

const pearls = [
  { x: 100, y: 300, found: false, hidden: false },
  { x: 300, y: 300, found: false, hidden: false },
  { x: 300, y: 600, found: true, hidden: false },
  { x: 100, y: 900, found: false, hidden: true },
];

describe('collectPearls', () => {
  it('collects a pearl the head is touching', () => {
    expect(collectPearls(pearls, [{ x: 100 + PEARL_RADIUS - 1, y: 300 }])).toEqual([0]);
  });

  it('leaves pearls the head has not reached', () => {
    expect(collectPearls(pearls, [{ x: 100 + PEARL_RADIUS + 1, y: 300 }])).toEqual([]);
  });

  it('asks Axo to touch the pearl itself, not just come near it', () => {
    expect(PEARL_RADIUS).toBeLessThanOrEqual(34);
  });

  it('collects with any part of Axo that touches, head or body', () => {
    expect(collectPearls(pearls, [{ x: 500, y: 300 }, { x: 300, y: 300 }])).toEqual([1]);
  });

  it('never collects a pearl twice', () => {
    expect(collectPearls(pearls, [{ x: 300, y: 600 }])).toEqual([]);
  });

  it('cannot collect a pearl still shut in its clam', () => {
    expect(collectPearls(pearls, [{ x: 100, y: 900 }])).toEqual([]);
  });
});

describe('reaches', () => {
  it('counts a friend as met from a little further away than a pearl', () => {
    const head = { x: 0, y: 0 };
    const friend = { x: FRIEND_RADIUS - 1, y: 0 };
    expect(FRIEND_RADIUS).toBeLessThanOrEqual(60);
    expect(reaches(head, friend, FRIEND_RADIUS)).toBe(true);
    expect(reaches(head, friend, PEARL_RADIUS)).toBe(false);
  });
});

describe('nearestPearl', () => {
  it('points at the closest pearl still to find', () => {
    expect(nearestPearl(pearls, { x: 290, y: 590 })).toBe(1);
  });

  it('points at a shut clam too, since that is where the next pearl is', () => {
    expect(nearestPearl(pearls, { x: 110, y: 890 })).toBe(3);
  });

  it('has nothing to point at when every pearl is found', () => {
    expect(nearestPearl(pearls.map((p) => ({ ...p, found: true })), { x: 0, y: 0 })).toBeNull();
  });
});
