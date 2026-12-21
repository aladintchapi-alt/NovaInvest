import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../middlewares/errorHandler.js';
import { normalizeCameroonPhone } from '../utils/phone.js';

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters.')
    .max(30, 'Username must be at most 30 characters.')
    .regex(/^[a-zA-Z0-9_.-]+$/, 'Username may only contain letters, numbers, _, ., and -.'),
  phone: z.union([z.string(), z.number()]),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
  referralCode: z.string().trim().optional().nullable(),
});

const loginSchema = z
  .object({
    identifier: z.string().trim().optional(),
    username: z.string().trim().optional(),
    phone: z.union([z.string(), z.number()]).optional(),
    password: z.string().min(1, 'Password is required.'),
  })
  .refine((data) => Boolean(data.identifier || data.username || data.phone), {
    message: 'Provide identifier, username, or phone.',
    path: ['identifier'],
  });

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export function sanitizeUser(user) {
  const canExposeReferral = user.hasActiveOrPastPack === true;
  return {
    id: user.id,
    username: user.username,
    phone: user.phone,
    role: user.role,
    balance: user.balance.toString(),
    totalEarned: user.totalEarned.toString(),
    totalWithdrawn: user.totalWithdrawn.toString(),
    hasActiveOrPastPack: user.hasActiveOrPastPack,
    referralCode: canExposeReferral ? user.referralCode : null,
    referralLink: canExposeReferral
      ? `${env.frontendUrl}/register?ref=${user.referralCode}`
      : null,
    isBlocked: user.isBlocked,
    createdAt: user.createdAt,
  };
}

async function generateUniqueReferralCode(tx) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = `NOVA${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const existing = await tx.user.findUnique({
      where: { referralCode: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
  }
  throw new AppError('Unable to generate unique referral code.', 500, 'REFERRAL_GEN_ERROR');
}

export async function register(req, res) {
  const parsed = registerSchema.parse(req.body);
  const normalizedPhone = normalizeCameroonPhone(parsed.phone);
  const referralCodeInput = parsed.referralCode?.trim().toUpperCase() || null;

  const user = await prisma.$transaction(async (tx) => {
    const existingUser = await tx.user.findFirst({
      where: {
        OR: [
          { username: { equals: parsed.username, mode: 'insensitive' } },
          { phone: normalizedPhone },
        ],
      },
      select: { id: true, username: true, phone: true },
    });

    if (existingUser) {
      const conflictField =
        existingUser.phone === normalizedPhone ? 'phone' : 'username';
      throw new AppError(
        `An account with this ${conflictField} already exists.`,
        409,
        'USER_ALREADY_EXISTS',
      );
    }

    let referredById = null;
    if (referralCodeInput) {
      const referrer = await tx.user.findUnique({
        where: { referralCode: referralCodeInput },
        select: { id: true, isBlocked: true },
      });

      if (!referrer || referrer.isBlocked) {
        throw new AppError('Invalid referral code.', 400, 'INVALID_REFERRAL_CODE');
      }
      referredById = referrer.id;
    }

    const passwordHash = await bcrypt.hash(parsed.password, 12);
    const referralCode = await generateUniqueReferralCode(tx);

    return tx.user.create({
      data: {
        username: parsed.username,
        phone: normalizedPhone,
        passwordHash,
        referralCode,
        referredById,
      },
    });
  });

  const token = signToken(user);

  res.status(201).json({
    success: true,
    data: {
      token,
      user: sanitizeUser(user),
    },
  });
}

export async function login(req, res) {
  const parsed = loginSchema.parse(req.body);
  const rawIdentifier = String(parsed.identifier || parsed.phone || parsed.username).trim();

  let phoneCandidate = null;
  try {
    phoneCandidate = normalizeCameroonPhone(rawIdentifier);
  } catch {
    phoneCandidate = null;
  }

  const user = await prisma.user.findFirst({
    where: phoneCandidate
      ? { OR: [{ phone: phoneCandidate }, { username: { equals: rawIdentifier, mode: 'insensitive' } }] }
      : { username: { equals: rawIdentifier, mode: 'insensitive' } },
  });

  if (!user) {
    throw new AppError('Invalid credentials.', 401, 'INVALID_CREDENTIALS');
  }

  if (user.isBlocked) {
    throw new AppError('Your account has been suspended.', 403, 'ACCOUNT_BLOCKED');
  }

  const passwordMatches = await bcrypt.compare(parsed.password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError('Invalid credentials.', 401, 'INVALID_CREDENTIALS');
  }

  const token = signToken(user);

  res.status(200).json({
    success: true,
    data: {
      token,
      user: sanitizeUser(user),
    },
  });
}

export async function getMe(req, res) {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
  });

  if (!user) {
    throw new AppError('Account no longer exists.', 404, 'USER_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: {
      user: sanitizeUser(user),
    },
  });
}
