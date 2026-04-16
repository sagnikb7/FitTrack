/**
 * In-memory fixed-window rate limiter.
 *
 * Zero external dependencies — works anywhere Express runs.
 * Keyed by client IP (req.ip). For multi-instance deployments
 * behind a load balancer, swap this for a Redis-backed store.
 *
 * Usage:
 *   import { createRateLimiter } from '../middleware/rateLimit.js';
 *
 *   const limiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10 });
 *   router.post('/login', limiter, handler);
 */

const DEFAULT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const DEFAULT_MAX = 15;                    // requests per window
const CLEANUP_INTERVAL_MS = 60 * 1000;     // purge expired entries every 60s

/**
 * Create a rate-limiting middleware.
 *
 * @param {object} [opts]
 * @param {number} [opts.windowMs=900000]  Window duration in milliseconds (default 15 min)
 * @param {number} [opts.max=15]           Max requests per IP per window (default 15)
 * @returns {Function} Express middleware
 */
export function createRateLimiter({ windowMs = DEFAULT_WINDOW_MS, max = DEFAULT_MAX } = {}) {
  // Map<ip, { count: number, resetTime: number }>
  const hits = new Map();

  // Periodic cleanup so the map doesn't grow unbounded
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of hits) {
      if (now >= entry.resetTime) hits.delete(ip);
    }
  }, CLEANUP_INTERVAL_MS);
  timer.unref(); // don't keep the process alive

  return (req, res, next) => {
    const ip = req.ip;
    const now = Date.now();
    const entry = hits.get(ip);

    // First request or window expired — start a fresh window
    if (!entry || now >= entry.resetTime) {
      hits.set(ip, { count: 1, resetTime: now + windowMs });
      return next();
    }

    // Within window but under the limit
    if (entry.count < max) {
      entry.count++;
      return next();
    }

    // Over the limit
    const retryAfterSec = Math.ceil((entry.resetTime - now) / 1000);
    res.set('Retry-After', String(retryAfterSec));
    return res.status(429).json({ error: 'Too many requests, please try again later' });
  };
}
