import { Prisma } from '../../generated/prisma/client.ts';
import prisma from '../config/db.js';
import { AppError } from '../middlewares/errorHandler.js';

const HOURS_24_MS = 24 * 60 * 60 * 1000;

/**
 * Converts a numeric or string FCFA amount to a Prisma.Decimal rounded to 2 decimal places.
 */
export function toDecimal(value) {
  return new Prisma.Decimal(value).toDecimalPlaces(2);
}

/**
 * Computes subscription financial targets from a Pack using Decimal precision.
 * `bonusPercent = 300` means +300% profit on top of invested principal (e.g. 3000 + 9000 = 12000).
 */
export function calculateSubscriptionPlan(pack) {
  const investedAmount = toDecimal(pack.price);
  const profitMultiplier = new Prisma.Decimal(100).add(pack.bonusPercent).div(100);
  const totalExpectedReturn = investedAmount
    .mul(profitMultiplier)
    .toDecimalPlaces(2);
  const dailyReward = totalExpectedReturn
    .div(pack.durationDays)
    .toDecimalPlaces(2);
  const maxTotalClicks = pack.durationDays * pack.dailyClicksRequired;

  return {
    investedAmount,
    totalExpectedReturn,
    dailyReward,
    maxTotalClicks,
  };
}

/**
 * Computes the exact FCFA reward for a click (`dailyReward / dailyClicksRequired`, e.g. 1/6 = ~16.67%).
 * On the 6th click of the cycle, adjusts the remainder so the 6 clicks equal `dailyReward` exactly.
 */
export function calculateClickReward(subscription, dailyClicksRequired = 6) {
  const dailyReward = toDecimal(subscription.dailyReward);
  const clickNumberOfDay = (subscription.totalClicksCompleted % dailyClicksRequired) + 1;
  const baseReward = dailyReward.div(dailyClicksRequired).toDecimalPlaces(2);

  let amountEarned;
  if (clickNumberOfDay === dailyClicksRequired) {
    amountEarned = dailyReward
      .sub(baseReward.mul(dailyClicksRequired - 1))
      .toDecimalPlaces(2);
  } else {
    amountEarned = baseReward;
  }

  // Final safety adjustment on the very last click of the subscription
  const isFinalSubscriptionClick =
    subscription.totalClicksCompleted + 1 >= subscription.maxTotalClicks;
  if (isFinalSubscriptionClick) {
    const remainingTotal = toDecimal(subscription.totalExpectedReturn)
      .sub(toDecimal(subscription.totalEarnedSoFar))
      .toDecimalPlaces(2);
    if (remainingTotal.gt(0)) {
      amountEarned = remainingTotal;
    }
  }

  return {
    clickNumberOfDay,
    amountEarned,
  };
}

/**
 * Computes the next eligible click timestamp based on the pack's cooldown hours.
 */
export function computeNextClickAvailableAt(fromDate, cooldownHours) {
  return new Date(fromDate.getTime() + cooldownHours * 60 * 60 * 1000);
}

/**
 * Evaluates current click eligibility and remaining wait time in seconds for a subscription.
 */
export function evaluateClickState({
  subscription,
  pack,
  clicksLast24h,
  oldestClickLast24h,
  now = new Date(),
}) {
  if (subscription.status !== 'ACTIVE') {
    return {
      canClick: false,
      secondsRemaining: 0,
      reason: `SUBSCRIPTION_${subscription.status}`,
    };
  }

  if (subscription.totalClicksCompleted >= subscription.maxTotalClicks) {
    return {
      canClick: false,
      secondsRemaining: 0,
      reason: 'MAX_CLICKS_REACHED',
    };
  }

  let cooldownUnlockAt = null;
  if (subscription.nextClickAvailableAt && now < new Date(subscription.nextClickAvailableAt)) {
    cooldownUnlockAt = new Date(subscription.nextClickAvailableAt);
  }

  let dailyLimitUnlockAt = null;
  if (clicksLast24h >= pack.dailyClicksRequired && oldestClickLast24h) {
    const candidate = new Date(new Date(oldestClickLast24h).getTime() + HOURS_24_MS);
    if (now < candidate) {
      dailyLimitUnlockAt = candidate;
    }
  }

  const unlockAt = [cooldownUnlockAt, dailyLimitUnlockAt]
    .filter(Boolean)
    .sort((a, b) => b.getTime() - a.getTime())[0];

  if (unlockAt) {
    const secondsRemaining = Math.max(1, Math.ceil((unlockAt.getTime() - now.getTime()) / 1000));
    return {
      canClick: false,
      secondsRemaining,
      nextClickAvailableAt: unlockAt,
      reason: dailyLimitUnlockAt ? 'DAILY_LIMIT_REACHED' : 'COOLDOWN_ACTIVE',
    };
  }

  return {
    canClick: true,
    secondsRemaining: 0,
    nextClickAvailableAt: now,
    reason: null,
  };
}

/**
 * Returns user's subscriptions enriched with exact countdown seconds, daily clicks /6, next reward, and progression.
 */
export async function getUserTaskPacks(userId) {
  const now = new Date();
  const windowStart = new Date(now.getTime() - HOURS_24_MS);

  const subscriptions = await prisma.userSubscription.findMany({
    where: {
      userId,
      status: { in: ['ACTIVE', 'COMPLETED'] },
    },
    include: {
      pack: true,
      clickLogs: {
        where: { createdAt: { gt: windowStart } },
        orderBy: { createdAt: 'asc' },
        select: { id: true, createdAt: true },
      },
    },
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
  });

  return subscriptions.map((sub) => {
    const clicksToday = Math.min(sub.clickLogs.length, sub.pack.dailyClicksRequired);
    const oldestClick = sub.clickLogs[0]?.createdAt || null;
    const state = evaluateClickState({
      subscription: sub,
      pack: sub.pack,
      clicksLast24h: sub.clickLogs.length,
      oldestClickLast24h: oldestClick,
      now,
    });

    const nextReward =
      sub.status === 'ACTIVE' && sub.totalClicksCompleted < sub.maxTotalClicks
        ? calculateClickReward(sub, sub.pack.dailyClicksRequired)
        : { clickNumberOfDay: null, amountEarned: toDecimal(0) };

    const progressPercent =
      sub.maxTotalClicks > 0
        ? Number(((sub.totalClicksCompleted / sub.maxTotalClicks) * 100).toFixed(2))
        : 0;

    return {
      subscriptionId: sub.id,
      status: sub.status,
      pack: {
        id: sub.pack.id,
        name: sub.pack.name,
        slug: sub.pack.slug,
        badgeColor: sub.pack.badgeColor,
        imageUrl: sub.pack.imageUrl,
        dailyClicksRequired: sub.pack.dailyClicksRequired,
        clickCooldownHours: sub.pack.clickCooldownHours,
        durationDays: sub.pack.durationDays,
      },
      investedAmount: sub.investedAmount.toString(),
      dailyReward: sub.dailyReward.toString(),
      totalExpectedReturn: sub.totalExpectedReturn.toString(),
      totalEarnedSoFar: sub.totalEarnedSoFar.toString(),
      nextClickReward: nextReward.amountEarned.toString(),
      nextClickNumberOfDay: nextReward.clickNumberOfDay,
      clicksToday,
      dailyClicksRequired: sub.pack.dailyClicksRequired,
      totalClicksCompleted: sub.totalClicksCompleted,
      maxTotalClicks: sub.maxTotalClicks,
      progressPercent,
      canClick: state.canClick,
      secondsRemaining: state.secondsRemaining,
      blockReason: state.reason,
      lastClickAt: sub.lastClickAt,
      nextClickAvailableAt: state.nextClickAvailableAt,
      startDate: sub.startDate,
      endDate: sub.endDate,
      createdAt: sub.createdAt,
    };
  });
}

/**
 * Executes a task click inside a serializable/row-locked Prisma transaction to prevent race-condition exploits.
 */
export async function executeTaskClick(userId, subscriptionId) {
  const now = new Date();
  const windowStart = new Date(now.getTime() - HOURS_24_MS);

  const [settings, userRecord] = await Promise.all([
    prisma.siteSetting.findUnique({
      where: { id: 1 },
      select: { maintenanceMode: true },
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    }),
  ]);

  if (settings?.maintenanceMode && userRecord?.role !== 'ADMIN') {
    throw new AppError('Platform is currently in maintenance mode.', 503, 'MAINTENANCE_MODE');
  }

  return prisma.$transaction(async (tx) => {
    // Row-level lock on the subscription to serialize concurrent click attempts
    const lockedRows = await tx.$queryRaw`
      SELECT id FROM "UserSubscription"
      WHERE id = ${subscriptionId} AND "userId" = ${userId}
      FOR UPDATE
    `;

    if (!lockedRows || lockedRows.length === 0) {
      throw new AppError('Subscription not found.', 404, 'SUBSCRIPTION_NOT_FOUND');
    }

    const subscription = await tx.userSubscription.findUnique({
      where: { id: subscriptionId },
      include: { pack: true },
    });

    if (!subscription || subscription.userId !== userId) {
      throw new AppError('Subscription not found.', 404, 'SUBSCRIPTION_NOT_FOUND');
    }

    if (subscription.status !== 'ACTIVE') {
      throw new AppError('This subscription is not active.', 400, 'SUBSCRIPTION_NOT_ACTIVE');
    }

    if (subscription.totalClicksCompleted >= subscription.maxTotalClicks) {
      throw new AppError('All tasks for this pack have already been completed.', 400, 'MAX_CLICKS_REACHED');
    }

    const recentClicks = await tx.clickLog.findMany({
      where: {
        subscriptionId,
        createdAt: { gt: windowStart },
      },
      orderBy: { createdAt: 'asc' },
      select: { id: true, createdAt: true },
    });

    const clickState = evaluateClickState({
      subscription,
      pack: subscription.pack,
      clicksLast24h: recentClicks.length,
      oldestClickLast24h: recentClicks[0]?.createdAt || null,
      now,
    });

    if (!clickState.canClick) {
      throw new AppError(
        clickState.reason === 'DAILY_LIMIT_REACHED'
          ? 'Daily limit of 6 clicks per 24h reached for this pack.'
          : 'Cooldown active before the next click.',
        429,
        clickState.reason,
        {
          secondsRemaining: clickState.secondsRemaining,
          nextClickAvailableAt: clickState.nextClickAvailableAt,
          dailyClicksRequired: subscription.pack.dailyClicksRequired,
        },
      );
    }

    const { clickNumberOfDay, amountEarned } = calculateClickReward(
      subscription,
      subscription.pack.dailyClicksRequired,
    );

    const newTotalClicks = subscription.totalClicksCompleted + 1;
    const isCompleted = newTotalClicks >= subscription.maxTotalClicks;
    const nextClickAvailableAt = isCompleted
      ? null
      : computeNextClickAvailableAt(now, subscription.pack.clickCooldownHours);

    const clickLog = await tx.clickLog.create({
      data: {
        subscriptionId: subscription.id,
        userId,
        amountEarned,
        clickNumberOfDay,
      },
    });

    const updatedSubscription = await tx.userSubscription.update({
      where: { id: subscription.id },
      data: {
        totalEarnedSoFar: { increment: amountEarned },
        totalClicksCompleted: newTotalClicks,
        clicksInCurrentCycle: clickNumberOfDay,
        lastClickAt: now,
        nextClickAvailableAt,
        status: isCompleted ? 'COMPLETED' : 'ACTIVE',
      },
    });

    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: {
        balance: { increment: amountEarned },
        totalEarned: { increment: amountEarned },
      },
      select: {
        id: true,
        balance: true,
        totalEarned: true,
      },
    });

    await tx.transaction.create({
      data: {
        userId,
        type: 'TASK_REWARD',
        amount: amountEarned,
        status: 'SUCCESS',
        provider: 'INTERNAL',
        metadata: {
          subscriptionId: subscription.id,
          packId: subscription.packId,
          packName: subscription.pack.name,
          clickLogId: clickLog.id,
          clickNumberOfDay,
          totalClicksCompleted: newTotalClicks,
        },
      },
    });

    const secondsRemaining = nextClickAvailableAt
      ? Math.max(1, Math.ceil((nextClickAvailableAt.getTime() - now.getTime()) / 1000))
      : 0;

    return {
      clickLog: {
        id: clickLog.id,
        amountEarned: amountEarned.toString(),
        clickNumberOfDay,
        createdAt: clickLog.createdAt,
      },
      subscription: {
        id: updatedSubscription.id,
        status: updatedSubscription.status,
        totalClicksCompleted: updatedSubscription.totalClicksCompleted,
        maxTotalClicks: updatedSubscription.maxTotalClicks,
        clicksToday: Math.min(recentClicks.length + 1, subscription.pack.dailyClicksRequired),
        dailyClicksRequired: subscription.pack.dailyClicksRequired,
        totalEarnedSoFar: updatedSubscription.totalEarnedSoFar.toString(),
        totalExpectedReturn: updatedSubscription.totalExpectedReturn.toString(),
        nextClickAvailableAt: updatedSubscription.nextClickAvailableAt,
        secondsRemaining,
      },
      wallet: {
        balance: updatedUser.balance.toString(),
        totalEarned: updatedUser.totalEarned.toString(),
      },
    };
  });
}
