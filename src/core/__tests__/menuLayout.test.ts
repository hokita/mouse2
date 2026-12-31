import { describe, expect, it } from 'vitest';
import { CARD_GAP, FOOTER_Y, MAX_CARD_HEIGHT, MIN_CARD_HEIGHT, TAGLINE_Y, cardLayout } from '../menuLayout';

describe.each([5, 6])('cardLayout for %i games', (count) => {
  const { height, centres } = cardLayout(count);
  const tops = centres.map((y) => y - height / 2);
  const bottoms = centres.map((y) => y + height / 2);

  it('places one card per game', () => {
    expect(centres).toHaveLength(count);
  });

  it('starts the first card below the tagline', () => {
    expect(tops[0]).toBeGreaterThan(TAGLINE_Y + 16);
  });

  it('ends the last card clear of the footer', () => {
    expect(bottoms[count - 1]).toBeLessThan(FOOTER_Y - 16);
  });

  it('keeps cards a gap apart and tall enough for a thumb', () => {
    expect(height).toBeGreaterThanOrEqual(MIN_CARD_HEIGHT);
    tops.slice(1).forEach((top, i) => expect(top - bottoms[i]).toBeCloseTo(CARD_GAP, 5));
  });
});

describe('cardLayout', () => {
  it('never grows a card past its full height when there is room to spare', () => {
    expect(cardLayout(2).height).toBe(MAX_CARD_HEIGHT);
  });

  it('shrinks cards for six games', () => {
    expect(cardLayout(6).height).toBeLessThan(MAX_CARD_HEIGHT);
  });
});
