import { browserStorage } from '../../browserStorage';
import type { Quest } from '../../core/axo/quest';
import { decodeTrip, encodeTrip } from '../../core/axo/save';
import type { Trip } from '../../core/axo/save';

const KEY = 'mouse2.axo.trip';

export function loadTrip(): Trip | null {
  try {
    return decodeTrip(browserStorage()?.getItem(KEY) ?? null);
  } catch {
    return null;
  }
}

export function saveTrip(quest: Quest, area: number): void {
  try {
    browserStorage()?.setItem(KEY, encodeTrip(quest, area));
  } catch {
    return;
  }
}

export function clearTrip(): void {
  try {
    browserStorage()?.removeItem(KEY);
  } catch {
    return;
  }
}
