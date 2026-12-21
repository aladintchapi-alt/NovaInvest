import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

function buildLimiter({ windowMs, max, message, scope = 'general' }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message,
          details: { scope },
        },
      });
    },
  });
}

export const apiLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: env.nodeEnv === 'production' ? 300 : 1500,
  message: 'Too many requests, please try again later.',
  scope: 'general',
});

export const authLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: env.nodeEnv === 'production' ? 20 : 200,
  message: 'Too many authentication attempts, please try again in 15 minutes.',
  scope: 'auth',
});

export const clickLimiter = buildLimiter({
  windowMs: 60 * 1000,
  max: env.nodeEnv === 'production' ? 15 : 120,
  message: 'Too many task click requests, please slow down.',
  scope: 'click',
});

export const withdrawalLimiter = buildLimiter({
  windowMs: 60 * 60 * 1000,
  max: env.nodeEnv === 'production' ? 10 : 60,
  message: 'Too many withdrawal attempts, please try again later.',
  scope: 'withdrawal',
});
