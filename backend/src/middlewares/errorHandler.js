import multer from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env.js';

/**
 * Custom operational application error with HTTP status code.
 */
export class AppError extends Error {
  constructor(message, statusCode = 400, code = 'APP_ERROR', details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

/**
 * Middleware for handling unmatched routes (404).
 */
export function notFoundHandler(req, _res, next) {
  next(
    new AppError(
      `Route not found: ${req.method} ${req.originalUrl}`,
      404,
      'NOT_FOUND',
    ),
  );
}

/**
 * Centralized Express error-handling middleware.
 */
export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || err.status || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'Internal Server Error';
  let details = err.details || null;

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    code = err.code || 'UPLOAD_ERROR';
    message = err.message;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    details = err.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
      code: issue.code,
      ...(issue.minimum !== undefined && { minimum: issue.minimum }),
      ...(issue.maximum !== undefined && { maximum: issue.maximum }),
    }));
    message = details[0]?.message || 'Invalid request payload.';
  } else if (err?.code === 'P2002') {
    statusCode = 409;
    code = 'UNIQUE_CONSTRAINT';
    message = 'A record with this unique value already exists.';
    details = { target: err.meta?.target || null };
  } else if (err?.code === 'P2025') {
    statusCode = 404;
    code = 'RECORD_NOT_FOUND';
    message = 'Requested record was not found.';
  } else if (err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Authentication token is invalid or expired.';
  }

  if (env.nodeEnv !== 'production' && statusCode >= 500) {
    console.error(`[Error ${statusCode}]`, err);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(details && { details }),
      ...(env.nodeEnv !== 'production' && statusCode >= 500 && { stack: err.stack }),
    },
  });
}
