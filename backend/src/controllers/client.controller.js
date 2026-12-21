import { Prisma } from '../../generated/prisma/client.ts';
import prisma from '../config/db.js';

export async function getPublicSettings(_req, res) {
  const settings = await prisma.siteSetting.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
    select: {
      siteName: true,
      logoUrl: true,
      announcementBanner: true,
      maintenanceMode: true,
      customStyleClient: true,
      customStyleAdmin: true,
      defaultSimulatorPackSlug: true,
      minWithdrawal: true,
      maxWithdrawalsPerDay: true,
      withdrawalFeePercent: true,
      paymentAggregator: true,
    },
  });

  res.status(200).json({
    success: true,
    data: {
      settings: {
        ...settings,
        defaultSimulatorPackSlug: settings.defaultSimulatorPackSlug || 'nova-starter',
        minWithdrawal: settings.minWithdrawal.toString(),
        withdrawalFeePercent: settings.withdrawalFeePercent.toString(),
      },
    },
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
