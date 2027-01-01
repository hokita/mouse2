import Phaser from 'phaser';
import { clamPearlAt, clamPearlOut, opensClam } from '../../core/axo/clam';
import type { Point } from '../../core/axo/point';
import { SAND_TOP, pearlAt } from '../../core/axo/trek';
import type { PearlSpot } from '../../core/axo/trek';
import type { FindablePearl } from '../../core/axo/pickup';
import { prefersReducedMotion } from '../../ui/motion';
import { ART_DETAIL, addProp } from './axoArt';
import { WORLD_DEPTH } from './pondWorld';

const SHELL_DROP = 16;
const GLINT_MS = 1300;
const CLAM_BREATH_MS = 1100;
const CLAM_POP_MS = 220;
const FLY_MS = 520;
const NUDGE_PX = 14;
const SOCKET_PEARL_SCALE = 0.28;

export interface PearlView {
  spot: PearlSpot;
  pearl: Phaser.GameObjects.Image;
  bubble: Phaser.GameObjects.Image | null;
  clam: Phaser.GameObjects.Image | null;
  openedAtMs: number | null;
}

function glint(scene: Phaser.Scene, pearl: Phaser.GameObjects.Image): void {
  scene.tweens.add({ targets: pearl, scale: pearl.scale * 1.08, duration: GLINT_MS, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}

function addClam(scene: Phaser.Scene, spot: PearlSpot): Phaser.GameObjects.Image {
  const clam = addProp(scene, 'clam', spot.x, spot.y + SHELL_DROP).setDepth(WORLD_DEPTH.pearls + 0.5);
  if (prefersReducedMotion()) {
    return clam;
  }
  scene.tweens.add({ targets: clam, scaleY: clam.scaleY * 1.06, duration: CLAM_BREATH_MS, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  return clam;
}

function createPearl(scene: Phaser.Scene, spot: PearlSpot): PearlView {
  const pearl = addProp(scene, 'pearl', spot.x, spot.y).setDepth(WORLD_DEPTH.pearls);
  if (spot.kind === 'clam') {
    pearl.setVisible(false);
    return { spot, pearl, bubble: null, clam: addClam(scene, spot), openedAtMs: null };
  }
  glint(scene, pearl);
  const onSand = spot.kind === 'still' && spot.y >= SAND_TOP;
  if (onSand) {
    addProp(scene, 'shell', spot.x, spot.y + SHELL_DROP).setDepth(WORLD_DEPTH.pearls - 0.5);
    return { spot, pearl, bubble: null, clam: null, openedAtMs: null };
  }
  const bubble = addProp(scene, 'bubble', spot.x, spot.y).setDepth(WORLD_DEPTH.pearls + 0.5);
  return { spot, pearl, bubble, clam: null, openedAtMs: null };
}

export function createPearls(scene: Phaser.Scene, spots: readonly PearlSpot[]): PearlView[] {
  return spots.map((spot) => createPearl(scene, spot));
}

export function placePearls(views: readonly PearlView[], found: readonly boolean[], timeMs: number): void {
  views.forEach((view, index) => {
    if (view.spot.kind === 'still' || found[index]) {
      return;
    }
    const at = view.spot.kind === 'clam' ? clamPearlAt(view.spot, view.openedAtMs, timeMs) : pearlAt(view.spot, timeMs);
    view.pearl.setPosition(at.x, at.y);
    view.bubble?.setPosition(at.x, at.y);
  });
}

export function shutInClam(view: PearlView, timeMs: number): boolean {
  return view.clam !== null && !clamPearlOut(view.openedAtMs, timeMs);
}

export function findable(views: readonly PearlView[], found: readonly boolean[], timeMs: number): FindablePearl[] {
  return views.map((view, index) => ({ x: view.pearl.x, y: view.pearl.y, found: found[index], hidden: shutInClam(view, timeMs) }));
}

export function hintTarget(view: PearlView, timeMs: number): Phaser.GameObjects.Image {
  return view.clam && shutInClam(view, timeMs) ? view.clam : view.pearl;
}

export function openClams(scene: Phaser.Scene, views: readonly PearlView[], touching: readonly Point[], timeMs: number): number {
  const opening = views.filter((view) => view.clam && view.openedAtMs === null && touching.some((point) => opensClam(point, view.spot)));
  for (const view of opening) {
    view.openedAtMs = timeMs;
    view.pearl.setVisible(true).setDepth(WORLD_DEPTH.pearls + 1);
    glint(scene, view.pearl);
    if (view.clam) {
      const clam = view.clam;
      scene.tweens.killTweensOf(clam);
      clam.setPosition(view.spot.x, view.spot.y + SHELL_DROP).setFrame('shell').setDepth(WORLD_DEPTH.pearls - 0.5).setScale(1 / ART_DETAIL);
      scene.tweens.add({ targets: clam, scale: 1.15 / ART_DETAIL, duration: CLAM_POP_MS, yoyo: true, ease: 'Back.easeOut' });
    }
  }
  return opening.length;
}

export function collectPearl(scene: Phaser.Scene, view: PearlView, to: Point, onLanded: () => void): void {
  scene.tweens.killTweensOf(view.pearl);
  if (view.bubble) {
    scene.tweens.add({
      targets: view.bubble,
      scale: view.bubble.scale * 1.6,
      alpha: 0,
      duration: 260,
      onComplete: () => view.bubble?.destroy(),
    });
  }
  view.pearl.setDepth(WORLD_DEPTH.player + 1);
  scene.tweens.add({
    targets: view.pearl,
    x: to.x,
    y: to.y,
    scale: SOCKET_PEARL_SCALE,
    duration: FLY_MS,
    ease: 'Cubic.easeInOut',
    onComplete: () => {
      view.pearl.destroy();
      onLanded();
    },
  });
}

export function nudge(scene: Phaser.Scene, target: Phaser.GameObjects.Components.Transform): void {
  scene.tweens.add({ targets: target, y: target.y - NUDGE_PX, duration: 260, yoyo: true, repeat: 1, ease: 'Sine.easeOut' });
}
