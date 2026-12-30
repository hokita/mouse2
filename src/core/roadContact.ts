import { intersects, rectAt } from './collision';
import type { Rect } from './collision';
import { sweepX, sweepY } from './sweep';

export interface PlayerSweep {
  body: Rect;
  steerPath: Rect;
}

export interface LanePosition {
  lane: number;
  z: number;
}

export function footprint(x: number, z: number, width: number, length: number): Rect {
  return rectAt(x, z + length / 2, width, length);
}

export function playerSweep(x: number, previousX: number, width: number, length: number): PlayerSweep {
  const body = rectAt(x, length / 2, width, length);
  return { body, steerPath: sweepX(body, previousX - width / 2) };
}

export function crashed(player: PlayerSweep, before: readonly Rect[], after: readonly Rect[], travel: number): boolean {
  return (
    before.some((rect) => intersects(player.steerPath, rect)) ||
    after.some((rect) => intersects(player.body, sweepY(rect, rect.y + travel)))
  );
}

export function collected(player: PlayerSweep, before: Rect, after: Rect): boolean {
  return intersects(player.steerPath, before) || intersects(player.body, sweepY(after, before.y));
}

export function busyLanes(things: readonly LanePosition[], spawnDepth: number, blockedZone: number): number[] {
  const blockedBeyond = spawnDepth - blockedZone;
  return things.filter((thing) => thing.z > blockedBeyond).map((thing) => thing.lane);
}

export function arrivalFade(z: number, spawnDepth: number, fadeMetres: number): number {
  return Math.max(0, Math.min(1, (spawnDepth - z) / fadeMetres));
}
