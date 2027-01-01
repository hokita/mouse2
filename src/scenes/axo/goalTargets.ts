import Phaser from 'phaser';
import { goalSpot } from '../../core/axo/goalSpot';
import type { Goal } from '../../core/axo/goals';
import type { Point } from '../../core/axo/point';
import { hintTarget } from './pearls';
import type { TrekStage } from './trekStage';

export type Target = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;

export function goalTarget(stage: TrekStage, goal: Goal, timeMs: number): Target | null {
  switch (goal.kind) {
    case 'find': {
      const view = stage.pearls[goal.lock]?.[goal.index];
      return view ? hintTarget(view, timeMs) : null;
    }
    case 'friend':
      return stage.friends[goal.look];
    case 'push':
      return stage.stones[goal.lock]?.image ?? null;
    case 'horn':
      return stage.fish?.horn ?? null;
    case 'pad':
      return stage.pads.pad(goal.lock, goal.index);
    case 'lamp':
      return stage.lamps.image(goal.lock, goal.index);
    case 'treasure':
      return stage.treasure;
    case 'pass':
    case 'fall':
      return null;
  }
}

export function goalPoint(stage: TrekStage, goal: Goal): Point {
  return goalSpot(goal, (lock, index) => {
    const view = stage.pearls[lock]?.[index];
    return view ? { x: view.pearl.x, y: view.pearl.y } : { x: 0, y: 0 };
  });
}
