// Operating window for the dock (local time)
export const OPERATING_START_HOUR = 7; // 07:00
export const OPERATING_END_HOUR = 15;  // 15:00 (last slot starts 14:45)
export const SLOT_MINUTES = 15;
export const MAX_TRUCKS_PER_HOUR = 12;

export function isWithinOperatingHours(time: string): boolean {
  // time is "HH:MM" or "HH:MM:SS"
  const [h, m] = time.split(":").map(Number);
  const minutes = h * 60 + m;
  return minutes >= OPERATING_START_HOUR * 60 && minutes < OPERATING_END_HOUR * 60;
}
