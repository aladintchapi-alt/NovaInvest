import { z } from 'zod';
import prisma from '../../config/db.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { processDepositTransaction } from '../../services/subscription.service.js';

const listSubsSchema = z.object({
  status: z.enum(['PENDING_PAYMENT', 'ACTIVE', 'COMPLETED', 'CANCELLED']).optional(),
  packId: z.string().trim().optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export async function listAdminSubscriptions(req, res) {
  const { status, packId, search, page, limit } = listSubsSchema.parse(req.query);

  const where = {
    startDate: { not: null },
    status: status ? status : { not: 'PENDING_PAYMENT' },
    ...(packId && { packId }),
    ...(search && {
      OR: [
        { user: { username: { contains: search, mode: 'insensitive' } } },
        { user: { phone: { contains: search, mode: 'insensitive' } } },
        { pack: { name: { contains: search, mode: 'insensitive' } } },
      ],
    }),
  };

  const [total, subscriptions] = await Promise.all([
    prisma.userSubscription.count({ where }),
    prisma.userSubscription.findMany({
      where,
      include: {
        user: { select: { id: true, username: true, phone: true } },
        pack: {
          select: {
            id: true,
            name: true,
            durationDays: true,
            dailyClicksRequired: true,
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
      subscriptions: subscriptions.map((s) => ({
        ...s,
        investedAmount: s.investedAmount.toString(),
        dailyReward: s.dailyReward.toString(),
        totalExpectedReturn: s.totalExpectedReturn.toString(),
        totalEarnedSoFar: s.totalEarnedSoFar.toString(),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
}

export async function activateAdminSubscription(req, res) {
  const { id } = req.params;

  const sub = await prisma.userSubscription.findUnique({
    where: { id },
    include: { pack: true },
  });

  if (!sub) {
    throw new AppError('Subscription not found.', 404, 'SUBSCRIPTION_NOT_FOUND');
  }
  if (sub.status !== 'PENDING_PAYMENT') {
    throw new AppError(
      `Subscription is already ${sub.status}.`,
      409,
      'SUBSCRIPTION_NOT_PENDING',
    );
  }

  const pendingTx = await prisma.transaction.findFirst({
    where: {
      userId: sub.userId,
      type: 'DEPOSIT',
      status: 'PENDING',
      metadata: { path: ['subscriptionId'], equals: sub.id },
    },
  });

  if (pendingTx) {
    const result = await processDepositTransaction({
      transactionId: pendingTx.id,
      status: 'SUCCESS',
      aggregator: 'ADMIN_MANUAL',
      extraMetadata: {
        via: 'ADMIN_SUBSCRIPTION_ACTIVATE',
        validatedByAdminId: req.user.id,
      },
    });
    return res.status(200).json({ success: true, data: result });
  }

  const now = new Date();
  const endDate = new Date(now.getTime() + sub.pack.durationDays * 24 * 60 * 60 * 1000);

  const updated = await prisma.userSubscription.update({
    where: { id: sub.id },
    data: {
      status: 'ACTIVE',
      startDate: now,
      endDate,
      nextClickAvailableAt: now,
    },
  });

  await prisma.user.updateMany({
    where: { id: sub.userId, hasActiveOrPastPack: false },
    data: { hasActiveOrPastPack: true },
  });

  return res.status(200).json({
    success: true,
    data: { subscriptionId: updated.id, status: updated.status },
  });
}

export async function cancelAdminSubscription(req, res) {
  const { id } = req.params;

  const sub = await prisma.userSubscription.findUnique({ where: { id } });
  if (!sub) {
    throw new AppError('Subscription not found.', 404, 'SUBSCRIPTION_NOT_FOUND');
  }
  if (sub.status === 'COMPLETED' || sub.status === 'CANCELLED') {
    throw new AppError(
      `Cannot cancel a ${sub.status} subscription.`,
      409,
      'SUBSCRIPTION_CANNOT_CANCEL',
    );
  }

  const updated = await prisma.userSubscription.update({
    where: { id },
    data: {
      status: 'CANCELLED',
      nextClickAvailableAt: null,
    },
  });

  res.status(200).json({
    success: true,
    data: { subscriptionId: updated.id, status: updated.status },
  });
}

export async function resetSubscriptionCooldown(req, res) {
  const { id } = req.params;

  const sub = await prisma.userSubscription.findUnique({ where: { id } });
  if (!sub) {
    throw new AppError('Subscription not found.', 404, 'SUBSCRIPTION_NOT_FOUND');
  }
  if (sub.status !== 'ACTIVE') {
    throw new AppError('Only ACTIVE subscriptions can reset cooldown.', 400, 'NOT_ACTIVE');
  }

  const now = new Date();
  const updated = await prisma.userSubscription.update({
    where: { id },
    data: { nextClickAvailableAt: now },
  });

  res.status(200).json({
    success: true,
    data: { subscriptionId: updated.id, nextClickAvailableAt: updated.nextClickAvailableAt },
  });
}
