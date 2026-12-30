import { AnimationClip, AnimationMixer, Color, LoopOnce, Mesh, MeshStandardMaterial } from 'three';
import type { AnimationAction, Object3D, OrthographicCamera, Scene, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import shipUrl from '../../assets/models/ship.glb?url';
import shardUrl from '../../assets/models/shard.glb?url';
import bossUrl from '../../assets/models/boss.glb?url';
import { SPIN_COLUMNS, SPIN_FRAMES, spinCell } from '../../core/spinSheet';
import { SHIP_CLIPS } from './modelSpec';
import { createCamera, createRenderer, createStage, frameToBox, roomEnvironment } from './stage';
import type { Box } from './stage';

export interface ShipView {
  readonly canvas: HTMLCanvasElement;
  render(roll: number, deltaMs: number): void;
  playHit(): void;
}

export interface DodgerModels {
  ship: ShipView;
  shardSheets: ReadonlyMap<number, HTMLCanvasElement>;
  boss: HTMLCanvasElement;
}

export interface ModelBoxes {
  ship: Box;
  shipTexturePx: number;
  shipMargin: number;
  shard: Box;
  shardScale: number;
  boss: Box;
  bossScale: number;
}

const CRYSTAL_MATERIAL = 'Crystal';

function clip(gltf: GLTF, name: string): AnimationClip {
  const found = AnimationClip.findByName(gltf.animations, name);
  if (!found) {
    throw new Error(`ship.glb has no ${name} clip`);
  }
  return found;
}

function named(root: Object3D, name: string): Object3D {
  const found = root.getObjectByName(name);
  if (!found) {
    throw new Error(`model has no ${name} node`);
  }
  return found;
}

function setSpin(object: Object3D, frame: number): Object3D {
  object.rotation.z = (frame / SPIN_FRAMES) * Math.PI * 2;
  object.updateMatrixWorld(true);
  return object;
}

function* spinPoses(object: Object3D): Generator<Object3D> {
  for (let frame = 0; frame < SPIN_FRAMES; frame += 1) {
    yield setSpin(object, frame);
  }
}

function snapshot(renderer: WebGLRenderer, scene: Scene, camera: OrthographicCamera): HTMLCanvasElement {
  renderer.render(scene, camera);
  const out = document.createElement('canvas');
  out.width = renderer.domElement.width;
  out.height = renderer.domElement.height;
  out.getContext('2d')?.drawImage(renderer.domElement, 0, 0);
  return out;
}

function crystalMaterials(root: Object3D): MeshStandardMaterial[] {
  const found: MeshStandardMaterial[] = [];
  root.traverse((node) => {
    if (node instanceof Mesh && node.material instanceof MeshStandardMaterial && node.material.name === CRYSTAL_MATERIAL) {
      found.push(node.material);
    }
  });
  return found;
}

function bakeShardSheet(renderer: WebGLRenderer, scene: Scene, model: Object3D, boxes: ModelBoxes, color: number) {
  const tint = new Color(color);
  for (const material of crystalMaterials(model)) {
    material.color.copy(tint);
    material.emissive.copy(tint);
  }
  const camera = createCamera();
  frameToBox(camera, spinPoses(model), boxes.shard, 1);
  const cellWidth = boxes.shard.width * boxes.shardScale;
  const cellHeight = boxes.shard.height * boxes.shardScale;
  const sheet = document.createElement('canvas');
  sheet.width = cellWidth * SPIN_COLUMNS;
  sheet.height = cellHeight * (SPIN_FRAMES / SPIN_COLUMNS);
  const context = sheet.getContext('2d');
  renderer.setSize(cellWidth, cellHeight, false);
  for (let frame = 0; frame < SPIN_FRAMES; frame += 1) {
    setSpin(model, frame);
    renderer.render(scene, camera);
    const { column, row } = spinCell(frame);
    context?.drawImage(renderer.domElement, column * cellWidth, row * cellHeight);
  }
  setSpin(model, 0);
  return sheet;
}

function createShipView(renderer: WebGLRenderer, scene: Scene, gltf: GLTF, boxes: ModelBoxes): ShipView {
  const camera = createCamera();
  frameToBox(camera, [named(gltf.scene, 'Hull')], boxes.ship, boxes.shipMargin);
  const mixer = new AnimationMixer(gltf.scene);
  const idle: AnimationAction = mixer.clipAction(clip(gltf, SHIP_CLIPS.idle)).play();
  const hit: AnimationAction = mixer.clipAction(clip(gltf, SHIP_CLIPS.hit)).setLoop(LoopOnce, 1);
  mixer.addEventListener('finished', () => idle.setEffectiveWeight(1));
  return {
    canvas: renderer.domElement,
    render(roll, deltaMs) {
      gltf.scene.rotation.z = -roll;
      mixer.update(deltaMs / 1000);
      renderer.render(scene, camera);
    },
    playHit() {
      idle.setEffectiveWeight(0);
      hit.reset().play();
    },
  };
}

export async function loadDodgerModels(boxes: ModelBoxes, shardColors: readonly number[]): Promise<DodgerModels> {
  const loader = new GLTFLoader();
  const [shipGltf, shard, boss] = await Promise.all([shipUrl, shardUrl, bossUrl].map((url) => loader.loadAsync(url)));
  const renderer = createRenderer();
  const environment = roomEnvironment(renderer);

  const bossCamera = createCamera();
  frameToBox(bossCamera, [boss.scene], boxes.boss, 1);
  renderer.setSize(boxes.boss.width * boxes.bossScale, boxes.boss.height * boxes.bossScale, false);
  const bossCanvas = snapshot(renderer, createStage(environment, boss.scene), bossCamera);

  const shardScene = createStage(environment, shard.scene);
  const shardSheets = new Map(
    shardColors.map((color) => [color, bakeShardSheet(renderer, shardScene, shard.scene, boxes, color)] as const)
  );

  renderer.setSize(boxes.shipTexturePx, boxes.shipTexturePx, false);
  const ship = createShipView(renderer, createStage(environment, shipGltf.scene), shipGltf, boxes);
  return { ship, boss: bossCanvas, shardSheets };
}
