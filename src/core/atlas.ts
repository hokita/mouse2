export interface AtlasFrame {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AtlasSummary {
  image: string;
  width: number;
  height: number;
  frames: Record<string, AtlasFrame>;
}

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pixels(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function readFrame(name: string, value: unknown): AtlasFrame {
  const rect = isRecord(value) ? value.frame : undefined;
  if (!isRecord(value) || value.rotated !== false || !isRecord(rect)) {
    throw new Error(`frame ${name} is not an unrotated rectangle`);
  }
  const { x, y, w, h } = rect;
  if (!pixels(x) || !pixels(y) || !pixels(w) || !pixels(h)) {
    throw new Error(`frame ${name} is not in whole pixels`);
  }
  return { x, y, w, h };
}

export function parseAtlas(json: unknown): AtlasSummary {
  const meta = isRecord(json) ? json.meta : undefined;
  const size = isRecord(meta) ? meta.size : undefined;
  if (!isRecord(json) || !isRecord(meta) || !isRecord(size) || typeof meta.image !== 'string') {
    throw new Error('atlas meta is missing its image or size');
  }
  if (!pixels(size.w) || !pixels(size.h) || !isRecord(json.frames)) {
    throw new Error('atlas meta size or frames are malformed');
  }
  const frames = Object.fromEntries(
    Object.entries(json.frames).map(([name, value]) => [name, readFrame(name, value)])
  );
  return { image: meta.image, width: size.w, height: size.h, frames };
}

function overlaps(a: AtlasFrame, b: AtlasFrame): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

export function atlasProblems(atlas: AtlasSummary): string[] {
  const entries = Object.entries(atlas.frames);
  const outside = entries
    .filter(([, f]) => f.x + f.w > atlas.width || f.y + f.h > atlas.height)
    .map(([name]) => `${name} runs past the sheet edge`);
  const overlapping = entries.flatMap(([name, frame], i) =>
    entries.slice(i + 1).filter(([, other]) => overlaps(frame, other)).map(([otherName]) => `${name} overlaps ${otherName}`)
  );
  return [...outside, ...overlapping];
}
