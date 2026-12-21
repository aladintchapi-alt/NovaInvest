import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

function buildLimiter({ windowMs, max, message }) {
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
        },
      });
    },
  });
}

export const apiLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: env.nodeEnv === 'production' ? 300 : 1500,
  message: 'Too many requests, please try again later.',
});

export const authLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: env.nodeEnv === 'production' ? 20 : 200,
  message: 'Too many authentication attempts, please try again in 15 minutes.',
});

export const clickLimiter = buildLimiter({
  windowMs: 60 * 1000,
  max: env.nodeEnv === 'production' ? 15 : 120,
  message: 'Too many task click requests, please slow down.',
});

export const withdrawalLimiter = buildLimiter({
  windowMs: 60 * 60 * 1000,
  max: env.nodeEnv === 'production' ? 10 : 60,
  message: 'Too many withdrawal attempts, please try again later.',
});
