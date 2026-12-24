import { Prisma } from '../../generated/prisma/client.ts';
import prisma from '../config/db.js';
import {
  ensureWithdrawalAutoReactivation,
  getCachedPublicSettings,
  serializeWithdrawalServiceStatus,
  setCachedPublicSettings,
} from '../services/withdrawalStatus.service.js';

export async function getPublicSettings(_req, res) {
  const cached = getCachedPublicSettings();
  if (cached) {
    return res.status(200).json({
      success: true,
      data: { settings: cached },
    });
  }

  const settings = await ensureWithdrawalAutoReactivation();
  const serialized = {
    siteName: settings.siteName,
    logoUrl: settings.logoUrl,
    announcementBanner: settings.announcementBanner,
    maintenanceMode: settings.maintenanceMode,
    customStyleClient: settings.customStyleClient,
    customStyleAdmin: settings.customStyleAdmin,
    defaultSimulatorPackSlug: settings.defaultSimulatorPackSlug || 'nova-starter',
    minWithdrawal: settings.minWithdrawal.toString(),
    maxWithdrawalsPerDay: settings.maxWithdrawalsPerDay,
    withdrawalFeePercent: settings.withdrawalFeePercent.toString(),
    paymentAggregator: settings.paymentAggregator,
    ...serializeWithdrawalServiceStatus(settings, { forClient: true }),
  };

  setCachedPublicSettings(serialized, settings.withdrawalsReenableAt);

  return res.status(200).json({
    success: true,
    data: { settings: serialized },
  });
}

function getDoualaStartOfDayUtc(now = new Date()) {
  const offsetMs = 60 * 60 * 1000;
  const local = new Date(now.getTime() + offsetMs);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - offsetMs);
}

export async function listMyTransactions(req, res) {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
  const dayStart = getDoualaStartOfDayUtc();

  const [transactions, todayEarningsAgg] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        userId: req.user.id,
        NOT: {
          AND: [{ type: 'DEPOSIT' }, { status: { not: 'SUCCESS' } }],
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    }),
    prisma.transaction.aggregate({
      where: {
        userId: req.user.id,
        type: 'TASK_REWARD',
        status: 'SUCCESS',
        createdAt: { gte: dayStart },
      },
      _sum: { amount: true },
    }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      todayEarned: new Prisma.Decimal(todayEarningsAgg._sum.amount ?? 0).toFixed(2),
      transactions: transactions.map((t) => ({
        ...t,
        amount: t.amount.toString(),
      })),
    },
  });
}
