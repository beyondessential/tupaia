import { rateLimit } from 'express-rate-limit';

const ONE_MINUTE_MS = 60_000;
const FIFTEEN_MINUTES_MS = 15 * ONE_MINUTE_MS;

/**
 * Creates an in-memory, per-IP rate limiter. Requires `trust proxy` so that `req.ip` is the client,
 * not nginx or an orchestration server.
 *
 * Counts are per process, and pm2 runs several instances (see startBackEnds.sh), so the effective
 * limit is up to `limit` × instances and `RateLimit` headers are approximate. Accepted to avoid a
 * shared store.
 */
export const createRateLimiter = ({ windowMs, limit, ...overrides }) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many requests. Please try again later.' },
    ...overrides,
  });

/**
 * Exports are expensive to produce (report generation and writing to disk). Kept generous because
 * many users may share an IP address (e.g. behind a ministry NAT).
 */
export const exportRateLimiter = createRateLimiter({ windowMs: ONE_MINUTE_MS, limit: 30 });

/**
 * Only failed attempts count, so guessing tokens is throttled without affecting genuine users.
 */
export const oneTimeLoginRateLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 10,
  skipSuccessfulRequests: true,
});

export const verifyEmailRateLimiter = createRateLimiter({
  windowMs: FIFTEEN_MINUTES_MS,
  limit: 10,
  skipSuccessfulRequests: true,
});
