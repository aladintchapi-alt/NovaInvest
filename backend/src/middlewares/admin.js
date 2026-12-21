import { AppError } from './errorHandler.js';

/**
 * Ensures the authenticated user holds the ADMIN role.
 */
export function requireAdmin(req, _res, next) {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
  }

  if (req.user.role !== 'ADMIN') {
    return next(new AppError('Administrator privileges required.', 403, 'FORBIDDEN'));
  }

  return next();
}

export default requireAdmin;
