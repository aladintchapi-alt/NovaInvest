import jwt from 'jsonwebtoken';
import prisma from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';

/**
 * Verifies the Bearer JWT token and attaches the active user to `req.user`.
 */
export async function authenticate(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AppError('Authentication token is missing.', 401, 'UNAUTHORIZED'));
  }

  const payload = jwt.verify(token, env.jwtSecret);

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      username: true,
      phone: true,
      role: true,
      balance: true,
      totalEarned: true,
      totalWithdrawn: true,
      referralCode: true,
      hasActiveOrPastPack: true,
      allowFullWithdrawal: true,
      isBlocked: true,
      createdAt: true,
    },
  });

  if (!user) {
    return next(new AppError('Account no longer exists.', 401, 'UNAUTHORIZED'));
  }

  if (user.isBlocked) {
    return next(new AppError('Your account has been suspended.', 403, 'ACCOUNT_BLOCKED'));
  }

  req.user = user;
  return next();
}

export default authenticate;
