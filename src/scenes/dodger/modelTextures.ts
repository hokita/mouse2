import Phaser from 'phaser';
import { BOSS_HEIGHT, BOSS_WIDTH } from '../../core/boss';
import { SHARD_HEIGHT, SHARD_WIDTH, SHIP_SIZE } from '../../core/field';
import { retryingLoader } from '../../core/retryingLoader';
import { SPIN_FRAMES, spinCell } from '../../core/spinSheet';
import type { DodgerModels, ModelBoxes } from './dodgerModels';
import { HAZARD_COLORS, TANK_COLOR } from './hazards';

const SHIP_MARGIN = 1.4;

export const SHIP_DISPLAY_SIZE = SHIP_SIZE * SHIP_MARGIN;

export const MODEL_TEX = { ship: 'dodger-ship-model', boss: 'dodger-boss-model' } as const;

const BOXES: ModelBoxes = {
  ship: { width: SHIP_SIZE, height: SHIP_SIZE },
  shipTexturePx: 160,
  shipMargin: SHIP_MARGIN,
  shard: { width: SHARD_WIDTH, height: SHARD_HEIGHT },
  shardScale: 4,
  boss: { width: BOSS_WIDTH, height: BOSS_HEIGHT },
  bossScale: 3,
};

const loadModels = retryingLoader(async () => {
  const { loadDodgerModels } = await import('./dodgerModels');
  return loadDodgerModels(BOXES, [...HAZARD_COLORS, TANK_COLOR]);
});

export function shardSheetKey(color: number): string {
  return `dodger-shard-model-${color.toString(16)}`;
}

export interface ShipModel {
  tick(roll: number, deltaMs: number): void;
  playHit(): void;
}

const BASE_FRAME = '__BASE';

function addTexture(textures: Phaser.Textures.TextureManager, key: string, canvas: HTMLCanvasElement) {
  if (textures.exists(key)) {
    return textures.get(key);
  }
  const texture = textures.create(key, canvas, canvas.width, canvas.height);
  texture?.add(BASE_FRAME, 0, 0, 0, canvas.width, canvas.height);
  return texture;
}

function installShardSheet(textures: Phaser.Textures.TextureManager, color: number, sheet: HTMLCanvasElement): void {
  const key = shardSheetKey(color);
  if (textures.exists(key)) {
    return;
  }
  const texture = addTexture(textures, key, sheet);
  const cellWidth = SHARD_WIDTH * BOXES.shardScale;
  const cellHeight = SHARD_HEIGHT * BOXES.shardScale;
  for (let frame = 0; frame < SPIN_FRAMES; frame += 1) {
    const { column, row } = spinCell(frame);
    texture?.add(frame, 0, column * cellWidth, row * cellHeight, cellWidth, cellHeight);
  }
}

function install(scene: Phaser.Scene, models: DodgerModels): ShipModel {
  const textures = scene.textures;
  const ship = addTexture(textures, MODEL_TEX.ship, models.ship.canvas);
  addTexture(textures, MODEL_TEX.boss, models.boss);
  for (const [color, sheet] of models.shardSheets) {
    installShardSheet(textures, color, sheet);
  }
  return {
    tick(roll, deltaMs) {
      models.ship.render(roll, deltaMs);
      ship?.source[0]?.update();
    },
    playHit() {
      models.ship.playHit();
    },
  };
}

export async function prepareDodgerModels(scene: Phaser.Scene): Promise<ShipModel> {
  return install(scene, await loadModels());
}
