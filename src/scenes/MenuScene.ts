import Phaser from 'phaser';
import { readBest } from '../core/best';
import { browserStorage } from '../browserStorage';
import { playMusic, playSfx } from '../audio/bus';
import { WIDTH, HEIGHT } from '../gameConfig';
import { GAMES } from '../games';
import type { GameEntry, GameIcon } from '../games';
import { PALETTE, RADIUS, bodyStyle, displayStyle, labelStyle } from '../ui/theme';
import {
  TEX,
  ensureFxTextures,
} from '../ui/textures';
import shipIconUrl from '../assets/models/ship-icon.png';
import { SHIP_SIZE } from '../core/field';
import { FISH_HEIGHT, FISH_WIDTH, ensureFishTexture } from '../ui/pondTextures';
import { BOBBER_HEIGHT, BOBBER_WIDTH, ensureBobberTexture } from '../ui/reelTextures';
import { NODE, ensureNodeGlyph } from '../ui/questTextures';
import { DEPTH, containerHitArea, createSoundButton, createStarBackdrop, transitionTo } from '../ui/widgets';
import type { Starfield } from '../ui/widgets';
import { CAR_ART_HEIGHT, CAR_ART_WIDTH, CAR_SPRITES, STRAIGHT, carFrame, loadCarSprites } from './car/carSprites';
import { FISH_COLORS } from './FishScene';

// Sized around five cards. The stack is now the tallest thing on this screen,
// so the card height is set by what has to clear the title above and the
// footer below rather than by what looks comfortable on its own: five at 90px
// plus their gaps ends 35px clear of the footer, and a sixth game will mean
// rethinking the layout rather than shaving another two pixels off.
const TITLE_Y = HEIGHT * 0.24;
const CARD_WIDTH = 350;
const CARD_HEIGHT = 90;
const CARD_SPACING = 13;
const FIRST_CARD_Y = 366;
const TWO_ROWS = { title: -14, tagline: 13, best: 0 };
const THREE_ROWS = { title: -22, tagline: 2, best: 23 };
const SHIP_ICON = 'menu-ship-icon';

export class MenuScene extends Phaser.Scene {
  private stars!: Starfield;
  private cards: Phaser.GameObjects.Container[] = [];
  /** True once a game has been chosen and the hand-over fade has begun. */
  private launching = false;

  constructor() {
    super('MenuScene');
  }

  preload(): void {
    this.load.image(SHIP_ICON, shipIconUrl);
    loadCarSprites(this);
  }

  create(): void {
    // The Scene instance is reused on every visit but its display list is
    // not, so both of these have to start fresh — a stale `launching` would
    // leave the menu permanently unresponsive on the way back in.
    this.cards = [];
    this.launching = false;

    this.stars = createStarBackdrop(this);
    ensureFxTextures(this);

    this.cameras.main.fadeIn(320, 0, 0, 0);

    const eyebrow = this.add
      .text(WIDTH / 2, TITLE_Y - 52, 'PICK YOUR RUN', labelStyle(13, PALETTE.cyan))
      .setOrigin(0.5, 0.5)
      .setDepth(DEPTH.hud);
    eyebrow.setLetterSpacing(5);

    this.add
      .image(WIDTH / 2, TITLE_Y, TEX.glow)
      .setDisplaySize(360, 220)
      .setTint(PALETTE.cyan)
      .setAlpha(0.2)
      .setDepth(DEPTH.backdrop);

    const title = this.add
      .text(WIDTH / 2, TITLE_Y, 'mouse2', displayStyle(66))
      .setOrigin(0.5, 0.5)
      .setDepth(DEPTH.hud);
    title.setLetterSpacing(2);

    const rule = this.add.graphics().setDepth(DEPTH.hud);
    rule.fillStyle(PALETTE.cyan, 0.9);
    rule.fillRoundedRect(WIDTH / 2 - 26, TITLE_Y + 44, 52, 4, 2);

    this.add
      .text(WIDTH / 2, TITLE_Y + 74, 'Five small games. One thumb.', bodyStyle(15))
      .setOrigin(0.5, 0.5)
      .setDepth(DEPTH.hud);

    GAMES.forEach((game, index) => {
      const y = FIRST_CARD_Y + index * (CARD_HEIGHT + CARD_SPACING);
      const card = this.createCard(game, y);

      // Stagger the cards in under the title so the menu arrives rather than
      // just appearing.
      card.setAlpha(0);
      card.y = y + 26;
      this.tweens.add({
        targets: card,
        alpha: 1,
        y,
        duration: 420,
        delay: 120 + index * 90,
        ease: 'Cubic.easeOut',
      });
    });

    const footer = this.add
      .text(WIDTH / 2, HEIGHT - 74, 'TAP OR DRAG TO PLAY', labelStyle(12, PALETTE.muted))
      .setOrigin(0.5, 0.5)
      .setDepth(DEPTH.hud);
    footer.setLetterSpacing(4);
    this.tweens.add({
      targets: footer,
      alpha: 0.45,
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    playMusic(this, 'menu');

    // The menu has no stat pills, so the chip takes the free top-right corner.
    createSoundButton(this, { accent: PALETTE.cyan, x: WIDTH - 34, y: 40 });
  }

  update(_time: number, delta: number): void {
    // A slow drift keeps the menu alive without pulling the eye off the cards.
    this.stars.scroll(delta * 0.012);
  }

  private createCard(game: GameEntry, y: number): Phaser.GameObjects.Container {
    const card = this.add.container(WIDTH / 2, y).setDepth(DEPTH.hud);
    const halfW = CARD_WIDTH / 2;
    const halfH = CARD_HEIGHT / 2;

    const glow = this.add
      .image(0, 0, TEX.glow)
      .setDisplaySize(CARD_WIDTH * 1.15, CARD_HEIGHT * 1.7)
      .setTint(game.accent)
      .setAlpha(0.16);

    const bg = this.add.graphics();
    const paint = (pressed: boolean): void => {
      bg.clear();
      bg.fillStyle(PALETTE.surface, pressed ? 1 : 0.96);
      bg.fillRoundedRect(-halfW, -halfH, CARD_WIDTH, CARD_HEIGHT, RADIUS.card);
      // A hairline along the top edge lifts the card off the starfield. A
      // half-height highlight would do it too, but its lower edge shows up as
      // a line straight across the middle of the card.
      bg.lineStyle(1.5, 0xffffff, 0.09);
      bg.beginPath();
      bg.moveTo(-halfW + 22, -halfH + 1.5);
      bg.lineTo(halfW - 22, -halfH + 1.5);
      bg.strokePath();
      bg.lineStyle(2, game.accent, pressed ? 0.9 : 0.45);
      bg.strokeRoundedRect(-halfW, -halfH, CARD_WIDTH, CARD_HEIGHT, RADIUS.card);
    };
    paint(false);

    // Tinted plate behind the artwork, so each game gets a recognisable badge.
    const plate = this.add.graphics();
    plate.fillStyle(game.accent, 0.16);
    plate.fillRoundedRect(-halfW + 16, -34, 68, 68, 18);
    plate.lineStyle(1.5, game.accent, 0.45);
    plate.strokeRoundedRect(-halfW + 16, -34, 68, 68, 18);

    const icon = this.createIcon(game.icon).setPosition(-halfW + 50, 0);

    const best = game.best ? readBest(browserStorage(), game.best.game) : null;
    const rows = best === null ? TWO_ROWS : THREE_ROWS;

    const title = this.add
      .text(-halfW + 100, rows.title, game.title, displayStyle(24))
      .setOrigin(0, 0.5);
    const tagline = this.add
      .text(-halfW + 100, rows.tagline, game.tagline, bodyStyle(12.5))
      .setOrigin(0, 0.5);

    const chevron = this.add
      .text(halfW - 24, 0, '▶', displayStyle(16, game.accent))
      .setOrigin(0.5, 0.5);

    const bestText = this.add
      .text(-halfW + 100, rows.best, best === null ? '' : `BEST ${best}${game.best?.unit ?? ''}`, labelStyle(11, game.accent))
      .setOrigin(0, 0.5);
    bestText.setLetterSpacing(1.5);

    card.add([glow, bg, plate, icon, title, tagline, chevron, bestText]);
    card.setSize(CARD_WIDTH, CARD_HEIGHT);
    card.setInteractive(containerHitArea(CARD_WIDTH, CARD_HEIGHT));

    this.cards.push(card);

    card.on('pointerdown', () => {
      // One guard for the whole menu rather than one per card. The camera
      // fade below runs for a fifth of a second, and a card tapped during it
      // would otherwise start a second scene on top of the chosen one —
      // landing the player in a game they did not pick.
      if (this.launching) {
        return;
      }
      this.launching = true;
      playSfx(this, 'tap');
      playSfx(this, 'launch');
      for (const other of this.cards) {
        other.disableInteractive();
      }
      paint(true);
      this.tweens.add({
        targets: card,
        scale: 0.97,
        duration: 110,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
      transitionTo(this, game.sceneKey);
    });
    card.on('pointerout', () => {
      if (!this.launching) {
        paint(false);
      }
    });

    return card;
  }

  private createIcon(icon: GameIcon): Phaser.GameObjects.Image {
    if (icon === 'ship') {
      return this.add.image(0, 0, SHIP_ICON).setDisplaySize(SHIP_SIZE * 1.5, SHIP_SIZE * 1.5);
    }
    if (icon === 'fish') {
      // Sized to sit inside the 80px badge plate with a little air around it.
      // Not submerged: this badge has no water under it, so the waterline
      // wash ensureFishTexture bakes for the in-game fish would just read as
      // an unexplained dark smudge here.
      const scale = 0.78;
      return this.add
        .image(0, 0, ensureFishTexture(this, FISH_COLORS[1], { submerged: false }))
        .setDisplaySize(FISH_WIDTH * scale, FISH_HEIGHT * scale);
    }
    if (icon === 'sigil') {
      // The crossed blades the campaign map uses for a fight - the one glyph
      // that says "this one is a role-playing game" without a word on it.
      return this.add
        .image(0, 0, ensureNodeGlyph(this, 'battle'))
        .setDisplaySize(NODE * 1.28, NODE * 1.28)
        .setTint(PALETTE.rose);
    }
    if (icon === 'bobber') {
      // The bobber is a small glyph, so it gets more enlargement than the
      // other badges — at fish scale it would read as a distant buoy.
      const scale = 1.5;
      return this.add
        .image(0, 0, ensureBobberTexture(this))
        .setDisplaySize(BOBBER_WIDTH * scale, BOBBER_HEIGHT * scale);
    }
    // The car badge gets more enlargement than the ship or the fish: it is
    // drawn as the game draws it, from behind, and a rear view is a squatter
    // shape than the top-down car that used to sit here.
    const scale = 1.15;
    return this.add
      .image(0, 0, CAR_SPRITES, carFrame('player', STRAIGHT))
      .setDisplaySize(CAR_ART_WIDTH * scale, CAR_ART_HEIGHT * scale);
  }
}
