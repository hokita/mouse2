import {
  NeutralToneMapping,
  Box3,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  Object3D,
  OrthographicCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import type { Texture } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const CAMERA_ELEVATION = (62 * Math.PI) / 180;
const CAMERA_DISTANCE = 10;

export interface Box {
  width: number;
  height: number;
}

export function createRenderer(): WebGLRenderer {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  return renderer;
}

export function roomEnvironment(renderer: WebGLRenderer): Texture {
  const generator = new PMREMGenerator(renderer);
  const texture = generator.fromScene(new RoomEnvironment(), 0.04).texture;
  generator.dispose();
  return texture;
}

export function createStage(environment: Texture, model: Object3D): Scene {
  const scene = new Scene();
  scene.environment = environment;
  scene.environmentIntensity = 0.35;
  scene.add(new HemisphereLight(0xcff6ff, 0x1c1b45, 0.3));
  const key = new DirectionalLight(0xfff4e6, 2.8);
  key.position.set(-5, 3, 2);
  const rim = new DirectionalLight(0x9d7bff, 3.0);
  rim.position.set(4, 1.5, -5);
  const coolRim = new DirectionalLight(0x7fe8ff, 2.2);
  coolRim.position.set(-4, 1.5, -5);
  scene.add(key, rim, coolRim, model);
  return scene;
}

export function createCamera(): OrthographicCamera {
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 40);
  camera.position.set(0, Math.sin(CAMERA_ELEVATION), Math.cos(CAMERA_ELEVATION)).multiplyScalar(CAMERA_DISTANCE);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  return camera;
}

function projectedBounds(camera: OrthographicCamera, object: Object3D, into: Box3): Box3 {
  object.updateMatrixWorld(true);
  const point = new Vector3();
  object.traverse((node) => {
    if (!(node instanceof Mesh)) {
      return;
    }
    const positions = node.geometry.getAttribute('position');
    for (let i = 0; i < positions.count; i += 1) {
      point.fromBufferAttribute(positions, i).applyMatrix4(node.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      into.expandByPoint(point);
    }
  });
  return into;
}

export function frameToBox(camera: OrthographicCamera, poses: Iterable<Object3D>, box: Box, margin: number): void {
  const bounds = new Box3();
  for (const pose of poses) {
    projectedBounds(camera, pose, bounds);
  }
  const centre = bounds.getCenter(new Vector3());
  const size = bounds.getSize(new Vector3());
  const unitsPerBox = Math.max(size.x / box.width, size.y / box.height) * margin;
  const halfWidth = (box.width * unitsPerBox) / 2;
  const halfHeight = (box.height * unitsPerBox) / 2;
  camera.left = centre.x - halfWidth;
  camera.right = centre.x + halfWidth;
  camera.top = centre.y + halfHeight;
  camera.bottom = centre.y - halfHeight;
  camera.updateProjectionMatrix();
}
