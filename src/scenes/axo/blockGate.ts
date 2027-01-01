import Phaser from 'phaser';
import type { Point } from '../../core/axo/point';
import type { BlocksLock } from '../../core/axo/trek';
import { addProp, addTrek } from './axoArt';
import { WORLD_DEPTH } from './pondWorld';

const SOCKET_STEP = 22;
const VISIBLE_INSET = 18;
const SOCKET_SCALE = 0.13;
const PEARL_FILL_SCALE = 0.16;
const ICON_SCALE = { pad: 0.2, lamp: 0.22 } as const;
const SLIDE_PX = 90;
const SLIDE_MS = 700;

type BlockPart = { kind: 'pearls' } | { kind: 'pad'; index: number } | { kind: 'lamp'; index: number };

export interface BlockGate {
  socket(index: number): Point;
  fill(index: number): void;
  light(part: BlockPart): void;
  clear(part: BlockPart): boolean;
}

interface Block {
  part: BlockPart;
  stone: Phaser.GameObjects.Image;
  marks: Phaser.GameObjects.Image[];
  cleared: boolean;
}

const samePart = (a: BlockPart, b: BlockPart): boolean => a.kind === b.kind && (a.kind === 'pearls' || (b.kind !== 'pearls' && a.index === b.index));

export function createBlockGate(scene: Phaser.Scene, lock: BlocksLock): BlockGate {
  const { gap } = lock;
  const parts: BlockPart[] = [
    { kind: 'pearls' },
    ...lock.pads.map((_, index): BlockPart => ({ kind: 'pad', index })),
    ...lock.lamps.map((_, index): BlockPart => ({ kind: 'lamp', index })),
  ];
  const height = (gap.bottom - gap.top) / parts.length;
  const centreY = (index: number): number => gap.top + height * (index + 0.5);
  const pearls = lock.finds.length;
  const step = Math.min(SOCKET_STEP, height / (pearls + 0.5));
  const socket = (index: number): Point => ({ x: gap.x - VISIBLE_INSET, y: centreY(0) + (index - (pearls - 1) / 2) * step });
  const blocks: Block[] = parts.map((part, index) => {
    const stone = addTrek(scene, 'gateBlock', gap.x, centreY(index)).setDepth(WORLD_DEPTH.locks);
    stone.setScale(height / stone.height);
    const marks =
      part.kind === 'pearls'
        ? Array.from({ length: pearls }, (_, i) => addProp(scene, 'shell', socket(i).x, socket(i).y).setScale(SOCKET_SCALE).setDepth(WORLD_DEPTH.locks + 0.1))
        : [addTrek(scene, part.kind === 'pad' ? 'pad' : 'lampDim', gap.x - VISIBLE_INSET, centreY(index)).setScale(ICON_SCALE[part.kind]).setDepth(WORLD_DEPTH.locks + 0.1)];
    return { part, stone, marks, cleared: false };
  });
  const blockOf = (part: BlockPart): Block => blocks.find((b) => samePart(b.part, part)) ?? blocks[0];
  return {
    socket,
    fill(index: number): void {
      const at = socket(index);
      const pearl = addProp(scene, 'pearl', at.x, at.y).setScale(0).setDepth(WORLD_DEPTH.locks + 0.2);
      blocks[0].marks.push(pearl);
      scene.tweens.add({ targets: pearl, scale: PEARL_FILL_SCALE, duration: 240, ease: 'Back.easeOut' });
    },
    light(part: BlockPart): void {
      if (part.kind === 'pearls') {
        return;
      }
      const [icon] = blockOf(part).marks;
      icon.setFrame(part.kind === 'pad' ? 'padLit' : 'lampLit');
      scene.tweens.add({ targets: icon, scale: icon.scale * 1.25, duration: 200, yoyo: true });
    },
    clear(part: BlockPart): boolean {
      const block = blockOf(part);
      if (block.cleared) {
        return false;
      }
      block.cleared = true;
      scene.tweens.add({ targets: [block.stone, ...block.marks], x: `+=${SLIDE_PX}`, alpha: 0, duration: SLIDE_MS, delay: 250, ease: 'Sine.easeIn' });
      return true;
    },
  };
}
