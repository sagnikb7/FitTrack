/**
 * Date utility functions for FitTrack.
 * Week starts on Monday (dayOfWeek 0) and ends on Sunday (dayOfWeek 6).
 */

/**
 * Returns Monday's date in ISO format (YYYY-MM-DD) for the week containing the given date.
 */
export function getWeekStartDate(date: Date): string {
  const d = new Date(date);
  const day = d.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  // Convert to Mon=0 system: Sun becomes 6, Mon becomes 0, etc.
  const diff = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diff);
  return d.toISOString().split('T')[0];
}

/**
 * Returns an array of 7 date strings (YYYY-MM-DD) for Monday through Sunday
 * given a week start date.
 */
export function getWeekDates(weekStartDate: string): string[] {
  const dates: string[] = [];
  const start = new Date(weekStartDate + 'T00:00:00');
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

/**
 * Formats an ISO date string (YYYY-MM-DD) to a readable form like "Apr 13, 2026".
 */
export function formatDate(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00');
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const month = months[date.getMonth()];
  const day = date.getDate();
  const year = date.getFullYear();
  return `${month} ${day}, ${year}`;
}

/**
 * Returns the day of the week as 0-6 where Monday=0 and Sunday=6.
 */
export function getDayOfWeek(dateStr: string): number {
  const date = new Date(dateStr + 'T00:00:00');
  const jsDay = date.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  return jsDay === 0 ? 6 : jsDay - 1;
}

/**
 * Returns the current week's start date (Monday) as an ISO date string.
 */
export function getCurrentWeekId(): string {
  return getWeekStartDate(new Date());
}

/**
 * Returns the next week's start date given a weekId (Monday ISO date string).
 */
export function getNextWeekId(weekId: string): string {
  const d = new Date(weekId + 'T00:00:00');
  d.setDate(d.getDate() + 7);
  return d.toISOString().split('T')[0];
}

/**
 * Returns true if the given weekId corresponds to the current week.
 */
export function isCurrentWeek(weekId: string): boolean {
  return weekId === getCurrentWeekId();
}

/**
 * Returns true if the given weekId is in the future (after the current week).
 */
export function isFutureWeek(weekId: string): boolean {
  const currentStart = getCurrentWeekId();
  return weekId > currentStart;
}

/**
 * Generates a random unique ID using crypto.randomUUID with a timestamp fallback.
 */
export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback: timestamp + random hex
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 10);
  return `${timestamp}-${random}`;
}
