/**
 * Date utility functions for FitTrack.
 * Week starts on Monday (dayOfWeek 0) and ends on Sunday (dayOfWeek 6).
 */

import { getISOWeek, getISOWeeksInYear } from 'date-fns';
import { PLANNING_HORIZON_WEEKS, PAST_VIEWING_WEEKS } from '../config';

/**
 * Formats a Date using local date components as YYYY-MM-DD.
 * Avoids timezone drift caused by toISOString() (which converts to UTC).
 */
function formatLocalDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns Monday's date in ISO format (YYYY-MM-DD) for the week containing the given date.
 */
export function getWeekStartDate(date: Date): string {
  const d = new Date(date);
  const day = d.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  // Convert to Mon=0 system: Sun becomes 6, Mon becomes 0, etc.
  const diff = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diff);
  return formatLocalDate(d);
}

/**
 * Returns an array of 7 date strings (YYYY-MM-DD) for Monday through Sunday
 * given a week start date.
 */
export function getWeekDates(weekStartDate: string): string[] {
  const dates: string[] = [];
  // Parse at noon UTC to avoid timezone/DST edge cases
  const start = new Date(weekStartDate + 'T12:00:00Z');
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i);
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
  // Parse at noon UTC to avoid timezone/DST drift
  const d = new Date(weekId + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + 7);
  return d.toISOString().split('T')[0];
}

/**
 * Returns the previous week's start date given a weekId (Monday ISO date string).
 */
export function getPreviousWeekId(weekId: string): string {
  // Parse at noon UTC to avoid timezone/DST drift
  const d = new Date(weekId + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - 7);
  return d.toISOString().split('T')[0];
}

/**
 * Returns the ISO week number and total weeks in the year for a given weekId.
 */
export function getISOWeekNumber(weekId: string): { week: number; totalWeeks: number } {
  const date = new Date(weekId + 'T12:00:00Z');
  return { week: getISOWeek(date), totalWeeks: getISOWeeksInYear(date) };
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
 * Returns the maximum allowed weekId for planning (4 weeks ahead of current week).
 */
export function getMaxPlanningWeekId(): string {
  const d = new Date(getCurrentWeekId() + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + PLANNING_HORIZON_WEEKS * 7);
  return d.toISOString().split('T')[0];
}

/**
 * Returns the minimum allowed weekId for viewing (PAST_VIEWING_WEEKS before current week).
 */
export function getMinViewingWeekId(): string {
  const d = new Date(getCurrentWeekId() + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - PAST_VIEWING_WEEKS * 7);
  return d.toISOString().split('T')[0];
}

/**
 * Returns true if a specific day in a given week is before today.
 * dayOfWeek: 0=Monday..6=Sunday
 */
export function isDayInPast(weekId: string, dayOfWeek: number): boolean {
  const dates = getWeekDates(weekId);
  const dayDate = dates[dayOfWeek];
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return dayDate < todayStr;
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
