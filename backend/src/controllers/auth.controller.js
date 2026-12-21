import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../middlewares/errorHandler.js';
import { resolvePublicOrigin } from '../utils/origin.js';
import { normalizeCameroonPhone } from '../utils/phone.js';

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .transform((val) => val.replace(/\s+/g, ' '))
    .pipe(
      z
        .string()
        .min(3, 'Username must be at least 3 characters.')
        .max(60, 'Username must be at most 60 characters.')
        .regex(/^[\p{L}\p{N}_.@+\-\s]+$/u, 'Username contains unsupported characters.'),
    ),
  phone: z.union([z.string(), z.number()]),
  password: z.string().min(4, 'Password must be at least 4 characters.').max(128),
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

async function loadActivePacksSummary(userId) {
  const subs = await prisma.userSubscription.findMany({
    where: { userId, status: 'ACTIVE' },
    select: {
      pack: {
        select: {
          id: true,
          name: true,
          slug: true,
          badgeColor: true,
          displayOrder: true,
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  const grouped = new Map();
  for (const sub of subs) {
    if (!sub.pack) continue;
    const existing = grouped.get(sub.pack.id);
    if (existing) {
      existing.count += 1;
    } else {
      grouped.set(sub.pack.id, {
        packId: sub.pack.id,
        packName: sub.pack.name,
        slug: sub.pack.slug,
        badgeColor: sub.pack.badgeColor || '#10B981',
        displayOrder: sub.pack.displayOrder ?? 0,
        count: 1,
      });
    }
  }

  return {
    activePacks: Array.from(grouped.values()).sort((a, b) => a.displayOrder - b.displayOrder),
    activeSubscriptionsCount: subs.length,
  };
}

export function sanitizeUser(user, baseUrl = env.frontendUrl, packSummary = null) {
  const canExposeReferral = user.hasActiveOrPastPack === true;
  const origin = String(baseUrl || env.frontendUrl || '').replace(/\/+$/, '');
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
      ? `${origin}/register?ref=${user.referralCode}`
      : null,
    activePacks: packSummary ? packSummary.activePacks : [],
    activeSubscriptionsCount: packSummary ? packSummary.activeSubscriptionsCount : 0,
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
      if (existingUser.phone === normalizedPhone) {
        throw new AppError(
          'Ce numéro de téléphone est déjà associé à un compte.',
          409,
          'PHONE_ALREADY_EXISTS',
          { field: 'phone' },
        );
      }
      throw new AppError(
        "Ce nom d'utilisateur est déjà utilisé.",
        409,
        'USERNAME_ALREADY_EXISTS',
        { field: 'username' },
      );
    }

    let referredById = null;
    if (referralCodeInput) {
      const referrer = await tx.user.findUnique({
        where: { referralCode: referralCodeInput },
        select: { id: true, isBlocked: true },
      });

      if (!referrer || referrer.isBlocked) {
        throw new AppError('Invalid referral code.', 400, 'INVALID_REFERRAL_CODE', {
          field: 'referralCode',
        });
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
      user: sanitizeUser(user, resolvePublicOrigin(req)),
    },
  });
}

export async function login(req, res) {
  const parsed = loginSchema.parse(req.body);
  const rawIdentifier = String(parsed.identifier || parsed.phone || parsed.username)
    .trim()
    .replace(/\s+/g, ' ');
  const usernameCandidate =
    rawIdentifier.startsWith('@') && rawIdentifier.length > 1
      ? rawIdentifier.slice(1)
      : rawIdentifier;

  let phoneCandidate = null;
  try {
    phoneCandidate = normalizeCameroonPhone(rawIdentifier);
  } catch {
    phoneCandidate = null;
  }

  const orFilters = [{ username: { equals: rawIdentifier, mode: 'insensitive' } }];
  if (usernameCandidate !== rawIdentifier) {
    orFilters.push({ username: { equals: usernameCandidate, mode: 'insensitive' } });
  }
  if (phoneCandidate) {
    orFilters.push({ phone: phoneCandidate });
  }

  const user = await prisma.user.findFirst({
    where: { OR: orFilters },
  });

  const looksLikePhone = /^\+?[\d\s\-()]{6,}$/.test(rawIdentifier);

  if (!user) {
    if (phoneCandidate !== null) {
      throw new AppError(
        'Aucun compte trouvé avec ce numéro de téléphone.',
        401,
        'LOGIN_PHONE_NOT_FOUND',
        { field: 'identifier' },
      );
    }
    if (looksLikePhone) {
      throw new AppError(
        'Ce numéro de téléphone semble incomplet ou introuvable.',
        401,
        'LOGIN_PHONE_INVALID_OR_NOT_FOUND',
        { field: 'identifier' },
      );
    }
    throw new AppError(
      "Ce nom d'utilisateur est introuvable.",
      401,
      'LOGIN_USERNAME_NOT_FOUND',
      { field: 'identifier' },
    );
  }

  if (user.isBlocked) {
    throw new AppError('Votre compte est temporairement suspendu.', 403, 'ACCOUNT_BLOCKED', {
      field: 'identifier',
    });
  }

  const passwordMatches = await bcrypt.compare(parsed.password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError('Le mot de passe saisi est incorrect.', 401, 'LOGIN_WRONG_PASSWORD', {
      field: 'password',
    });
  }

  const token = signToken(user);

  res.status(200).json({
    success: true,
    data: {
      token,
      user: sanitizeUser(
        user,
        resolvePublicOrigin(req),
        await loadActivePacksSummary(user.id),
      ),
    },
  });
}

export async function getMe(req, res) {
  const [user, packSummary] = await Promise.all([
    prisma.user.findUnique({ where: { id: req.user.id } }),
    loadActivePacksSummary(req.user.id),
  ]);

  if (!user) {
    throw new AppError('Account no longer exists.', 404, 'USER_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: {
      user: sanitizeUser(user, resolvePublicOrigin(req), packSummary),
    },
  });
}
