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
 * Only rejected attempts (4xx) count, so guessing tokens is throttled without affecting genuine
 * users. Server errors (5xx) aren’t counted: otherwise a brief database or central-server outage
 * would use up the budget of everyone sharing an IP address, locking them out after it clears.
 */
const createFailedAttemptRateLimiter = () =>
  createRateLimiter({
    windowMs: FIFTEEN_MINUTES_MS,
    limit: 10,
    skipSuccessfulRequests: true,
    requestWasSuccessful: (_req, res) => res.statusCode < 400 || res.statusCode >= 500,
  });

export const oneTimeLoginRateLimiter = createFailedAttemptRateLimiter();

export const verifyEmailRateLimiter = createFailedAttemptRateLimiter();

/**
 * These endpoints send an email on success, so unlike the failed attempt limiters successes count
 * (to cap how many emails one client can trigger), as do rejected requests (4xx), because the
 * response to /resendEmail reveals whether an address belongs to an unverified account. Server
 * errors (5xx) aren’t counted, for the same reason as above.
 *
 * Not `skipFailedRequests`: it also stops counting requests the client aborts, which would let a
 * caller trigger emails without using up its budget.
 */
const createEmailSendingRateLimiter = () =>
  createRateLimiter({
    windowMs: FIFTEEN_MINUTES_MS,
    limit: 10,
    skipSuccessfulRequests: true,
    requestWasSuccessful: (_req, res) => res.statusCode >= 500,
  });

export const resendEmailRateLimiter = createEmailSendingRateLimiter();

export const requestCountryAccessRateLimiter = createEmailSendingRateLimiter();
