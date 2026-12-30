import { describe, expect, it } from 'vitest';
import { summarizeGlb } from '../glb';

const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;

function padded(bytes: Uint8Array, fill: number): Uint8Array {
  const length = Math.ceil(bytes.length / 4) * 4;
  const out = new Uint8Array(length).fill(fill);
  out.set(bytes);
  return out;
}

function glb(json: object, magic = 0x46546c67): ArrayBuffer {
  const body = padded(new TextEncoder().encode(JSON.stringify(json)), 0x20);
  const bin = new Uint8Array(8);
  const total = 12 + 8 + body.length + 8 + bin.length;
  const view = new DataView(new ArrayBuffer(total));
  view.setUint32(0, magic, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, total, true);
  view.setUint32(12, body.length, true);
  view.setUint32(16, JSON_CHUNK, true);
  new Uint8Array(view.buffer).set(body, 20);
  view.setUint32(20 + body.length, bin.length, true);
  view.setUint32(24 + body.length, BIN_CHUNK, true);
  return view.buffer;
}

const triangleMesh = {
  accessors: [{ count: 9 }, { count: 4 }, { count: 6 }],
  meshes: [{ primitives: [{ attributes: { POSITION: 1 }, indices: 0 }] }, { primitives: [{ attributes: { POSITION: 2 } }] }],
};

describe('summarizeGlb', () => {
  it('counts indexed and non-indexed triangles once per node that uses the mesh', () => {
    const summary = summarizeGlb(
      glb({ ...triangleMesh, nodes: [{ name: 'A', mesh: 0 }, { name: 'B', mesh: 1 }, { name: 'C', mesh: 0 }, { name: 'Bone' }] })
    );
    expect(summary.triangles).toBe(3 + 2 + 3);
    expect(summary.nodes).toEqual(['A', 'B', 'C', 'Bone']);
  });

  it('skips primitives that are not triangle lists', () => {
    const summary = summarizeGlb(
      glb({
        accessors: [{ count: 12 }],
        meshes: [{ primitives: [{ attributes: { POSITION: 0 }, mode: 1 }] }],
        nodes: [{ mesh: 0 }],
      })
    );
    expect(summary.triangles).toBe(0);
  });

  it('lists animation names and counts materials, images and textures', () => {
    const summary = summarizeGlb(
      glb({
        animations: [{ name: 'Idle' }, { name: 'Hit' }],
        materials: [{}, {}, {}],
        images: [{}],
        textures: [{}, {}],
      })
    );
    expect(summary.animations).toEqual(['Idle', 'Hit']);
    expect(summary.materials).toBe(3);
    expect(summary.images).toBe(1);
    expect(summary.textures).toBe(2);
  });

  it('says whether any primitive carries vertex colours', () => {
    expect(summarizeGlb(glb(triangleMesh)).vertexColored).toBe(false);
    const colored = {
      accessors: [{ count: 3 }, { count: 3 }],
      meshes: [{ primitives: [{ attributes: { POSITION: 0, COLOR_0: 1 } }] }],
    };
    expect(summarizeGlb(glb(colored)).vertexColored).toBe(true);
  });

  it('lists the material extensions in use', () => {
    const materials = [{ name: 'Plain' }, { name: 'Gem', extensions: { KHR_materials_clearcoat: { clearcoatFactor: 1 } } }];
    expect(summarizeGlb(glb({ ...triangleMesh, materials })).materialExtensions).toEqual(['KHR_materials_clearcoat']);
  });

  it('reports the byte length of the file', () => {
    const buffer = glb({});
    expect(summarizeGlb(buffer).bytes).toBe(buffer.byteLength);
  });

  it('rejects a file without the glTF magic', () => {
    expect(() => summarizeGlb(glb({}, 0x12345678))).toThrow('not a GLB');
  });

  it('rejects an accessor index that does not exist', () => {
    expect(() =>
      summarizeGlb(glb({ accessors: [], meshes: [{ primitives: [{ attributes: { POSITION: 3 } }] }], nodes: [{ mesh: 0 }] }))
    ).toThrow('accessor 3');
  });
});
