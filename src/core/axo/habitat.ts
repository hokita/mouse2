import { AREA_COUNT } from './trek';
import type { DecorKind } from './trek';

interface Habitat {
  tint: number;
  plant: DecorKind;
  sceneryTint: number;
}

const HABITATS: readonly Habitat[] = [
  { tint: 0xc5f5ed, plant: 'weed', sceneryTint: 0x8cc3b1 },
  { tint: 0xa9d9b9, plant: 'weedTall', sceneryTint: 0x76ac91 },
  { tint: 0xffdfb5, plant: 'shell', sceneryTint: 0xe4b793 },
  { tint: 0xaebde9, plant: 'stone', sceneryTint: 0x8b99c6 },
  { tint: 0xd2f1dc, plant: 'shell', sceneryTint: 0xa9d4c0 },
];

export function habitatAt(area: number): Habitat {
  const safe = Math.max(0, Math.min(AREA_COUNT - 1, Math.floor(area)));
  return HABITATS[Math.floor(safe / 4)];
}
