import Phaser from 'phaser';
import { PALETTE, shade } from './theme';
import { define } from './textures';
import { FISH_ATLAS, POND_ATLAS, fishFrames } from '../core/pondSprites';
import type { FishLook, FishWater } from '../core/pondSprites';
import fishSheetUrl from '../assets/sprites/fish.webp';
import fishAtlasUrl from '../assets/sprites/fish.json?url';
import pondSheetUrl from '../assets/sprites/pond.webp';
import pondAtlasUrl from '../assets/sprites/pond.json?url';

// Fish Catch's art, kept apart from the shared effects and the other two
// games. It is the largest single set in the project — a pond, its scenery
// and everything that surfaces out of it — and ui/textures.ts was already the
// biggest file here before it grew a world.

export const POND_TEX = {
  back: 'pond-back',
  lip: 'pond-lip',
  shimmer: 'pond-shimmer',
  ring: 'pond-ring',
} as const;

// As elsewhere, the art is drawn at exactly the size the game tests taps
// against, so a fish can never look bigger or smaller than it is catchable.
export const FISH_WIDTH = 76;
export const FISH_HEIGHT = 52;
export const TRASH_WIDTH = 44;
export const TRASH_HEIGHT = 56;
export const LILY_SIZE = 64;
export const REED_WIDTH = 96;
export const REED_HEIGHT = 150;
export const POND_WIDTH = 128;
export const POND_HEIGHT = 64;
/**
 * The canvas the hole is baked on, padded well past the hole itself.
 *
 * The hole stays POND_WIDTH x POND_HEIGHT; the margin is where its contact
 * shadow falls off. Drawn on a canvas the size of the hole, that shadow has
 * nowhere to go and degenerates into a hard step at the texture edge. Sprites
 * are displayed at this padded size, which moves no geometry: the hole is
 * still centred where it always was.
 */
export const POND_TEX_WIDTH = 168;
export const POND_TEX_HEIGHT = 104;

const FLICK_FPS = 9;

export function loadFishSprites(scene: Phaser.Scene): void {
  scene.load.atlas(FISH_ATLAS, fishSheetUrl, fishAtlasUrl);
}

export function loadPondSprites(scene: Phaser.Scene): void {
  loadFishSprites(scene);
  scene.load.atlas(POND_ATLAS, pondSheetUrl, pondAtlasUrl);
}

export function fishAnimation(scene: Phaser.Scene, look: FishLook, water: FishWater): string {
  const key = `fish-${look}-${water}`;
  if (!scene.anims.exists(key)) {
    scene.anims.create({
      key,
      frames: fishFrames(look, water).map((frame) => ({ key: FISH_ATLAS, frame })),
      frameRate: FLICK_FPS,
      yoyo: true,
      repeat: -1,
    });
  }
  return key;
}

/**
 * Two faint caustic rings, scaled and faded on a slow loop inside each hole.
 *
 * Baked on the same padded canvas as the hole halves so all three stack at
 * one display size, and so the scene's scale tween has a known basis.
 */
export function ensureShimmerTexture(scene: Phaser.Scene): string {
  return define(scene, POND_TEX.shimmer, POND_TEX_WIDTH, POND_TEX_HEIGHT, (g) => {
    const cx = POND_TEX_WIDTH / 2;
    const cy = POND_TEX_HEIGHT / 2;
    g.lineStyle(2.5, PALETTE.moon, 0.5);
    g.strokeEllipse(cx, cy, POND_WIDTH * 0.46, POND_HEIGHT * 0.34);
    g.lineStyle(1.5, PALETTE.moon, 0.34);
    g.strokeEllipse(cx, cy, POND_WIDTH * 0.24, POND_HEIGHT * 0.18);
  });
}

export const RING_SIZE = 64;

/**
 * An open ring. The splash used to be a filled glow scaled up, which the eye
 * reads as a flash rather than as water: the hole in the middle is what makes
 * it a ripple.
 *
 * Baked round, on purpose — flattening into perspective happens exactly once,
 * at each use site (FishScene.expandRing, pondBackdrop.surfaceRipple), so a
 * non-uniform scale is never applied on top of an already-flattened bake.
 */
export function ensureRingTexture(scene: Phaser.Scene): string {
  return define(scene, POND_TEX.ring, RING_SIZE, RING_SIZE, (g) => {
    const c = RING_SIZE / 2;
    g.lineStyle(5, 0xffffff, 0.85);
    g.strokeEllipse(c, c, RING_SIZE - 10, RING_SIZE - 10);
    g.lineStyle(2, 0xffffff, 0.3);
    g.strokeEllipse(c, c, RING_SIZE - 22, RING_SIZE - 22);
  });
}

/**
 * A hole in the pond, drawn in two halves that sandwich whatever comes out of
 * it: `back` is the opening, `lip` is the near rim in front.
 *
 * The lighting is the point. Looking down into a hole, the far wall is what
 * catches the moon and the near opening is what falls away into the dark — so
 * the texture is brightest just under its top rim and darkest at the bottom.
 * Drawn the other way round (a bright near lip, as this used to be) the eye
 * reads a raised lozenge instead of an opening, and twelve of them read as
 * twelve beans floating on the water.
 */
export function ensurePondTextures(scene: Phaser.Scene): void {
  const cx = POND_TEX_WIDTH / 2;
  const cy = POND_TEX_HEIGHT / 2;
  const rimW = 122;
  const rimH = 58;
  const holeW = 112;
  const holeH = 50;
  // The lit wet edge around the opening, and the brightest thing in the
  // texture. This is what carries the illusion: a hole is read from its edge
  // catching light, not from its inside being bright. An interior brighter
  // than the surface it is cut into is the shading of a dome, which is what
  // this used to be.
  const rimColor = shade(PALETTE.pond, -0.42);

  define(scene, POND_TEX.back, POND_TEX_WIDTH, POND_TEX_HEIGHT, (g) => {
    // Contact shadow. It needs the padding to exist at all: squeezed inside
    // the rim's own bounds the fourteen steps land on top of each other and
    // the falloff becomes a hard edge.
    for (let i = 14; i > 0; i -= 1) {
      g.fillStyle(0x000000, 0.035);
      g.fillEllipse(cx, cy + 3, rimW + i * 2.6, rimH + i * 2);
    }

    g.fillStyle(rimColor, 1);
    g.fillEllipse(cx, cy, rimW - 1.5, rimH - 1.5);

    // The opening. Darkest just under the top rim, where the rim itself cuts
    // the moon off, easing only slightly lighter toward the bottom where
    // light reaches the far wall. Every value stays below the water around
    // it, because that is what recessed means.
    const rx = holeW / 2;
    const ry = holeH / 2;
    const shadowed = Phaser.Display.Color.IntegerToColor(0x03101a);
    const farWall = Phaser.Display.Color.IntegerToColor(shade(PALETTE.pondRim, 0.12));
    for (let y = 0; y < POND_TEX_HEIGHT; y += 1) {
      const dy = (y + 0.5 - cy) / ry;
      if (Math.abs(dy) >= 1) {
        continue;
      }
      const half = rx * Math.sqrt(1 - dy * dy);
      const t = (dy + 1) / 2;
      const lit = Math.pow(t, 1.5);
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(shadowed, farWall, 100, Math.round(lit * 100));
      g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
      g.fillRect(cx - half, y, half * 2, 1);
    }

    // The rim's shadow thrown down the inside of the far wall — the single
    // strongest cue that this is an opening. Walked as segments along the
    // ellipse: g.arc draws a circle, so on a 112x50 opening it would cut
    // across the middle instead of hugging the edge.
    for (let pass = 0; pass < 4; pass += 1) {
      g.lineStyle(3, 0x000000, 0.15 - pass * 0.032);
      g.beginPath();
      for (let i = 0; i <= 30; i += 1) {
        const a = Math.PI + (i / 30) * Math.PI;
        const px = cx + Math.cos(a) * (rx - 1 - pass * 2);
        const py = cy + Math.sin(a) * (ry - 1 - pass * 1.1);
        if (i === 0) {
          g.moveTo(px, py);
        } else {
          g.lineTo(px, py);
        }
      }
      g.strokePath();
    }

    // One faint caustic low in the pool, where light that got in would land.
    g.lineStyle(1.5, PALETTE.moon, 0.05);
    g.strokeEllipse(cx, cy + ry * 0.34, holeW * 0.44, holeH * 0.3);
  });

  define(scene, POND_TEX.lip, POND_TEX_WIDTH, POND_TEX_HEIGHT, (g) => {
    // The near rim, in front of whatever surfaced. It starts on the same lit
    // wet edge as the rim behind it and darkens into the backdrop, so the
    // hole keeps one continuous outline and melts into the water at its foot.
    const near = Phaser.Display.Color.IntegerToColor(rimColor);
    const far = Phaser.Display.Color.IntegerToColor(shade(PALETTE.seaTop, -0.25));
    const halfH = rimH / 2;
    for (let y = Math.floor(cy); y < cy + halfH + 1; y += 1) {
      const dy = (y + 0.5 - cy) / halfH;
      if (Math.abs(dy) >= 1) {
        continue;
      }
      const half = (rimW / 2) * Math.sqrt(1 - dy * dy);
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(near, far, 100, Math.round(dy * 100));
      g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
      g.fillRect(cx - half, y, half * 2, 1);
    }

    // The waterline, as contiguous 1px columns whose alpha falls off toward
    // the ends. A single flat ellipse does not do that: at 41:1 it rasterises
    // to a bar with square ends, which is the very seam this replaced.
    const span = rimW * 0.94;
    const left = cx - span / 2;
    for (let x = 0; x < POND_TEX_WIDTH; x += 1) {
      const u = (x + 0.5 - left) / span;
      if (u < 0 || u > 1) {
        continue;
      }
      const fade = Math.sin(Math.PI * u);
      g.fillStyle(PALETTE.moon, 0.1 * Math.pow(fade, 1.2));
      g.fillRect(x, cy - 3.6, 1, 7.2);
      g.fillStyle(PALETTE.moon, 0.34 * Math.pow(fade, 1.6));
      g.fillRect(x, cy - 1.2, 1, 2.4);
    }
  });
}
