import crypto from 'node:crypto';
import { z } from 'zod';
import prisma from '../config/db.js';
import { AppError } from '../middlewares/errorHandler.js';
import { initiateDeposit } from '../services/payment.service.js';
import { calculateSubscriptionPlan } from '../services/task.service.js';
import { normalizeCameroonPhone } from '../utils/phone.js';

const initiateSchema = z.object({
  packId: z.string().trim().min(1, 'packId is required.'),
  operator: z.enum(['ORANGE_MONEY', 'MTN_MOMO']),
  phone: z.union([z.string(), z.number()]).optional(),
});

export async function listActivePacks(_req, res) {
  const packs = await prisma.pack.findMany({
    where: { isActive: true },
    orderBy: { displayOrder: 'asc' },
  });

  res.status(200).json({
    success: true,
    data: {
      packs: packs.map((pack) => {
        const plan = calculateSubscriptionPlan(pack);
        return {
          ...pack,
          price: pack.price.toString(),
          referralBonus: pack.referralBonus.toString(),
          dailyReward: plan.dailyReward.toString(),
          totalExpectedReturn: plan.totalExpectedReturn.toString(),
          maxTotalClicks: plan.maxTotalClicks,
        };
      }),
    },
  });
}

export async function listMySubscriptions(req, res) {
  const subscriptions = await prisma.userSubscription.findMany({
    where: { userId: req.user.id },
    include: { pack: true },
    orderBy: { createdAt: 'desc' },
  });

  res.status(200).json({
    success: true,
    data: {
      subscriptions: subscriptions.map((sub) => ({
        ...sub,
        investedAmount: sub.investedAmount.toString(),
        dailyReward: sub.dailyReward.toString(),
        totalExpectedReturn: sub.totalExpectedReturn.toString(),
        totalEarnedSoFar: sub.totalEarnedSoFar.toString(),
        pack: {
          ...sub.pack,
          price: sub.pack.price.toString(),
          referralBonus: sub.pack.referralBonus.toString(),
        },
      })),
    },
  });
}

export async function getSubscriptionStatus(req, res) {
  const subscription = await prisma.userSubscription.findFirst({
    where: { id: req.params.id, userId: req.user.id },
    include: { pack: true },
  });

  if (!subscription) {
    throw new AppError('Subscription not found.', 404, 'SUBSCRIPTION_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: {
      subscription: {
        ...subscription,
        investedAmount: subscription.investedAmount.toString(),
        dailyReward: subscription.dailyReward.toString(),
        totalExpectedReturn: subscription.totalExpectedReturn.toString(),
        totalEarnedSoFar: subscription.totalEarnedSoFar.toString(),
        pack: {
          ...subscription.pack,
          price: subscription.pack.price.toString(),
          referralBonus: subscription.pack.referralBonus.toString(),
        },
      },
    },
  });
}

export async function initiateSubscription(req, res) {
  const parsed = initiateSchema.parse(req.body);
  const paymentPhone = normalizeCameroonPhone(parsed.phone ?? req.user.phone);

  const settings = await prisma.siteSetting.findUnique({
    where: { id: 1 },
    select: { maintenanceMode: true },
  });

  if (settings?.maintenanceMode && req.user.role !== 'ADMIN') {
    throw new AppError(
      'Platform is currently in maintenance mode.',
      503,
      'MAINTENANCE_MODE',
    );
  }

  const externalRef = `SUB-${crypto.randomUUID()}`;

  const { pack, subscription, transaction } = await prisma.$transaction(async (tx) => {
    const foundPack = await tx.pack.findFirst({
      where: { id: parsed.packId, isActive: true },
    });

    if (!foundPack) {
      throw new AppError('Pack not found or inactive.', 404, 'PACK_NOT_FOUND');
    }

    const plan = calculateSubscriptionPlan(foundPack);

    // Multi-pack and duplicate-pack subscriptions are intentionally allowed
    const createdSub = await tx.userSubscription.create({
      data: {
        userId: req.user.id,
        packId: foundPack.id,
        investedAmount: plan.investedAmount,
        dailyReward: plan.dailyReward,
        totalExpectedReturn: plan.totalExpectedReturn,
        maxTotalClicks: plan.maxTotalClicks,
        status: 'PENDING_PAYMENT',
      },
    });

    const createdTx = await tx.transaction.create({
      data: {
        userId: req.user.id,
        type: 'DEPOSIT',
        amount: plan.investedAmount,
        status: 'PENDING',
        provider: parsed.operator,
        externalRef,
        metadata: {
          subscriptionId: createdSub.id,
          packId: foundPack.id,
          packName: foundPack.name,
          operator: parsed.operator,
          phone: paymentPhone,
        },
      },
    });

    return { pack: foundPack, subscription: createdSub, transaction: createdTx };
  });

  let paymentResult;
  try {
    paymentResult = await initiateDeposit({
      amount: pack.price.toString(),
      phone: paymentPhone,
      operator: parsed.operator,
      externalRef,
      description: `Souscription ${pack.name}`,
      user: req.user,
    });
  } catch (err) {
    await prisma.$transaction([
      prisma.transaction.update({
        where: { id: transaction.id },
        data: { status: 'FAILED' },
      }),
      prisma.userSubscription.update({
        where: { id: subscription.id },
        data: { status: 'CANCELLED' },
      }),
    ]);
    throw err;
  }

  await prisma.transaction.update({
    where: { id: transaction.id },
    data: {
      metadata: {
        ...(transaction.metadata || {}),
        aggregator: paymentResult.provider,
        providerRef: paymentResult.providerRef,
      },
    },
  });

  res.status(201).json({
    success: true,
    data: {
      subscription: {
        ...subscription,
        investedAmount: subscription.investedAmount.toString(),
        dailyReward: subscription.dailyReward.toString(),
        totalExpectedReturn: subscription.totalExpectedReturn.toString(),
        totalEarnedSoFar: subscription.totalEarnedSoFar.toString(),
      },
      transaction: {
        id: transaction.id,
        externalRef: transaction.externalRef,
        amount: transaction.amount.toString(),
        status: transaction.status,
        provider: transaction.provider,
      },
      payment: paymentResult,
    },
  });
}
