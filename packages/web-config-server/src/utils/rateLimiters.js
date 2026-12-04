import { rateLimit } from 'express-rate-limit';

const ONE_MINUTE_MS = 60_000;
const FIFTEEN_MINUTES_MS = 15 * ONE_MINUTE_MS;

/**
 * Creates an in-memory, per-IP rate limiter. Requires `trust proxy` so that `req.ip` is the client,
 * not nginx or an orchestration server.
 *
 * Counts are per process, and pm2 runs several instances (see startBackEnds.sh), so the effective
 * limit is up to `limit` × instances and `RateLimit` headers are approximate.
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
 * users. Server errors (5xx) aren’t counted, otherwise a database or central-server blip would use
 * up budget of everyone sharing an IP address.
 *
 * Kept generous because the budget is shared by everyone behind an IP address (e.g. network address
 * translation), and exhausting it blocks valid tokens too. Tokens are too long to guess at any rate
 *  this allows, so the limit only needs to stop bulk guessing from loading the servers.
 */
const createFailedAttemptRateLimiter = () =>
  createRateLimiter({
    windowMs: FIFTEEN_MINUTES_MS,
    limit: 30,
    skipSuccessfulRequests: true,
    requestWasSuccessful: (_req, res) => res.statusCode < 400 || res.statusCode >= 500,
  });

export const oneTimeLoginRateLimiter = createFailedAttemptRateLimiter();

export const verifyEmailRateLimiter = createFailedAttemptRateLimiter();

/**
 * These endpoints send an email on success, so successes count (to cap how many emails one client
 * can trigger). As do rejected requests (4xx), because the response to /resendEmail reveals whether
 * an address belongs to an unverified account.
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
