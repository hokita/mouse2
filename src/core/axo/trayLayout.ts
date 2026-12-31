export const TRAY_SLOT = 40;
export const TRAY_PAD = 14;
export const TRAY_FULL_PITCH = 50;
export const TRAY_PEARL = 36;

export interface TrayLayout {
  pitch: number;
  width: number;
}

export function trayLayout(count: number, room: number): TrayLayout {
  const gaps = Math.max(1, count - 1);
  const pitch = Math.min(TRAY_FULL_PITCH, (room - TRAY_SLOT - 2 * TRAY_PAD) / gaps);
  return { pitch, width: (count - 1) * pitch + TRAY_SLOT + 2 * TRAY_PAD };
}
