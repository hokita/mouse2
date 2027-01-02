import { noteToFreq } from '../notes';
import { tone } from '../synth';
import type { SfxSpec } from './spec';

export const AXO_MAX_VOLUME = 0.4;

function bell(ctx: BaseAudioContext, dest: AudioNode, note: string, start: number, gain: number): void {
  tone(ctx, dest, { type: 'sine', freq: noteToFreq(note), start, duration: 0.5, gain, attack: 0.02 });
  tone(ctx, dest, { type: 'sine', freq: noteToFreq(note) * 2, start, duration: 0.3, gain: gain * 0.3, attack: 0.02 });
}

export const AXO = {
  // Two soft air pops, with continuous pitch sweeps rather than a melody.
  axoBubble: {
    durationSec: 0.42,
    volume: 0.2,
    render(ctx, dest) {
      tone(ctx, dest, { type: 'sine', freq: 380, endFreq: 760, start: 0, duration: 0.13, gain: 0.22, attack: 0.15 });
      tone(ctx, dest, { type: 'sine', freq: 520, endFreq: 980, start: 0.16, duration: 0.18, gain: 0.16, attack: 0.15 });
    },
  },

  pearl: {
    durationSec: 0.62,
    volume: 0.34,
    render(ctx, dest) {
      bell(ctx, dest, 'E5', 0, 0.4);
      bell(ctx, dest, 'B5', 0.09, 0.28);
    },
  },

  clam: {
    durationSec: 0.62,
    volume: 0.3,
    render(ctx, dest) {
      tone(ctx, dest, { type: 'triangle', freq: noteToFreq('A3'), endFreq: noteToFreq('A4'), start: 0, duration: 0.18, gain: 0.34, attack: 0.1 });
      bell(ctx, dest, 'A5', 0.1, 0.16);
    },
  },

  friend: {
    durationSec: 0.72,
    volume: 0.34,
    render(ctx, dest) {
      tone(ctx, dest, { type: 'triangle', freq: noteToFreq('G4'), endFreq: noteToFreq('C5'), start: 0, duration: 0.22, gain: 0.36, attack: 0.2 });
      tone(ctx, dest, { type: 'triangle', freq: noteToFreq('E5'), endFreq: noteToFreq('G5'), start: 0.24, duration: 0.3, gain: 0.32, attack: 0.2 });
      bell(ctx, dest, 'C6', 0.2, 0.12);
    },
  },

  hooray: {
    durationSec: 1.3,
    volume: 0.36,
    render(ctx, dest) {
      ['C5', 'E5', 'G5', 'C6', 'E6'].forEach((note, index) => bell(ctx, dest, note, index * 0.12, 0.3));
      tone(ctx, dest, { type: 'triangle', freq: noteToFreq('C4'), start: 0.48, duration: 0.8, gain: 0.2, attack: 0.1 });
    },
  },

  door: {
    durationSec: 1.05,
    volume: 0.32,
    render(ctx, dest) {
      tone(ctx, dest, { type: 'triangle', freq: noteToFreq('C4'), endFreq: noteToFreq('G4'), start: 0, duration: 0.5, gain: 0.3, attack: 0.3 });
      ['E5', 'G5', 'C6'].forEach((note, index) => bell(ctx, dest, note, 0.3 + index * 0.1, 0.22));
    },
  },

  roll: {
    durationSec: 0.9,
    volume: 0.34,
    render(ctx, dest) {
      tone(ctx, dest, { type: 'sine', freq: noteToFreq('G2'), endFreq: noteToFreq('C2'), start: 0, duration: 0.7, gain: 0.5, attack: 0.15 });
      bell(ctx, dest, 'G5', 0.35, 0.18);
    },
  },

  horn: {
    durationSec: 0.95,
    volume: 0.32,
    render(ctx, dest) {
      tone(ctx, dest, { type: 'triangle', freq: noteToFreq('D4'), start: 0, duration: 0.3, gain: 0.34, attack: 0.25 });
      tone(ctx, dest, { type: 'triangle', freq: noteToFreq('A4'), start: 0.32, duration: 0.55, gain: 0.34, attack: 0.2 });
    },
  },

  lamp: {
    durationSec: 0.72,
    volume: 0.3,
    render(ctx, dest) {
      bell(ctx, dest, 'A5', 0, 0.3);
      bell(ctx, dest, 'E6', 0.12, 0.2);
    },
  },

  bonk: {
    durationSec: 0.32,
    volume: 0.28,
    render(ctx, dest) {
      tone(ctx, dest, { type: 'sine', freq: noteToFreq('E3'), endFreq: noteToFreq('C3'), start: 0, duration: 0.25, gain: 0.4, attack: 0.05 });
    },
  },

  pad: {
    durationSec: 0.6,
    volume: 0.3,
    render(ctx, dest) {
      tone(ctx, dest, { type: 'sine', freq: noteToFreq('C4'), start: 0, duration: 0.12, gain: 0.3, attack: 0.05 });
      bell(ctx, dest, 'G5', 0.06, 0.24);
    },
  },

  gate: {
    durationSec: 0.9,
    volume: 0.3,
    render(ctx, dest) {
      tone(ctx, dest, { type: 'triangle', freq: noteToFreq('E3'), endFreq: noteToFreq('E4'), start: 0, duration: 0.6, gain: 0.3, attack: 0.3 });
      bell(ctx, dest, 'B5', 0.35, 0.18);
    },
  },

  calm: {
    durationSec: 1.1,
    volume: 0.3,
    render(ctx, dest) {
      ['G6', 'E6', 'C6', 'G5'].forEach((note, index) => bell(ctx, dest, note, index * 0.14, 0.18));
    },
  },

  block: {
    durationSec: 0.8,
    volume: 0.32,
    render(ctx, dest) {
      tone(ctx, dest, { type: 'sine', freq: noteToFreq('A2'), endFreq: noteToFreq('D2'), start: 0, duration: 0.45, gain: 0.45, attack: 0.08 });
      bell(ctx, dest, 'D6', 0.25, 0.16);
    },
  },
} satisfies Record<string, SfxSpec>;
