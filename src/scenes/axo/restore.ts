import Phaser from 'phaser';
import type { Quest } from '../../core/axo/quest';
import { FISH_PARTY, LOCKS } from '../../core/axo/stages';
import { hasFinds, hasLamps } from '../../core/axo/trek';
import type { Point } from '../../core/axo/point';
import type { Followers } from './followers';
import { removeFound } from './pearls';
import type { TrekStage } from './trekStage';

const BESIDE_STEP = 18;

export function restoreStage(scene: Phaser.Scene, stage: TrekStage, quest: Quest, followers: Followers, axo: Point): void {
  for (const lock of LOCKS) {
    if (hasFinds(lock)) {
      let slot = 0;
      lock.finds.forEach((_, index) => {
        const view = stage.pearls[lock.id]?.[index];
        if (!quest.found[lock.id]?.[index] || !view) {
          return;
        }
        removeFound(scene, view);
        (stage.blockGates[lock.id] ?? stage.doors[lock.id])?.fill(slot);
        slot += 1;
      });
      if ((quest.found[lock.id] ?? []).every(Boolean)) {
        stage.blockGates[lock.id]?.clear({ kind: 'pearls' });
      }
    }
    if (hasLamps(lock)) {
      lock.lamps.forEach((_, index) => {
        if (quest.lit[lock.id]?.[index]) {
          stage.lamps.light(lock.id, index);
          stage.doors[lock.id]?.fill(index);
          stage.blockGates[lock.id]?.light({ kind: 'lamp', index });
          stage.blockGates[lock.id]?.clear({ kind: 'lamp', index });
        }
      });
    }
    const opened = quest.opened.includes(lock.id) || (lock.kind === 'door' && (quest.found[lock.id] ?? []).every(Boolean)) || (lock.kind === 'lamps' && (quest.lit[lock.id] ?? []).every(Boolean));
    if (!opened) {
      continue;
    }
    stage.doors[lock.id]?.open();
    stage.stones[lock.id]?.image.setVisible(false);
    stage.kelpGates[lock.id]?.hold(lock.kind === 'pads' ? lock.pads.map(() => true) : []);
    if (lock.kind === 'blocks') {
      stage.blockGates[lock.id]?.clear({ kind: 'pearls' });
      lock.pads.forEach((_, index) => stage.blockGates[lock.id]?.clear({ kind: 'pad', index }));
      lock.lamps.forEach((_, index) => stage.blockGates[lock.id]?.clear({ kind: 'lamp', index }));
    }
    if (lock.kind === 'fish') {
      stage.fish?.fish.settle(FISH_PARTY);
      stage.fish?.thought.hide();
    }
  }
  quest.followers.forEach((look, index) => {
    const sprite = stage.friends[look];
    scene.tweens.killTweensOf(sprite);
    sprite.setPosition(axo.x + (index + 1) * BESIDE_STEP, axo.y + (index % 2 === 0 ? -BESIDE_STEP : BESIDE_STEP));
    followers.join(look, sprite);
  });
}
