import { Color } from 'three';
import type { MeshStandardMaterial } from 'three';

export function crystalTinter(materials: readonly MeshStandardMaterial[]): (color: number) => void {
  const authored = materials.map((material) => ({ material, glow: material.emissive.clone() }));
  const tint = new Color();
  return (color) => {
    tint.setHex(color);
    for (const { material, glow } of authored) {
      material.color.copy(tint);
      material.emissive.copy(glow).multiply(tint);
    }
  };
}
