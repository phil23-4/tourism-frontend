import { createRateLimiter } from './rate-limit.js';

// Shared across login and register so one IP cannot brute-force both.
export const checkAuthRateLimit = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 10,
});
