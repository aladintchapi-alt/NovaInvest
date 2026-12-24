import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '../../config/db.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { calculateSubscriptionPlan, toDecimal } from '../../services/task.service.js';

const listUsersQuerySchema = z.object({
  search: z.string().trim().optional(),
  role: z.enum(['USER', 'ADMIN']).optional(),
  isBlocked: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  hasPack: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const roleSchema = z.object({
  role: z.enum(['USER', 'ADMIN']),
});

const resetPasswordSchema = z.object({
  newPassword: z.string().min(4, 'Password must be at least 4 characters.').max(128),
});

const adjustBalanceSchema = z.object({
  amount: z.coerce.number().refine((n) => Number.isFinite(n) && n !== 0, {
    message: 'Amount must be a non-zero number.',
  }),
  reason: z.string().trim().min(3, 'Adjustment reason is required.').max(300),
});

const assignPackSchema = z.object({
  packId: z.string().trim().min(1, 'packId is required.'),
  triggerReferralBonus: z.boolean().default(true),
  note: z.string().trim().max(300).optional(),
});

function sanitizeAdminUserView(user) {
  const { passwordHash: _omitted, ...rest } = user;
  return {
    ...rest,
    balance: user.balance.toString(),
    totalEarned: user.totalEarned.toString(),
    totalWithdrawn: user.totalWithdrawn.toString(),
  };
}

export async function listAdminUsers(req, res) {
  const { search, role, isBlocked, hasPack, page, limit } = listUsersQuerySchema.parse(req.query);

  const where = {
    ...(role && { role }),
    ...(isBlocked !== undefined && { isBlocked }),
    ...(hasPack !== undefined && { hasActiveOrPastPack: hasPack }),
    ...(search && {
      OR: [
        { username: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { referralCode: { contains: search, mode: 'insensitive' } },
      ],
    }),
  };

  const [total, clientsCount, adminsCount, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.count({ where: { role: 'USER' } }),
    prisma.user.count({ where: { role: 'ADMIN' } }),
    prisma.user.findMany({
      where,
      select: {
        id: true,
        username: true,
        phone: true,
        role: true,
        balance: true,
        totalEarned: true,
        totalWithdrawn: true,
        referralCode: true,
        referredById: true,
        hasActiveOrPastPack: true,
        allowFullWithdrawal: true,
        isBlocked: true,
        createdAt: true,
        _count: {
          select: {
            subscriptions: true,
            referrals: true,
            withdrawalRequests: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      users: users.map((u) => ({
        ...u,
        balance: u.balance.toString(),
        totalEarned: u.totalEarned.toString(),
        totalWithdrawn: u.totalWithdrawn.toString(),
      })),
      counts: {
        clients: clientsCount,
        admins: adminsCount,
        total: clientsCount + adminsCount,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
}

export async function getAdminUserDetail(req, res) {
  const { id } = req.params;

  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      referredBy: { select: { id: true, username: true, phone: true } },
      referrals: {
        select: {
          id: true,
          username: true,
          phone: true,
          hasActiveOrPastPack: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 30,
      },
      subscriptions: {
        include: { pack: { select: { id: true, name: true, slug: true, badgeColor: true } } },
        orderBy: { createdAt: 'desc' },
      },
      clickLogs: {
        include: {
          subscription: {
            select: { pack: { select: { name: true } } },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 25,
      },
      transactions: {
        orderBy: { createdAt: 'desc' },
        take: 30,
      },
      withdrawalRequests: {
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
      _count: { select: { referrals: true, clickLogs: true } },
    },
  });

  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  const sanitized = sanitizeAdminUserView(user);
  sanitized.subscriptions = user.subscriptions.map((s) => ({
    ...s,
    investedAmount: s.investedAmount.toString(),
    dailyReward: s.dailyReward.toString(),
    totalExpectedReturn: s.totalExpectedReturn.toString(),
    totalEarnedSoFar: s.totalEarnedSoFar.toString(),
  }));
  sanitized.transactions = user.transactions.map((t) => ({
    ...t,
    amount: t.amount.toString(),
  }));
  sanitized.withdrawalRequests = user.withdrawalRequests.map((w) => ({
    ...w,
    amount: w.amount.toString(),
  }));
  sanitized.clickLogs = user.clickLogs.map((c) => ({
    ...c,
    amountEarned: c.amountEarned.toString(),
    packName: c.subscription?.pack?.name || 'Pack',
  }));

  res.status(200).json({
    success: true,
    data: { user: sanitized },
  });
}

export async function adjustAdminUserBalance(req, res) {
  const { id } = req.params;
  const parsed = adjustBalanceSchema.parse(req.body);
  const delta = toDecimal(parsed.amount);

  const result = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw`
      SELECT id FROM "User"
      WHERE id = ${id}
      FOR UPDATE
    `;

    if (!locked || locked.length === 0) {
      throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
    }

    const user = await tx.user.findUnique({
      where: { id },
      select: { id: true, username: true, balance: true },
    });

    const balanceBefore = toDecimal(user.balance);
    const balanceAfter = balanceBefore.add(delta).toDecimalPlaces(2);

    if (balanceAfter.lt(0)) {
      throw new AppError(
        `Adjustment would result in a negative balance (${balanceAfter.toString()} FCFA).`,
        400,
        'NEGATIVE_BALANCE_NOT_ALLOWED',
      );
    }

    const updatedUser = await tx.user.update({
      where: { id },
      data: { balance: balanceAfter },
      select: { id: true, username: true, balance: true },
    });

    const transaction = await tx.transaction.create({
      data: {
        userId: id,
        type: 'ADMIN_ADJUSTMENT',
        amount: delta.abs(),
        status: 'SUCCESS',
        provider: 'INTERNAL',
        metadata: {
          direction: delta.gte(0) ? 'CREDIT' : 'DEBIT',
          signedAmount: delta.toString(),
          reason: parsed.reason,
          adjustedByAdminId: req.user.id,
          balanceBefore: balanceBefore.toString(),
          balanceAfter: balanceAfter.toString(),
        },
      },
    });

    return { updatedUser, transaction };
  });

  res.status(200).json({
    success: true,
    data: {
      user: {
        ...result.updatedUser,
        balance: result.updatedUser.balance.toString(),
      },
      transaction: {
        ...result.transaction,
        amount: result.transaction.amount.toString(),
      },
    },
  });
}

export async function toggleAdminUserBlock(req, res) {
  const { id } = req.params;

  if (id === req.user.id) {
    throw new AppError('You cannot block your own admin account.', 400, 'SELF_BLOCK_FORBIDDEN');
  }

  const existing = await prisma.user.findUnique({
    where: { id },
    select: { id: true, username: true, isBlocked: true },
  });

  if (!existing) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { isBlocked: !existing.isBlocked },
    select: { id: true, username: true, isBlocked: true },
  });

  res.status(200).json({
    success: true,
    data: { user: updated },
  });
}

export async function toggleAdminUserFullWithdrawal(req, res) {
  const { id } = req.params;

  const existing = await prisma.user.findUnique({
    where: { id },
    select: { id: true, username: true, allowFullWithdrawal: true },
  });

  if (!existing) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  const nextValue =
    typeof req.body?.allowFullWithdrawal === 'boolean'
      ? req.body.allowFullWithdrawal
      : !existing.allowFullWithdrawal;

  const updated = await prisma.user.update({
    where: { id },
    data: { allowFullWithdrawal: nextValue },
    select: { id: true, username: true, allowFullWithdrawal: true },
  });

  res.status(200).json({
    success: true,
    data: { user: updated },
  });
}

export async function assignAdminPackToUser(req, res) {
  const { id } = req.params;
  const parsed = assignPackSchema.parse(req.body);
  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw`
      SELECT id FROM "User"
      WHERE id = ${id}
      FOR UPDATE
    `;

    if (!locked || locked.length === 0) {
      throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
    }

    const user = await tx.user.findUnique({
      where: { id },
      select: { id: true, username: true, referredById: true },
    });

    const pack = await tx.pack.findUnique({ where: { id: parsed.packId } });
    if (!pack) {
      throw new AppError('Pack not found.', 404, 'PACK_NOT_FOUND');
    }

    const plan = calculateSubscriptionPlan(pack);
    const endDate = new Date(now.getTime() + pack.durationDays * 24 * 60 * 60 * 1000);

    const subscription = await tx.userSubscription.create({
      data: {
        userId: user.id,
        packId: pack.id,
        investedAmount: plan.investedAmount,
        dailyReward: plan.dailyReward,
        totalExpectedReturn: plan.totalExpectedReturn,
        maxTotalClicks: plan.maxTotalClicks,
        status: 'ACTIVE',
        startDate: now,
        endDate,
        nextClickAvailableAt: now,
      },
    });

    await tx.transaction.create({
      data: {
        userId: user.id,
        type: 'DEPOSIT',
        amount: plan.investedAmount,
        status: 'SUCCESS',
        provider: 'INTERNAL',
        metadata: {
          assignedByAdminId: req.user.id,
          subscriptionId: subscription.id,
          packId: pack.id,
          packName: pack.name,
          note: parsed.note || 'Assigned directly by admin',
        },
      },
    });

    const firstActivation = await tx.user.updateMany({
      where: { id: user.id, hasActiveOrPastPack: false },
      data: { hasActiveOrPastPack: true },
    });

    let referralBonusCredited = false;
    const referralBonus = toDecimal(pack.referralBonus);

    if (
      parsed.triggerReferralBonus &&
      firstActivation.count === 1 &&
      user.referredById &&
      referralBonus.gt(0)
    ) {
      const priorBonus = await tx.transaction.findFirst({
        where: {
          type: 'REFERRAL_BONUS',
          status: 'SUCCESS',
          metadata: { path: ['referredUserId'], equals: user.id },
        },
        select: { id: true },
      });

      if (!priorBonus) {
        await tx.user.update({
          where: { id: user.referredById },
          data: {
            balance: { increment: referralBonus },
            totalEarned: { increment: referralBonus },
          },
        });

        await tx.transaction.create({
          data: {
            userId: user.referredById,
            type: 'REFERRAL_BONUS',
            amount: referralBonus,
            status: 'SUCCESS',
            provider: 'INTERNAL',
            metadata: {
              referredUserId: user.id,
              referredUsername: user.username,
              subscriptionId: subscription.id,
              packId: pack.id,
              packName: pack.name,
              assignedByAdminId: req.user.id,
            },
          },
        });

        referralBonusCredited = true;
      }
    }

    return {
      subscription,
      firstPackActivated: firstActivation.count === 1,
      referralBonusCredited,
    };
  });

  res.status(201).json({
    success: true,
    data: {
      subscription: {
        ...result.subscription,
        investedAmount: result.subscription.investedAmount.toString(),
        dailyReward: result.subscription.dailyReward.toString(),
        totalExpectedReturn: result.subscription.totalExpectedReturn.toString(),
        totalEarnedSoFar: result.subscription.totalEarnedSoFar.toString(),
      },
      firstPackActivated: result.firstPackActivated,
      referralBonusCredited: result.referralBonusCredited,
    },
  });
}

export async function changeAdminUserRole(req, res) {
  const { id } = req.params;
  const parsed = roleSchema.parse(req.body);

  if (id === req.user.id && parsed.role !== 'ADMIN') {
    throw new AppError('You cannot remove your own ADMIN role.', 400, 'SELF_DEMOTE_FORBIDDEN');
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { role: parsed.role },
    select: { id: true, username: true, role: true },
  });

  res.status(200).json({
    success: true,
    data: { user: updated },
  });
}

export async function resetAdminUserPassword(req, res) {
  const { id } = req.params;
  const parsed = resetPasswordSchema.parse(req.body);

  const passwordHash = await bcrypt.hash(parsed.newPassword, 12);

  await prisma.user.update({
    where: { id },
    data: { passwordHash },
  });

  res.status(200).json({
    success: true,
    data: { reset: true, userId: id },
  });
}
