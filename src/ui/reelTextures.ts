import Phaser from 'phaser';
import { define, fillPolygon } from './textures';
import { REEL_ATLAS } from '../core/reelSprites';
import reelSheetUrl from '../assets/sprites/reel.webp';
import reelAtlasUrl from '../assets/sprites/reel.json?url';

export const REEL_TEX = {
  bubble: 'reel-bubble',
  ray: 'reel-ray',
  markFish: 'reel-mark-fish',
  markBoat: 'reel-mark-boat',
} as const;

export function loadReelSprites(scene: Phaser.Scene): void {
  scene.load.atlas(REEL_ATLAS, reelSheetUrl, reelAtlasUrl);
}

export const MARK_FISH_WIDTH = 26;
export const MARK_FISH_HEIGHT = 16;
export const MARK_BOAT_WIDTH = 34;
export const MARK_BOAT_HEIGHT = 22;

/**
 * The fight panel's two marks, at glyph size. The panel has to say everything
 * it says in pictures — the players it is for cannot read a word of it — so
 * the haul is drawn as the fish and the boat it is being brought home to,
 * rather than as a bar with a name on it. White, for the scene to tint: the
 * fish takes the hooked fish's own rarity colour, so the shape crossing the
 * panel is recognisably the shape thrashing in the water above it.
 */
export function ensureMarkTextures(scene: Phaser.Scene): void {
  define(scene, REEL_TEX.markFish, MARK_FISH_WIDTH, MARK_FISH_HEIGHT, (g) => {
    // Nose left, tail right: it is swimming home, not away.
    fillPolygon(g, [
      [19, 8],
      [26, 2],
      [26, 14],
    ], 0xffffff);
    g.fillStyle(0xffffff, 1);
    g.fillEllipse(11, 8, 20, 12);
    // The eye is the one mark that does not take the tint, which is most of
    // what keeps this a fish rather than a blob at 26px.
    g.fillStyle(0x0b0f22, 1);
    g.fillCircle(6, 6.5, 1.6);
  });

  define(scene, REEL_TEX.markBoat, MARK_BOAT_WIDTH, MARK_BOAT_HEIGHT, (g) => {
    // A shallow hull with a raked bow. Drawn flat rather than deep: a deep
    // one at this size stops being a boat and becomes a bowl.
    fillPolygon(g, [
      [1, 14],
      [33, 14],
      [27, 20],
      [6, 20],
    ], 0xffffff);
    g.fillStyle(0xffffff, 1);
    g.fillRect(1, 12, 32, 2.5);
    // The rod and the line hanging off it. The line is what settles it: a
    // hull with a stick could be anything, a hull with a stick and something
    // dangling into the water is a fishing boat.
    g.lineStyle(1.6, 0xffffff, 0.95);
    g.beginPath();
    g.moveTo(12, 11);
    g.lineTo(31, 2);
    g.strokePath();
    g.lineStyle(1, 0xffffff, 0.7);
    g.beginPath();
    g.moveTo(31, 2);
    g.lineTo(31, 11);
    g.strokePath();
  });
}

export const BUBBLE_SIZE = 14;

/** A ring with one glint: air, not a dot of paint. Tinted at the use site. */
export function ensureBubbleTexture(scene: Phaser.Scene): string {
  return define(scene, REEL_TEX.bubble, BUBBLE_SIZE, BUBBLE_SIZE, (g) => {
    const c = BUBBLE_SIZE / 2;
    g.fillStyle(0xffffff, 0.12);
    g.fillCircle(c, c, c - 2);
    g.lineStyle(1.5, 0xffffff, 0.8);
    g.strokeCircle(c, c, c - 2);
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(c - 2, c - 2, 1.3);
  });
}

export const RAY_WIDTH = 96;
export const RAY_HEIGHT = 256;

/**
 * A shaft of moonlight, brightest where it enters at the top and gone by the
 * bottom, spreading slightly as it falls. Drawn as rows so both the fade and
 * the spread are continuous — a tapered polygon with one alpha reads as a
 * solid glass wedge stood in the water.
 */
export function ensureRayTexture(scene: Phaser.Scene): string {
  return define(scene, REEL_TEX.ray, RAY_WIDTH, RAY_HEIGHT, (g) => {
    const cx = RAY_WIDTH / 2;
    for (let y = 0; y < RAY_HEIGHT; y += 1) {
      const t = y / (RAY_HEIGHT - 1);
      const half = 22 + t * 22;
      const alpha = Math.pow(1 - t, 1.6) * 0.5;
      g.fillStyle(0xffffff, alpha);
      g.fillRect(cx - half, y, half * 2, 1);
    }
  });
}
