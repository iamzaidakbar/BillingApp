import rateLimit from 'express-rate-limit';

/**
 * General API rate limiter
 * Allows 100 requests per minute per IP
 */
export const generalRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  message: {
    success: false,
    error: 'Too Many Requests',
    message: 'Too many requests, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Strict rate limiter for auth/sensitive endpoints
 * Allows 10 requests per minute per IP
 */
export const strictRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 requests per minute
  message: {
    success: false,
    error: 'Too Many Requests',
    message: 'Too many attempts, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Sales endpoint rate limiter
 * Allows 30 sales per minute per IP (reasonable for POS)
 */
export const salesRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 sales per minute
  message: {
    success: false,
    error: 'Too Many Requests',
    message: 'Sale rate limit exceeded, please slow down.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Report endpoint rate limiter
 * Allows 20 report requests per minute per IP
 */
export const reportRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20, // 20 requests per minute
  message: {
    success: false,
    error: 'Too Many Requests',
    message: 'Report rate limit exceeded, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export default generalRateLimiter;

