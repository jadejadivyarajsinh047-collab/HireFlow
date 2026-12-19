import rateLimit from 'express-rate-limit';

const base = { standardHeaders: true, legacyHeaders: false };

export const apiLimiter = rateLimit({
  ...base, windowMs: 15 * 60 * 1000, max: 600,
  message: { success: false, message: 'Too many requests, please slow down.' },
});

export const authLimiter = rateLimit({
  ...base, windowMs: 15 * 60 * 1000, max: 30,
  message: { success: false, message: 'Too many attempts. Try again in a few minutes.' },
});
