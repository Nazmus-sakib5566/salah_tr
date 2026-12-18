export const PRAYERS = [
  "Fajr",
  "Dhuhr",
  "Asr",
  "Maghrib",
  "Isha",
] as const;

export type PrayerName = (typeof PRAYERS)[number];

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function calculateTotalDays(
  startDate: string
): number {
  const start = new Date(`${startDate}T00:00:00`);
  const today = new Date();

  today.setHours(0, 0, 0, 0);

  const difference =
    today.getTime() - start.getTime();

  // Math.round, not floor: across a DST change a
  // "day" between two midnights is 23 or 25 hours.
  const days =
    Math.round(
      difference / (1000 * 60 * 60 * 24)
    ) + 1;

  return Math.max(days, 0);
}

export function calculateTotalFard(
  startDate: string
): number {
  return calculateTotalDays(startDate) * 5;
}