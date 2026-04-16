/**
 * Application constants.
 * Business rules, UI defaults, and limits.
 */

// --- Planning ---

/** Maximum exercises allowed per day in a weekly plan. */
export const MAX_EXERCISES_PER_DAY = 15;

/** Default number of sets when adding an exercise to a plan. */
export const DEFAULT_SETS = 3;

/** Default target reps when adding an exercise to a plan. */
export const DEFAULT_TARGET_REPS = 10;

/** Maximum number of saved presets per user. */
export const MAX_PRESETS = 5;

/** Number of past days a user can still record a workout for. */
export const RECORD_WORKOUT_WINDOW_DAYS = 7;

// --- UI ---

/** Number of recent workouts shown on the dashboard. */
export const DASHBOARD_RECENT_COUNT = 3;

/** Max search results shown when searching exercises in Record Workout. */
export const EXERCISE_SEARCH_LIMIT = 20;

/** Duration (ms) the "Saved!" toast is visible before auto-navigating. */
export const SAVE_TOAST_DURATION_MS = 1200;
