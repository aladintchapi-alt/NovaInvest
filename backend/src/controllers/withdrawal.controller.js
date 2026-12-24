import { z } from 'zod';
import prisma from '../config/db.js';
import { AppError } from '../middlewares/errorHandler.js';
import { toDecimal } from '../services/task.service.js';
import { notifyAdminsWithdrawal } from '../services/whatsapp.service.js';
import { normalizeCameroonPhone } from '../utils/phone.js';
import {
  computeMaxWithdrawable,
  ensureWithdrawalAutoReactivation,
  serializeWithdrawalServiceStatus,
} from '../services/withdrawalStatus.service.js';

const withdrawalRequestSchema = z.object({
  amount: z.union([z.number(), z.string()]).transform((val) => {
    const num = Number(val);
    if (!Number.isFinite(num) || num <= 0) {
      throw new AppError('Withdrawal amount must be a positive number.', 400, 'INVALID_AMOUNT');
    }
    return toDecimal(num);
  }),
  operator: z.enum(['ORANGE_MONEY', 'MTN_MOMO']),
  recipientPhone: z.union([z.string(), z.number()]),
  recipientAccountName: z
    .string()
    .trim()
    .min(2, 'Recipient account name is required.')
    .max(100, 'Recipient account name is too long.'),
});

/**
 * Computes the UTC timestamp corresponding to 00:00:00 today in Africa/Douala (UTC+1).
 */
function getDoualaStartOfDayUtc(now = new Date()) {
  const offsetMs = 60 * 60 * 1000;
  const local = new Date(now.getTime() + offsetMs);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - offsetMs);
}

export async function listMyWithdrawals(req, res) {
  const dayStart = getDoualaStartOfDayUtc();

  const [settings, currentUser, withdrawals, todayCount] = await Promise.all([
    ensureWithdrawalAutoReactivation(),
    prisma.user.findUnique({
      where: { id: req.user.id },
      select: { balance: true, allowFullWithdrawal: true },
    }),
    prisma.withdrawalRequest.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.withdrawalRequest.count({
      where: {
        userId: req.user.id,
        status: { in: ['PENDING', 'APPROVED'] },
        createdAt: { gte: dayStart },
      },
    }),
  ]);

  const minWithdrawal = toDecimal(settings?.minWithdrawal ?? 1000);
  const availableBalance = toDecimal(currentUser?.balance ?? 0);
  const showRules = Boolean(settings?.showWithdrawalRulesToClient);
  const canEmptyAccount = Boolean(
    settings?.allowFullWithdrawalGlobal || currentUser?.allowFullWithdrawal,
  );
  const capInfo = computeMaxWithdrawable(availableBalance, minWithdrawal, {
    allowFullWithdrawal: canEmptyAccount,
  });
  const maxWithdrawalsPerDay = settings?.maxWithdrawalsPerDay ?? 2;

  res.status(200).json({
    success: true,
    data: {
      minWithdrawal: minWithdrawal.toString(),
      maxWithdrawalsPerDay,
      withdrawalsUsedToday: todayCount,
      withdrawalsRemainingToday: Math.max(0, maxWithdrawalsPerDay - todayCount),
      withdrawalFeePercent: (settings?.withdrawalFeePercent ?? toDecimal(0)).toString(),
      availableBalance: availableBalance.toString(),
      maxWithdrawableAmount: capInfo.maxWithdrawable.toString(),
      withdrawalCapActive: capInfo.capActive,
      withdrawalCapPercent: showRules ? capInfo.capPercent : null,
      withdrawalCapThreshold: showRules ? capInfo.capThreshold.toString() : null,
      allowFullWithdrawal: canEmptyAccount,
      ...serializeWithdrawalServiceStatus(settings, { forClient: true }),
      withdrawals: withdrawals.map(({ whatsappNotified: _wa, ...w }) => ({
        ...w,
        amount: w.amount.toString(),
      })),
    },
  });
}

export async function requestWithdrawal(req, res) {
  const parsed = withdrawalRequestSchema.parse(req.body);
  const recipientPhone = normalizeCameroonPhone(parsed.recipientPhone);
  const amount = parsed.amount;
  const dayStart = getDoualaStartOfDayUtc();

  // Trigger any elapsed scheduled auto-reactivation before validating inside tx
  await ensureWithdrawalAutoReactivation();

  const { withdrawal, user, remainingBalance } = await prisma.$transaction(async (tx) => {
    // Row lock on User to prevent concurrent double-spend withdrawals
    await tx.$queryRaw`
      SELECT id FROM "User"
      WHERE id = ${req.user.id}
      FOR UPDATE
    `;

    const lockedUser = await tx.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        username: true,
        phone: true,
        role: true,
        balance: true,
        allowFullWithdrawal: true,
        isBlocked: true,
      },
    });

    if (!lockedUser || lockedUser.isBlocked) {
      throw new AppError('Account unavailable for withdrawals.', 403, 'ACCOUNT_BLOCKED');
    }

    const settings = await tx.siteSetting.findUnique({
      where: { id: 1 },
      select: {
        minWithdrawal: true,
        maxWithdrawalsPerDay: true,
        withdrawalFeePercent: true,
        maintenanceMode: true,
        withdrawalsEnabled: true,
        withdrawalsDisabledReason: true,
        withdrawalsDisabledReasonKey: true,
        withdrawalsReenableAt: true,
        withdrawalsShowCountdownToClient: true,
        showWithdrawalRulesToClient: true,
        allowFullWithdrawalGlobal: true,
      },
    });

    if (settings?.maintenanceMode && lockedUser.role !== 'ADMIN') {
      throw new AppError('Platform is currently in maintenance mode.', 503, 'MAINTENANCE_MODE');
    }

    const pauseStillActive =
      settings?.withdrawalsEnabled === false &&
      (!settings.withdrawalsReenableAt || new Date(settings.withdrawalsReenableAt) > new Date());
    if (pauseStillActive) {
      const showCountdown = settings.withdrawalsShowCountdownToClient !== false;
      throw new AppError(
        settings.withdrawalsDisabledReason || 'Le service de retrait est momentanément indisponible.',
        503,
        'WITHDRAWALS_DISABLED',
        {
          reason: settings.withdrawalsDisabledReason || null,
          reasonKey: settings.withdrawalsDisabledReasonKey || 'HIGH_DEMAND_SATURATION',
          reenableAt:
            showCountdown && settings.withdrawalsReenableAt
              ? new Date(settings.withdrawalsReenableAt).toISOString()
              : null,
        },
      );
    }

    const minWithdrawal = toDecimal(settings?.minWithdrawal ?? 1000);
    const maxWithdrawalsPerDay = settings?.maxWithdrawalsPerDay ?? 2;
    const feePercent = toDecimal(settings?.withdrawalFeePercent ?? 0);
    const feeAmount = amount.mul(feePercent).div(100).toDecimalPlaces(2);
    const netAmount = amount.sub(feeAmount).toDecimalPlaces(2);

    if (amount.lt(minWithdrawal)) {
      throw new AppError(
        `Minimum withdrawal amount is ${minWithdrawal.toString()} FCFA.`,
        400,
        'BELOW_MIN_WITHDRAWAL',
        { minWithdrawal: minWithdrawal.toString() },
      );
    }

    const currentBalance = toDecimal(lockedUser.balance);
    if (currentBalance.lt(amount)) {
      throw new AppError('Insufficient balance for this withdrawal.', 400, 'INSUFFICIENT_BALANCE', {
        availableBalance: currentBalance.toString(),
        requestedAmount: amount.toString(),
      });
    }

    const showRules = Boolean(settings?.showWithdrawalRulesToClient);
    const canEmptyAccount = Boolean(
      settings?.allowFullWithdrawalGlobal || lockedUser.allowFullWithdrawal,
    );
    const capInfo = computeMaxWithdrawable(currentBalance, minWithdrawal, {
      allowFullWithdrawal: canEmptyAccount,
    });
    if (capInfo.capActive && amount.gt(capInfo.maxWithdrawable)) {
      if (showRules) {
        throw new AppError(
          `Vous pouvez retirer au maximum ${capInfo.maxWithdrawable.toString()} FCFA (${capInfo.capPercent}% de votre solde).`,
          400,
          'EXCEEDS_MAX_WITHDRAWABLE',
          {
            maxWithdrawable: capInfo.maxWithdrawable.toString(),
            availableBalance: currentBalance.toString(),
            capPercent: capInfo.capPercent,
            capThreshold: capInfo.capThreshold.toString(),
            showRules: true,
          },
        );
      }
      throw new AppError(
        'Vous ne pouvez pas vider complètement votre compte avant la fin de votre contrat de 48 jours.',
        400,
        'EXCEEDS_MAX_WITHDRAWABLE',
        {
          maxWithdrawable: capInfo.maxWithdrawable.toString(),
          availableBalance: currentBalance.toString(),
          showRules: false,
        },
      );
    }

    const todayWithdrawals = await tx.withdrawalRequest.count({
      where: {
        userId: req.user.id,
        status: { in: ['PENDING', 'APPROVED'] },
        createdAt: { gte: dayStart },
      },
    });

    if (todayWithdrawals >= maxWithdrawalsPerDay) {
      throw new AppError(
        `Daily withdrawal limit reached (${maxWithdrawalsPerDay} per day).`,
        429,
        'DAILY_WITHDRAWAL_LIMIT',
        { maxWithdrawalsPerDay },
      );
    }

    const updatedUser = await tx.user.update({
      where: { id: req.user.id },
      data: {
        balance: { decrement: amount },
      },
      select: { balance: true },
    });

    const createdWithdrawal = await tx.withdrawalRequest.create({
      data: {
        userId: req.user.id,
        amount,
        operator: parsed.operator,
        recipientPhone,
        recipientAccountName: parsed.recipientAccountName,
        status: 'PENDING',
        whatsappNotified: false,
      },
    });

    await tx.transaction.create({
      data: {
        userId: req.user.id,
        type: 'WITHDRAWAL',
        amount,
        status: 'PENDING',
        provider: parsed.operator,
        metadata: {
          withdrawalRequestId: createdWithdrawal.id,
          recipientPhone,
          recipientAccountName: parsed.recipientAccountName,
          feePercent: feePercent.toString(),
          feeAmount: feeAmount.toString(),
          netAmount: netAmount.toString(),
        },
      },
    });

    return {
      withdrawal: createdWithdrawal,
      user: lockedUser,
      remainingBalance: updatedUser.balance.toString(),
    };
  });

  // Notify admins via WhatsApp silently without exposing it to the client or failing the request
  try {
    const notifyResult = await notifyAdminsWithdrawal(withdrawal, user, remainingBalance);
    if (notifyResult.notifiedCount > 0) {
      await prisma.withdrawalRequest.update({
        where: { id: withdrawal.id },
        data: { whatsappNotified: true },
      });
    }
  } catch (err) {
    console.error('[WhatsApp Notification Error]', err?.message || err);
  }

  const { whatsappNotified: _wa, ...publicWithdrawal } = withdrawal;

  res.status(201).json({
    success: true,
    data: {
      withdrawal: {
        ...publicWithdrawal,
        amount: withdrawal.amount.toString(),
      },
      remainingBalance,
    },
  });
}
