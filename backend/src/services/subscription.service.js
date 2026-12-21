import prisma from '../config/db.js';
import { AppError } from '../middlewares/errorHandler.js';
import { calculateSubscriptionPlan, toDecimal } from './task.service.js';

/**
 * Atomically finalizes a PENDING deposit transaction.
 * - On failure/cancel: marks transaction FAILED and deletes any legacy unpaid PENDING_PAYMENT subscription.
 * - On success: activates legacy pending subscription OR creates the ACTIVE subscription directly,
 *   unlocks `hasActiveOrPastPack`, and credits the referrer's `referralBonus` STRICTLY ONCE on the
 *   referred user's very first activated pack.
 */
export async function processDepositTransaction({
  transactionId = null,
  externalRef = null,
  status = 'SUCCESS',
  paidAmount = null,
  aggregator = null,
  providerRef = null,
  extraMetadata = {},
}) {
  if (!transactionId && !externalRef) {
    throw new AppError('transactionId or externalRef is required.', 400, 'MISSING_TX_IDENTIFIER');
  }

  return prisma.$transaction(async (tx) => {
    const lockedRows = transactionId
      ? await tx.$queryRaw`
          SELECT id FROM "Transaction"
          WHERE id = ${transactionId}
          FOR UPDATE
        `
      : await tx.$queryRaw`
          SELECT id FROM "Transaction"
          WHERE "externalRef" = ${externalRef}
          FOR UPDATE
        `;

    if (!lockedRows || lockedRows.length === 0) {
      throw new AppError('Transaction not found.', 404, 'TRANSACTION_NOT_FOUND');
    }

    const txRecord = await tx.transaction.findUnique({
      where: transactionId ? { id: transactionId } : { externalRef },
    });

    if (!txRecord) {
      throw new AppError('Transaction not found.', 404, 'TRANSACTION_NOT_FOUND');
    }

    if (txRecord.type !== 'DEPOSIT') {
      throw new AppError('Only DEPOSIT transactions can be validated.', 400, 'INVALID_TRANSACTION_TYPE');
    }

    if (txRecord.status !== 'PENDING') {
      return {
        alreadyProcessed: true,
        status: txRecord.status,
        transactionId: txRecord.id,
      };
    }

    if (
      status === 'SUCCESS' &&
      paidAmount !== null &&
      paidAmount !== undefined &&
      toDecimal(paidAmount).lt(toDecimal(txRecord.amount))
    ) {
      throw new AppError('Paid amount is less than expected.', 400, 'AMOUNT_MISMATCH');
    }

    const now = new Date();
    const existingMeta =
      typeof txRecord.metadata === 'object' && txRecord.metadata !== null
        ? txRecord.metadata
        : {};

    const legacySubId = existingMeta.subscriptionId || null;

    if (status !== 'SUCCESS') {
      // Mark the payment transaction FAILED so checkout polling terminates cleanly.
      // Remove any unpaid legacy PENDING_PAYMENT subscription so no ghost CANCELLED row remains.
      const updatedTx = await tx.transaction.update({
        where: { id: txRecord.id },
        data: {
          status: 'FAILED',
          metadata: {
            ...existingMeta,
            ...(aggregator && { aggregator }),
            ...(providerRef && { providerRef }),
            ...extraMetadata,
            processedAt: now.toISOString(),
          },
        },
      });

      if (legacySubId) {
        const legacySub = await tx.userSubscription.findUnique({
          where: { id: legacySubId },
          select: { id: true, status: true },
        });
        if (legacySub && legacySub.status === 'PENDING_PAYMENT') {
          await tx.userSubscription.delete({ where: { id: legacySub.id } });
        }
      }

      return {
        alreadyProcessed: false,
        status: 'FAILED',
        transactionId: updatedTx.id,
        subscriptionId: null,
      };
    }

    let subscription = null;
    if (legacySubId) {
      await tx.$queryRaw`
        SELECT id FROM "UserSubscription"
        WHERE id = ${legacySubId}
        FOR UPDATE
      `;

      const existingSub = await tx.userSubscription.findUnique({
        where: { id: legacySubId },
        include: { pack: true },
      });

      if (existingSub) {
        const endDate = new Date(
          now.getTime() + existingSub.pack.durationDays * 24 * 60 * 60 * 1000,
        );
        if (existingSub.status === 'PENDING_PAYMENT') {
          subscription = await tx.userSubscription.update({
            where: { id: existingSub.id },
            data: {
              status: 'ACTIVE',
              startDate: now,
              endDate,
              nextClickAvailableAt: now,
            },
            include: { pack: true },
          });
        } else {
          subscription = existingSub;
        }
      }
    }

    if (!subscription && existingMeta.packId) {
      const pack = await tx.pack.findUnique({ where: { id: existingMeta.packId } });
      if (!pack) {
        throw new AppError('Linked pack not found.', 404, 'PACK_NOT_FOUND');
      }

      const plan = calculateSubscriptionPlan(pack);
      const endDate = new Date(now.getTime() + pack.durationDays * 24 * 60 * 60 * 1000);

      subscription = await tx.userSubscription.create({
        data: {
          userId: txRecord.userId,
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
        include: { pack: true },
      });
    }

    const updatedTx = await tx.transaction.update({
      where: { id: txRecord.id },
      data: {
        status: 'SUCCESS',
        metadata: {
          ...existingMeta,
          ...(subscription && {
            subscriptionId: subscription.id,
            packId: subscription.pack.id,
            packName: subscription.pack.name,
          }),
          ...(aggregator && { aggregator }),
          ...(providerRef && { providerRef }),
          ...extraMetadata,
          processedAt: now.toISOString(),
        },
      },
    });

    if (!subscription) {
      return {
        alreadyProcessed: false,
        status: updatedTx.status,
        transactionId: updatedTx.id,
        subscriptionId: null,
      };
    }

    // Double-lock strictly one-time referral bonus per referred user
    const firstPackActivation = await tx.user.updateMany({
      where: { id: txRecord.userId, hasActiveOrPastPack: false },
      data: { hasActiveOrPastPack: true },
    });

    let referralBonusCredited = false;
    const referralBonus = toDecimal(subscription.pack.referralBonus);

    if (firstPackActivation.count === 1 && referralBonus.gt(0)) {
      const [subscriber, priorBonus] = await Promise.all([
        tx.user.findUnique({
          where: { id: txRecord.userId },
          select: { id: true, username: true, referredById: true },
        }),
        tx.transaction.findFirst({
          where: {
            type: 'REFERRAL_BONUS',
            status: 'SUCCESS',
            metadata: { path: ['referredUserId'], equals: txRecord.userId },
          },
          select: { id: true },
        }),
      ]);

      if (subscriber?.referredById && !priorBonus) {
        await tx.user.update({
          where: { id: subscriber.referredById },
          data: {
            balance: { increment: referralBonus },
            totalEarned: { increment: referralBonus },
          },
        });

        await tx.transaction.create({
          data: {
            userId: subscriber.referredById,
            type: 'REFERRAL_BONUS',
            amount: referralBonus,
            status: 'SUCCESS',
            provider: 'INTERNAL',
            metadata: {
              referredUserId: subscriber.id,
              referredUsername: subscriber.username,
              subscriptionId: subscription.id,
              packId: subscription.pack.id,
              packName: subscription.pack.name,
            },
          },
        });

        referralBonusCredited = true;
      }
    }

    return {
      alreadyProcessed: false,
      status: 'SUCCESS',
      transactionId: updatedTx.id,
      subscriptionId: subscription.id,
      firstPackActivated: firstPackActivation.count === 1,
      referralBonusCredited,
    };
  });
}
