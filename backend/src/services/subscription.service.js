import prisma from '../config/db.js';
import { AppError } from '../middlewares/errorHandler.js';
import { toDecimal } from './task.service.js';

/**
 * Atomically finalizes a PENDING deposit transaction, activates its linked
 * subscription (if any), unlocks `hasActiveOrPastPack`, and credits the
 * referrer's `referralBonus` on first pack activation.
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

    const updatedTx = await tx.transaction.update({
      where: { id: txRecord.id },
      data: {
        status,
        metadata: {
          ...existingMeta,
          ...(aggregator && { aggregator }),
          ...(providerRef && { providerRef }),
          ...extraMetadata,
          processedAt: now.toISOString(),
        },
      },
    });

    const subscriptionId = existingMeta.subscriptionId || null;
    if (!subscriptionId) {
      return {
        alreadyProcessed: false,
        status: updatedTx.status,
        transactionId: updatedTx.id,
        subscriptionId: null,
      };
    }

    await tx.$queryRaw`
      SELECT id FROM "UserSubscription"
      WHERE id = ${subscriptionId}
      FOR UPDATE
    `;

    const subscription = await tx.userSubscription.findUnique({
      where: { id: subscriptionId },
      include: { pack: true },
    });

    if (!subscription) {
      throw new AppError('Linked subscription not found.', 404, 'SUBSCRIPTION_NOT_FOUND');
    }

    if (status !== 'SUCCESS') {
      if (subscription.status === 'PENDING_PAYMENT') {
        await tx.userSubscription.update({
          where: { id: subscription.id },
          data: { status: 'CANCELLED' },
        });
      }
      return {
        alreadyProcessed: false,
        status: 'FAILED',
        transactionId: updatedTx.id,
        subscriptionId: subscription.id,
      };
    }

    const endDate = new Date(
      now.getTime() + subscription.pack.durationDays * 24 * 60 * 60 * 1000,
    );

    if (subscription.status === 'PENDING_PAYMENT') {
      await tx.userSubscription.update({
        where: { id: subscription.id },
        data: {
          status: 'ACTIVE',
          startDate: now,
          endDate,
          nextClickAvailableAt: now,
        },
      });
    }

    // Atomically mark first pack activation so referral bonus is paid at most once
    const firstPackActivation = await tx.user.updateMany({
      where: { id: txRecord.userId, hasActiveOrPastPack: false },
      data: { hasActiveOrPastPack: true },
    });

    let referralBonusCredited = false;
    const referralBonus = toDecimal(subscription.pack.referralBonus);

    if (firstPackActivation.count === 1 && referralBonus.gt(0)) {
      const subscriber = await tx.user.findUnique({
        where: { id: txRecord.userId },
        select: { id: true, username: true, referredById: true },
      });

      if (subscriber?.referredById) {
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
