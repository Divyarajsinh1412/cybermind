const { errorResponse } = require('../utils/response');

/**
 * Lightweight sliding-window in-memory rate limiter middleware.
 * Uses unref'd cleanup intervals so tests and clean shutdowns never hang.
 */
function createRateLimiter({
  windowMs = 60 * 1000,
  max = 60,
  keyGenerator = (req) => req.ip || 'unknown',
  message = 'Too many requests, please try again later.'
} = {}) {
  const buckets = new Map();

  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of buckets.entries()) {
      if (now - entry.windowStart >= windowMs) {
        buckets.delete(key);
      }
    }
  }, Math.max(windowMs, 30 * 1000));
  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  return (req, res, next) => {
    const key = keyGenerator(req);
    const now = Date.now();
    let entry = buckets.get(key);

    if (!entry || now - entry.windowStart >= windowMs) {
      entry = { count: 1, windowStart: now };
      buckets.set(key, entry);
    } else {
      entry.count += 1;
    }

    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - entry.count)));

    if (entry.count > max) {
      return errorResponse(res, message, 429);
    }

    return next();
  };
}

const authLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 60,
  keyGenerator: (req) => `auth:${req.ip}:${(req.body && req.body.email) || ''}`,
  message: 'Too many authentication attempts. Please wait before retrying.'
});

const enrollmentLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  keyGenerator: (req) => `enroll:${req.ip}`,
  message: 'Too many device enrollment requests. Rate limit enforced.'
});

const heartbeatLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 120,
  keyGenerator: (req) => `hb:${req.headers['x-workstation-id'] || req.ip}`,
  message: 'Heartbeat rate limit exceeded.'
});

const telemetryLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 240,
  keyGenerator: (req) => `tel:${req.headers['x-workstation-id'] || req.ip}`,
  message: 'Telemetry ingestion rate limit exceeded.'
});

module.exports = {
  createRateLimiter,
  authLimiter,
  enrollmentLimiter,
  heartbeatLimiter,
  telemetryLimiter
};
