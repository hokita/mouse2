import Phaser from 'phaser';
import { clamPearlAt, clamPearlOut, opensClam } from '../../core/axo/clam';
import type { FindablePearl } from '../../core/axo/pickup';
import type { Point } from '../../core/axo/point';
import type { Findables } from '../../core/axo/contact';
import { LOCKS } from '../../core/axo/stages';
import { SAND_TOP, hasFinds, isTucked, pearlAt } from '../../core/axo/trek';
import type { FindLock, PearlSpot } from '../../core/axo/trek';
import { prefersReducedMotion } from '../../ui/motion';
import { ART_DETAIL, addProp, addTrek } from './axoArt';
import { WORLD_DEPTH } from './pondWorld';

const SHELL_DROP = 16;
const WEED_ROOT = 92;
const WEED_SCALE = 0.6;
const WEED_SPREAD = 16;
const WEED_PEEK_DEG = 9;
const WEED_PEEK_MS = 3000;
const WEED_ASIDE_DEG = -38;
const GLINT_MS = 1300;
const CLAM_BREATH_MS = 1100;
const CLAM_POP_MS = 220;
const FLY_MS = 520;
const NUDGE_PX = 14;
const SOCKET_PEARL_SCALE = 0.28;
const GLOW_SHELL_SCALE = 0.4;

const FIND_LOCKS: readonly FindLock[] = LOCKS.filter(hasFinds);

export interface PearlView {
  lock: FindLock;
  spot: PearlSpot;
  pearl: Phaser.GameObjects.Image;
  bubble: Phaser.GameObjects.Image | null;
  cover: Phaser.GameObjects.Image | null;
  openedAtMs: number | null;
}

export type PearlViews = Readonly<Record<string, PearlView[]>>;
type Found = Readonly<Record<string, readonly boolean[]>>;

function glint(scene: Phaser.Scene, pearl: Phaser.GameObjects.Image): void {
  if (prefersReducedMotion()) {
    return;
  }
  scene.tweens.add({ targets: pearl, scale: pearl.scale * 1.08, duration: GLINT_MS, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}

function addClam(scene: Phaser.Scene, spot: PearlSpot): Phaser.GameObjects.Image {
  const clam = addProp(scene, 'clam', spot.x, spot.y + SHELL_DROP).setDepth(WORLD_DEPTH.pearls + 0.5);
  if (!prefersReducedMotion()) {
    scene.tweens.add({ targets: clam, scaleY: clam.scaleY * 1.06, duration: CLAM_BREATH_MS, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
  return clam;
}

function addWeedCover(scene: Phaser.Scene, spot: PearlSpot): Phaser.GameObjects.Image {
  const clump = (dx: number, flip: boolean): Phaser.GameObjects.Image =>
    addProp(scene, 'weedTall', spot.x + dx, spot.y + WEED_ROOT).setOrigin(0.5, 1).setScale(WEED_SCALE).setFlipX(flip).setDepth(WORLD_DEPTH.pearls + 0.5);
  clump(-WEED_SPREAD, true);
  const weed = clump(WEED_SPREAD, false);
  if (!prefersReducedMotion()) {
    scene.tweens.add({ targets: weed, angle: WEED_PEEK_DEG, duration: 500, yoyo: true, hold: 300, repeat: -1, repeatDelay: WEED_PEEK_MS, ease: 'Sine.easeInOut' });
  }
  return weed;
}

function createView(scene: Phaser.Scene, lock: FindLock, spot: PearlSpot): PearlView {
  if (lock.kind === 'door' && lock.dark) {
    const shell = addTrek(scene, 'glowShell', spot.x, spot.y).setScale(GLOW_SHELL_SCALE).setDepth(WORLD_DEPTH.lit);
    return { lock, spot, pearl: shell, bubble: null, cover: null, openedAtMs: null };
  }
  const pearl = addProp(scene, 'pearl', spot.x, spot.y).setDepth(WORLD_DEPTH.pearls);
  if (spot.kind === 'clam') {
    pearl.setVisible(false);
    return { lock, spot, pearl, bubble: null, cover: addClam(scene, spot), openedAtMs: null };
  }
  if (spot.kind === 'weed') {
    return { lock, spot, pearl, bubble: null, cover: addWeedCover(scene, spot), openedAtMs: null };
  }
  glint(scene, pearl);
  if (spot.kind === 'still' && spot.y >= SAND_TOP) {
    addProp(scene, 'shell', spot.x, spot.y + SHELL_DROP).setDepth(WORLD_DEPTH.pearls - 0.5);
    return { lock, spot, pearl, bubble: null, cover: null, openedAtMs: null };
  }
  const bubble = addProp(scene, 'bubble', spot.x, spot.y).setDepth(WORLD_DEPTH.pearls + 0.5);
  return { lock, spot, pearl, bubble, cover: null, openedAtMs: null };
}

export function createPearls(scene: Phaser.Scene): PearlViews {
  return Object.fromEntries(FIND_LOCKS.map((lock) => [lock.id, lock.finds.map((spot) => createView(scene, lock, spot))]));
}

const viewsOf = (views: PearlViews, lock: FindLock): PearlView[] => views[lock.id] ?? [];

export function placePearls(views: PearlViews, found: Found, timeMs: number): void {
  for (const lock of FIND_LOCKS) {
    viewsOf(views, lock).forEach((view, index) => {
      if (view.spot.kind === 'still' || found[lock.id]?.[index]) {
        return;
      }
      const at = isTucked(view.spot.kind) ? clamPearlAt(view.spot, view.openedAtMs, timeMs) : pearlAt(view.spot, timeMs);
      view.pearl.setPosition(at.x, at.y);
      view.bubble?.setPosition(at.x, at.y);
    });
  }
}

function tucked(view: PearlView, timeMs: number): boolean {
  return isTucked(view.spot.kind) && !clamPearlOut(view.openedAtMs, timeMs);
}

export function findables(views: PearlViews, found: Found, timeMs: number): Findables {
  const of = (lock: FindLock): FindablePearl[] =>
    viewsOf(views, lock).map((view, index) => ({ x: view.pearl.x, y: view.pearl.y, found: found[lock.id]?.[index] ?? true, hidden: tucked(view, timeMs) }));
  return Object.fromEntries(FIND_LOCKS.map((lock) => [lock.id, of(lock)]));
}

export function hintTarget(view: PearlView, timeMs: number): Phaser.GameObjects.Image {
  return view.cover && tucked(view, timeMs) ? view.cover : view.pearl;
}

function open(scene: Phaser.Scene, view: PearlView): void {
  const { cover } = view;
  view.pearl.setVisible(true).setDepth(WORLD_DEPTH.pearls + 1);
  glint(scene, view.pearl);
  if (!cover) {
    return;
  }
  scene.tweens.killTweensOf(cover);
  if (view.spot.kind === 'weed') {
    scene.tweens.add({ targets: cover, angle: WEED_ASIDE_DEG, alpha: 0.7, duration: 420, ease: 'Back.easeOut' });
    return;
  }
  cover.setPosition(view.spot.x, view.spot.y + SHELL_DROP).setFrame('shell').setDepth(WORLD_DEPTH.pearls - 0.5).setScale(1 / ART_DETAIL);
  scene.tweens.add({ targets: cover, scale: 1.15 / ART_DETAIL, duration: CLAM_POP_MS, yoyo: true, ease: 'Back.easeOut' });
}

export function openHidingPlaces(scene: Phaser.Scene, views: PearlViews, touching: readonly Point[], timeMs: number): number {
  const opening = FIND_LOCKS.flatMap((lock) => viewsOf(views, lock)).filter(
    (view) => isTucked(view.spot.kind) && view.openedAtMs === null && touching.some((point) => opensClam(point, view.spot))
  );
  for (const view of opening) {
    view.openedAtMs = timeMs;
    open(scene, view);
  }
  return opening.length;
}

export function collectPearl(scene: Phaser.Scene, view: PearlView, to: Point, onLanded: () => void): void {
  scene.tweens.killTweensOf(view.pearl);
  if (view.bubble) {
    const bubble = view.bubble;
    scene.tweens.add({ targets: bubble, scale: bubble.scale * 1.6, alpha: 0, duration: 260, onComplete: () => bubble.destroy() });
  }
  view.pearl.setAlpha(1).setDepth(WORLD_DEPTH.player + 1);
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

export function removeFound(scene: Phaser.Scene, view: PearlView): void {
  scene.tweens.killTweensOf(view.pearl);
  view.pearl.destroy();
  view.bubble?.destroy();
  if (view.cover && view.spot.kind === 'weed') {
    scene.tweens.killTweensOf(view.cover);
    view.cover.setAngle(WEED_ASIDE_DEG).setAlpha(0.7);
  }
  if (view.cover && view.spot.kind === 'clam') {
    scene.tweens.killTweensOf(view.cover);
    view.cover.setFrame('shell').setPosition(view.spot.x, view.spot.y + SHELL_DROP);
  }
}

export function nudge(scene: Phaser.Scene, target: Phaser.GameObjects.Components.Transform): void {
  scene.tweens.add({ targets: target, y: target.y - NUDGE_PX, duration: 260, yoyo: true, repeat: 1, ease: 'Sine.easeOut' });
}
