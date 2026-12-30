const GLB_MAGIC = 0x46546c67;
const JSON_CHUNK = 0x4e4f534a;
const HEADER_BYTES = 12;
const TRIANGLES_MODE = 4;

export interface GlbSummary {
  bytes: number;
  triangles: number;
  animations: string[];
  nodes: string[];
  materials: number;
  images: number;
  textures: number;
  vertexColored: boolean;
  materialExtensions: string[];
}

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function records(json: Json, key: string): Json[] {
  const value = json[key];
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function integer(json: Json, key: string): number | undefined {
  const value = json[key];
  return typeof value === 'number' && Number.isInteger(value) ? value : undefined;
}

function name(json: Json): string {
  return typeof json.name === 'string' ? json.name : '';
}

function readJsonChunk(buffer: ArrayBuffer): Json {
  const view = new DataView(buffer);
  if (buffer.byteLength < HEADER_BYTES + 8 || view.getUint32(0, true) !== GLB_MAGIC) {
    throw new Error('not a GLB file');
  }
  const length = view.getUint32(HEADER_BYTES, true);
  if (view.getUint32(HEADER_BYTES + 4, true) !== JSON_CHUNK) {
    throw new Error('GLB has no JSON chunk');
  }
  const text = new TextDecoder().decode(new Uint8Array(buffer, HEADER_BYTES + 8, length));
  const json: unknown = JSON.parse(text);
  if (!isRecord(json)) {
    throw new Error('GLB JSON chunk is not an object');
  }
  return json;
}

function accessorCount(accessors: Json[], index: number): number {
  const count = accessors[index] && integer(accessors[index], 'count');
  if (count === undefined) {
    throw new Error(`GLB references missing accessor ${index}`);
  }
  return count;
}

function primitiveTriangles(primitive: Json, accessors: Json[]): number {
  if ((integer(primitive, 'mode') ?? TRIANGLES_MODE) !== TRIANGLES_MODE) {
    return 0;
  }
  const indices = integer(primitive, 'indices');
  const attributes = isRecord(primitive.attributes) ? primitive.attributes : {};
  const position = integer(attributes, 'POSITION');
  const source = indices ?? position;
  return source === undefined ? 0 : Math.floor(accessorCount(accessors, source) / 3);
}

function hasVertexColors(primitive: Json): boolean {
  return isRecord(primitive.attributes) && integer(primitive.attributes, 'COLOR_0') !== undefined;
}

function extensionNames(material: Json): string[] {
  return isRecord(material.extensions) ? Object.keys(material.extensions) : [];
}

export function summarizeGlb(buffer: ArrayBuffer): GlbSummary {
  const json = readJsonChunk(buffer);
  const accessors = records(json, 'accessors');
  const meshTriangles = records(json, 'meshes').map((mesh) =>
    records(mesh, 'primitives').reduce((sum, primitive) => sum + primitiveTriangles(primitive, accessors), 0)
  );
  const primitives = records(json, 'meshes').flatMap((mesh) => records(mesh, 'primitives'));
  const materials = records(json, 'materials');
  const nodes = records(json, 'nodes');
  const triangles = nodes.reduce((sum, node) => {
    const mesh = integer(node, 'mesh');
    return mesh === undefined ? sum : sum + (meshTriangles[mesh] ?? 0);
  }, 0);

  return {
    bytes: buffer.byteLength,
    triangles,
    animations: records(json, 'animations').map(name),
    nodes: nodes.map(name),
    materials: materials.length,
    images: records(json, 'images').length,
    textures: records(json, 'textures').length,
    vertexColored: primitives.some(hasVertexColors),
    materialExtensions: [...new Set(materials.flatMap(extensionNames))],
  };
}
