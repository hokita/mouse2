import type { BestGame } from './core/best';
import { PALETTE } from './ui/theme';

export type GameIcon = 'ship' | 'car' | 'fish' | 'bobber' | 'sigil' | 'axo';

export interface GameEntry {
  title: string;
  /** One-line pitch, shown under the title on the menu card. */
  tagline: string;
  sceneKey: string;
  /** Highlight colour for the menu card and for the game's own HUD. */
  accent: number;
  icon: GameIcon;
  best?: { game: BestGame; unit: string };
}

export const GAMES: GameEntry[] = [
  {
    title: 'Dodger',
    tagline: 'Slip through the falling debris',
    sceneKey: 'GameScene',
    accent: PALETTE.cyan,
    icon: 'ship',
    best: { game: 'dodger', unit: '' },
  },
  {
    title: 'Car Racer',
    tagline: 'Weave through the sunset traffic',
    sceneKey: 'CarScene',
    accent: PALETTE.amber,
    icon: 'car',
    best: { game: 'car', unit: ' m' },
  },
  {
    title: 'Fish Catch',
    tagline: 'Tap the fish, leave the trash',
    sceneKey: 'FishScene',
    accent: PALETTE.mint,
    icon: 'fish',
    best: { game: 'fish', unit: '' },
  },
  {
    title: 'Big Bite',
    tagline: 'Drop the hook on the fish you want',
    sceneKey: 'BiteScene',
    accent: PALETTE.violet,
    icon: 'bobber',
    best: { game: 'bite', unit: '' },
  },
  {
    title: 'Sigil',
    tagline: 'Hit it with the colour that beats it',
    sceneKey: 'QuestScene',
    accent: PALETTE.rose,
    icon: 'sigil',
  },
  {
    title: 'Axo Pond',
    tagline: 'Swim to the pearls, meet a friend',
    sceneKey: 'AxoScene',
    accent: PALETTE.axolotl,
    icon: 'axo',
  },
];
