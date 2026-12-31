import { HEIGHT } from '../gameConfig';

export const TITLE_Y = 170;
export const EYEBROW_Y = TITLE_Y - 52;
export const TAGLINE_Y = TITLE_Y + 74;
export const FOOTER_Y = HEIGHT - 74;
export const MAX_CARD_HEIGHT = 90;
export const MIN_CARD_HEIGHT = 72;
export const CARD_GAP = 12;
const CLEARANCE = 24;

export interface CardLayout {
  height: number;
  centres: number[];
}

export function cardLayout(count: number): CardLayout {
  const top = TAGLINE_Y + CLEARANCE;
  const room = FOOTER_Y - CLEARANCE - top;
  const height = Math.min(MAX_CARD_HEIGHT, (room - CARD_GAP * (count - 1)) / count);
  const centres = Array.from({ length: count }, (_, i) => top + height / 2 + i * (height + CARD_GAP));
  return { height, centres };
}
