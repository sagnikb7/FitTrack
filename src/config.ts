/**
 * Application configuration.
 * Values that may change per environment or deployment.
 */

/** Base path for authentication API endpoints. */
export const API_AUTH_BASE = '/api/auth';

/** Base path for data API endpoints. */
export const API_DATA_BASE = '/api/data';

/** How many weeks ahead the user can plan (from current week). */
export const PLANNING_HORIZON_WEEKS = 4;

/** How many weeks in the past the user can view in the planner. */
export const PAST_VIEWING_WEEKS = 2;
