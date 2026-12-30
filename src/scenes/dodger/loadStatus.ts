import Phaser from 'phaser';
import { HEIGHT, WIDTH } from '../../gameConfig';
import { bodyStyle, displayStyle } from '../../ui/theme';
import { DEPTH, createButton } from '../../ui/widgets';

export interface LoadStatus {
  showLoading(): void;
  showFailure(): void;
  hide(): void;
}

export interface LoadStatusOptions {
  accent: number;
  onRetry: () => void;
  onMenu: () => void;
  isArmed: () => boolean;
}

const BUTTON_WIDTH = 220;
const BUTTON_HEIGHT = 56;

export function createLoadStatus(scene: Phaser.Scene, options: LoadStatusOptions): LoadStatus {
  const { accent, onRetry, onMenu, isArmed } = options;
  const centreY = HEIGHT / 2;

  const loading = scene.add
    .text(WIDTH / 2, centreY, 'Loading models', bodyStyle(18))
    .setOrigin(0.5, 0.5)
    .setDepth(DEPTH.overlay);

  const failure = scene.add.container(WIDTH / 2, centreY).setDepth(DEPTH.overlay);
  failure.add([
    scene.add.text(0, -110, "Couldn't load the 3D models", displayStyle(24)).setOrigin(0.5, 0.5),
    scene.add.text(0, -72, 'Check your connection, then try again.', bodyStyle(16)).setOrigin(0.5, 0.5),
    createButton(scene, { x: 0, y: 0, width: BUTTON_WIDTH, height: BUTTON_HEIGHT, label: 'TRY AGAIN', accent, onTap: onRetry, isArmed }),
    createButton(scene, {
      x: 0,
      y: BUTTON_HEIGHT + 24,
      width: BUTTON_WIDTH,
      height: BUTTON_HEIGHT,
      label: 'MENU',
      variant: 'secondary',
      accent,
      onTap: onMenu,
      isArmed,
    }),
  ]);

  const show = (showLoading: boolean, showFailure: boolean): void => {
    loading.setVisible(showLoading);
    failure.setVisible(showFailure);
  };
  show(false, false);

  return {
    showLoading: () => show(true, false),
    showFailure: () => show(false, true),
    hide: () => show(false, false),
  };
}
