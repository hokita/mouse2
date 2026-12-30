import Phaser from 'phaser';
import { PALETTE, shade } from './theme';

// Tiling textures (grass, asphalt, lane dashes, kerbs, stars) are all
// power-of-two sized: TileSprite needs a POT texture to use hardware repeat
// under WebGL, and a non-POT one silently costs an extra canvas copy.

export const TEX = {
  glow: 'fx-glow',
  spark: 'fx-spark',
  starsNear: 'fx-stars-near',
  starsFar: 'fx-stars-far',
  topFade: 'fx-top-fade',
  sky: 'car-sky',
  sun: 'car-sun',
  hills: 'car-hills',
  clouds: 'car-clouds',
  boost: 'car-boost',
} as const;

export function gradientTexture(top: number, bottom: number): string {
  return `bg-${top.toString(16)}-${bottom.toString(16)}`;
}

type Draw = (g: Phaser.GameObjects.Graphics) => void;

/**
 * Draws `key` once and caches it. Textures live on the game-wide manager, so
 * re-entering a scene (or visiting a second one that wants the same art)
 * reuses whatever the first visit generated.
 */
export function define(scene: Phaser.Scene, key: string, width: number, height: number, draw: Draw): string {
  if (scene.textures.exists(key)) {
    return key;
  }
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g);
  g.generateTexture(key, width, height);
  g.destroy();
  return key;
}

export function fillPolygon(g: Phaser.GameObjects.Graphics, points: number[][], color: number, alpha = 1): void {
  g.fillStyle(color, alpha);
  g.fillPoints(
    points.map(([x, y]) => new Phaser.Geom.Point(x, y)),
    true
  );
}

// --- shared effects -------------------------------------------------------

/** Soft white blob, built from stacked circles. Tint it at the use site. */
export function ensureFxTextures(scene: Phaser.Scene): void {
  define(scene, TEX.glow, 64, 64, (g) => {
    const steps = 26;
    for (let i = steps; i > 0; i -= 1) {
      g.fillStyle(0xffffff, 0.05);
      g.fillCircle(32, 32, (i / steps) * 31);
    }
  });

  define(scene, TEX.spark, 12, 12, (g) => {
    g.fillStyle(0xffffff, 0.35);
    g.fillCircle(6, 6, 6);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(6, 6, 3);
  });

  // Opaque at the top, transparent at the bottom: stretched across the top of
  // a scene it gives obstacles somewhere to emerge from instead of popping in
  // at a hard screen edge. The falloff is curved rather than linear because a
  // straight ramp still has a kink in its slope where it hits zero, and the
  // eye picks that up as a hard line across the screen.
  define(scene, TEX.topFade, 4, 256, (g) => {
    for (let i = 0; i < 256; i += 1) {
      g.fillStyle(0x000000, Math.pow(1 - i / 255, 3));
      g.fillRect(0, i, 4, 1);
    }
  });
}

export function ensureGradient(scene: Phaser.Scene, top: number, bottom: number): string {
  const key = gradientTexture(top, bottom);
  const steps = 256;
  return define(scene, key, 4, steps, (g) => {
    const from = Phaser.Display.Color.IntegerToColor(top);
    const to = Phaser.Display.Color.IntegerToColor(bottom);
    for (let i = 0; i < steps; i += 1) {
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(from, to, steps - 1, i);
      g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
      g.fillRect(0, i, 4, 1);
    }
  });
}

export function ensureStarTextures(scene: Phaser.Scene): void {
  const layers = [
    { key: TEX.starsFar, count: 90, maxRadius: 1.1, brightness: 0.45 },
    { key: TEX.starsNear, count: 34, maxRadius: 1.9, brightness: 0.95 },
  ];

  for (const { key, count, maxRadius, brightness } of layers) {
    define(scene, key, 256, 256, (g) => {
      for (let i = 0; i < count; i += 1) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const r = 0.5 + Math.random() * maxRadius;
        const tint = Math.random() < 0.2 ? PALETTE.cyan : Math.random() < 0.2 ? PALETTE.violet : 0xffffff;
        g.fillStyle(tint, brightness * (0.4 + Math.random() * 0.6));
        g.fillCircle(x, y, r);
      }
    });
  }
}

// The road itself is not a texture any more: it is redrawn every frame in
// perspective by scenes/car/road.ts, which needs the markings to bunch up
// toward the horizon rather than repeat at a fixed pitch. What is left here is
// the scenery the road drives into.

export const SUN_SIZE = 200;

/**
 * The sky, as one tall gradient: indigo overhead through violet and a red
 * band into gold at the horizon. Four stops rather than two because a single
 * interpolation from indigo to gold passes through a muddy brown — the red
 * band in the middle is what makes it read as a sunset.
 */
export function ensureSkyTexture(scene: Phaser.Scene): string {
  const stops: [number, number][] = [
    [0, PALETTE.sunsetHigh],
    [0.42, PALETTE.sunsetMid],
    [0.74, PALETTE.sunsetWarm],
    [1, PALETTE.sunsetLow],
  ];

  return define(scene, TEX.sky, 4, 256, (g) => {
    for (let i = 0; i < 256; i += 1) {
      const t = i / 255;
      let next = 1;
      while (next < stops.length - 1 && stops[next][0] < t) {
        next += 1;
      }
      const [fromStop, fromColor] = stops[next - 1];
      const [toStop, toColor] = stops[next];
      const local = (t - fromStop) / (toStop - fromStop);
      const mixed = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.IntegerToColor(fromColor),
        Phaser.Display.Color.IntegerToColor(toColor),
        100,
        Math.round(local * 100)
      );
      g.fillStyle(Phaser.Display.Color.GetColor(mixed.r, mixed.g, mixed.b), 1);
      g.fillRect(0, i, 4, 1);
    }
  });
}

/**
 * The sun, sitting on the vanishing point: a disc that pales from gold at the
 * top to red at the bottom, sliced by gaps that widen as they go down.
 *
 * The gaps are drawn as absence rather than as bars of sky — the sky behind it
 * is a gradient, so painted-on bars would only match at one height and show as
 * a seam everywhere else.
 */
export function ensureSunTexture(scene: Phaser.Scene): string {
  return define(scene, TEX.sun, SUN_SIZE, SUN_SIZE, (g) => {
    const radius = SUN_SIZE / 2;

    // Walk down from a fifth of the way in, laying out the gaps: each bar of
    // sun is thinner than the one above it and each gap is wider, which is
    // what makes the disc look like it is sinking rather than stencilled. The
    // walk starts high because only the part above the horizon is ever seen.
    const gaps: [number, number][] = [];
    let cursor = SUN_SIZE * 0.2;
    let bar = SUN_SIZE * 0.11;
    let gap = SUN_SIZE * 0.021;
    while (cursor < SUN_SIZE) {
      cursor += bar;
      gaps.push([cursor, cursor + gap]);
      cursor += gap;
      bar = Math.max(SUN_SIZE * 0.03, bar * 0.78);
      gap *= 1.24;
    }

    const from = Phaser.Display.Color.IntegerToColor(PALETTE.sunCore);
    const to = Phaser.Display.Color.IntegerToColor(PALETTE.sunEdge);

    for (let y = 0; y < SUN_SIZE; y += 1) {
      if (gaps.some(([top, bottom]) => y >= top && y < bottom)) {
        continue;
      }
      const dy = y + 0.5 - radius;
      const half = Math.sqrt(Math.max(0, radius * radius - dy * dy));
      if (half <= 0) {
        continue;
      }
      const mixed = Phaser.Display.Color.Interpolate.ColorWithColor(from, to, SUN_SIZE - 1, y);
      g.fillStyle(Phaser.Display.Color.GetColor(mixed.r, mixed.g, mixed.b), 1);
      g.fillRect(radius - half, y, half * 2, 1);
    }
  });
}

/**
 * A ridge line, drawn white so the two copies of it that stand between the
 * road and the sun can be tinted to their own distances. Built from three
 * sine waves at different rates: one hump would read as a single hill, and
 * three beating against each other read as a range.
 */
export function ensureHillsTexture(scene: Phaser.Scene): string {
  const width = 512;
  const height = 96;

  return define(scene, TEX.hills, width, height, (g) => {
    g.fillStyle(0xffffff, 1);
    for (let x = 0; x < width; x += 1) {
      // A whole number of cycles across the texture, so two copies of it side
      // by side still meet at the same height.
      const t = (x / width) * Math.PI * 2;
      const ridge =
        height * 0.52 + Math.sin(t) * 17 + Math.sin(t * 3 + 1.1) * 9 + Math.sin(t * 6 + 0.4) * 4;
      g.fillRect(x, height - ridge, 1, ridge);
    }
  });
}

/**
 * Cloud bars for the upper sky, white to be tinted warm where they are used.
 * Anything crossing an edge is drawn again a texture-width away so the strip
 * still tiles once it is scrolling.
 */
export function ensureCloudTexture(scene: Phaser.Scene): string {
  const width = 256;
  const height = 128;

  return define(scene, TEX.clouds, width, height, (g) => {
    const bars = [
      { x: 40, y: 26, w: 78, h: 9 },
      { x: 150, y: 52, w: 96, h: 11 },
      { x: 18, y: 86, w: 62, h: 8 },
      { x: 210, y: 104, w: 84, h: 10 },
      { x: 112, y: 12, w: 52, h: 7 },
    ];

    for (const bar of bars) {
      for (const offset of [0, -width, width]) {
        // Three nested ellipses: a flat-bottomed smear, softest at the edges.
        for (let layer = 0; layer < 3; layer += 1) {
          const shrink = layer * 0.22;
          g.fillStyle(0xffffff, 0.3);
          g.fillEllipse(bar.x + offset, bar.y, bar.w * (1 - shrink), bar.h * (1 - shrink * 0.4));
        }
      }
    }
  });
}

export const BOOST_SIZE = 40;

/**
 * The speed pickup: a mint disc with a double chevron pointing up the road.
 *
 * Mint is reserved for this — no traffic car wears it (see TRAFFIC_COLORS) —
 * because a pickup you mistake for a car at 700 px/s is a pickup you swerve
 * away from. The chevrons say "faster" without a word of text, and the disc
 * is less than half a car wide so it never reads as one.
 */
export function ensureBoostTexture(scene: Phaser.Scene): string {
  return define(scene, TEX.boost, BOOST_SIZE, BOOST_SIZE, (g) => {
    const mid = BOOST_SIZE / 2;

    g.fillStyle(shade(PALETTE.mint, -0.45), 1);
    g.fillCircle(mid, mid, mid - 1);
    g.fillStyle(PALETTE.mint, 1);
    g.fillCircle(mid, mid, mid - 4);
    // Lit from overhead, like everything else in the project.
    g.fillStyle(0xffffff, 0.22);
    g.fillCircle(mid, mid - 5, mid - 8);

    const chevron = (top: number): number[][] => [
      [9, top + 10],
      [mid, top],
      [31, top + 10],
      [31, top + 15],
      [mid, top + 5],
      [9, top + 15],
    ];
    fillPolygon(g, chevron(8), 0x0d2b1e, 0.9);
    fillPolygon(g, chevron(17), 0x0d2b1e, 0.9);
  });
}
