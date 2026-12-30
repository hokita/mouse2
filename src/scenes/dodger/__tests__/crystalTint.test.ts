import { Color, MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import { crystalTinter } from '../crystalTint';

function authoredCrystal(): MeshStandardMaterial {
  return new MeshStandardMaterial({ color: 0xffffff, emissive: new Color(0.12, 0.12, 0.12) });
}

describe('crystalTinter', () => {
  it('paints the base colour with the tint', () => {
    const material = authoredCrystal();
    crystalTinter([material])(0xb48cff);
    expect(material.color.getHex()).toBe(0xb48cff);
  });

  it('keeps the glow at the strength the model was authored with', () => {
    const material = authoredCrystal();
    const tint = new Color(0xb48cff);
    crystalTinter([material])(0xb48cff);
    expect(material.emissive.r).toBeCloseTo(tint.r * 0.12);
    expect(material.emissive.g).toBeCloseTo(tint.g * 0.12);
    expect(material.emissive.b).toBeCloseTo(tint.b * 0.12);
  });

  it('starts from the authored glow on every tint, not from the previous tint', () => {
    const material = authoredCrystal();
    const tint = crystalTinter([material]);
    tint(0xff0000);
    tint(0x00ff00);
    expect(material.emissive.r).toBeCloseTo(0);
    expect(material.emissive.g).toBeCloseTo(0.12);
  });
});
