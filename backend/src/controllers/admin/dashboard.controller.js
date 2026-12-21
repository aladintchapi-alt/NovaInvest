import { Prisma } from '../../../generated/prisma/client.ts';
import prisma from '../../config/db.js';
import { toDecimal } from '../../services/task.service.js';

function formatDateKey(date) {
  return date.toISOString().slice(0, 10);
}

export async function getAdminDashboard(_req, res) {
  const now = new Date();
  const start30d = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 29),
  );
  const startToday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const start7d = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6),
  );

  const [
    totalUsers,
    blockedUsers,
    usersWithPack,
    newUsersToday,
    newUsers7d,
    userBalancesAgg,
    activeSubscribersRows,
    activeSubscriptions,
    completedSubscriptions,
    pendingSubscriptions,
    investedAgg,
    pendingWithdrawalsAgg,
    approvedWithdrawalsAgg,
    referralBonusAgg,
    taskRewardAgg,
    recentPendingWithdrawals,
    recentPendingDeposits,
    packsList,
    subByPackRows,
    dailyTxRows,
    dailyUserRows,
  ] = await Promise.all([
    prisma.user.count({ where: { role: 'USER' } }),
    prisma.user.count({ where: { role: 'USER', isBlocked: true } }),
    prisma.user.count({ where: { role: 'USER', hasActiveOrPastPack: true } }),
    prisma.user.count({ where: { role: 'USER', createdAt: { gte: startToday } } }),
    prisma.user.count({ where: { role: 'USER', createdAt: { gte: start7d } } }),
    prisma.user.aggregate({
      where: { role: 'USER' },
      _sum: { balance: true },
    }),
    prisma.userSubscription.groupBy({
      by: ['userId'],
      where: { status: 'ACTIVE' },
    }),
    prisma.userSubscription.count({ where: { status: 'ACTIVE' } }),
    prisma.userSubscription.count({ where: { status: 'COMPLETED' } }),
    prisma.transaction.count({ where: { type: 'DEPOSIT', status: 'PENDING' } }),
    prisma.userSubscription.aggregate({
      where: { status: { in: ['ACTIVE', 'COMPLETED'] } },
      _sum: { investedAmount: true },
    }),
    prisma.withdrawalRequest.aggregate({
      where: { status: 'PENDING' },
      _count: { _all: true },
      _sum: { amount: true },
    }),
    prisma.withdrawalRequest.aggregate({
      where: { status: 'APPROVED' },
      _count: { _all: true },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: { type: 'REFERRAL_BONUS', status: 'SUCCESS' },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: { type: 'TASK_REWARD', status: 'SUCCESS' },
      _sum: { amount: true },
    }),
    prisma.withdrawalRequest.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        user: {
          select: { id: true, username: true, phone: true, balance: true },
        },
      },
    }),
    prisma.transaction.findMany({
      where: { type: 'DEPOSIT', status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        user: {
          select: { id: true, username: true, phone: true },
        },
      },
    }),
    prisma.pack.findMany({
      orderBy: { displayOrder: 'asc' },
      select: { id: true, name: true, price: true },
    }),
    prisma.userSubscription.groupBy({
      by: ['packId', 'status'],
      where: { status: { in: ['ACTIVE', 'COMPLETED'] } },
      _count: { _all: true },
      _sum: { investedAmount: true },
    }),
    prisma.$queryRaw`
      SELECT
        TO_CHAR(DATE_TRUNC('day', "createdAt" AT TIME ZONE 'Africa/Douala'), 'YYYY-MM-DD') AS day,
        "type"::text AS type,
        COALESCE(SUM("amount"), 0)::text AS total
      FROM "Transaction"
      WHERE "status" = 'SUCCESS' AND "createdAt" >= ${start30d}
      GROUP BY day, "type"
      ORDER BY day ASC
    `,
    prisma.$queryRaw`
      SELECT
        TO_CHAR(DATE_TRUNC('day', "createdAt" AT TIME ZONE 'Africa/Douala'), 'YYYY-MM-DD') AS day,
        COUNT(*)::int AS count
      FROM "User"
      WHERE "role" = 'USER' AND "createdAt" >= ${start30d}
      GROUP BY day
      ORDER BY day ASC
    `,
  ]);

  const seriesMap = new Map();
  for (let i = 0; i < 30; i += 1) {
    const d = new Date(start30d.getTime() + i * 24 * 60 * 60 * 1000);
    const key = formatDateKey(d);
    seriesMap.set(key, {
      date: key,
      deposits: '0.00',
      withdrawals: '0.00',
      taskRewards: '0.00',
      referralBonuses: '0.00',
      newUsers: 0,
    });
  }

  for (const row of dailyTxRows) {
    const bucket = seriesMap.get(row.day);
    if (!bucket) continue;
    const formatted = toDecimal(row.total).toString();
    if (row.type === 'DEPOSIT') bucket.deposits = formatted;
    else if (row.type === 'WITHDRAWAL') bucket.withdrawals = formatted;
    else if (row.type === 'TASK_REWARD') bucket.taskRewards = formatted;
    else if (row.type === 'REFERRAL_BONUS') bucket.referralBonuses = formatted;
  }

  for (const row of dailyUserRows) {
    const bucket = seriesMap.get(row.day);
    if (bucket) {
      bucket.newUsers = Number(row.count);
    }
  }

  const packStats = packsList.map((pack) => {
    const rows = subByPackRows.filter((r) => r.packId === pack.id);
    const activeCount = rows
      .filter((r) => r.status === 'ACTIVE')
      .reduce((acc, r) => acc + r._count._all, 0);
    const totalCount = rows.reduce((acc, r) => acc + r._count._all, 0);
    const volume = rows.reduce(
      (acc, r) => acc.add(new Prisma.Decimal(r._sum.investedAmount ?? 0)),
      new Prisma.Decimal(0),
    );
    return {
      id: pack.id,
      name: pack.name,
      price: pack.price.toString(),
      activeCount,
      totalCount,
      volume: volume.toFixed(2),
    };
  });

  const totalInvestedDec = new Prisma.Decimal(investedAgg._sum.investedAmount ?? 0);
  const totalPaidWithdrawalsDec = new Prisma.Decimal(approvedWithdrawalsAgg._sum.amount ?? 0);
  const netCashflow = totalInvestedDec.sub(totalPaidWithdrawalsDec);

  res.status(200).json({
    success: true,
    data: {
      kpis: {
        totalUsers,
        blockedUsers,
        usersWithPack,
        newUsersToday,
        newUsers7d,
        totalUserBalances: new Prisma.Decimal(userBalancesAgg._sum.balance ?? 0).toFixed(2),
        activeSubscribers: activeSubscribersRows.length,
        activeSubscriptions,
        completedSubscriptions,
        pendingSubscriptions,
        totalInvested: totalInvestedDec.toFixed(2),
        netCashflow: netCashflow.toFixed(2),
        pendingWithdrawalsCount: pendingWithdrawalsAgg._count._all,
        pendingWithdrawalsAmount: new Prisma.Decimal(
          pendingWithdrawalsAgg._sum.amount ?? 0,
        ).toFixed(2),
        approvedWithdrawalsCount: approvedWithdrawalsAgg._count._all,
        approvedWithdrawalsAmount: totalPaidWithdrawalsDec.toFixed(2),
        totalReferralBonuses: new Prisma.Decimal(referralBonusAgg._sum.amount ?? 0).toFixed(2),
        totalTaskRewards: new Prisma.Decimal(taskRewardAgg._sum.amount ?? 0).toFixed(2),
      },
      packStats,
      series30d: Array.from(seriesMap.values()),
      recentPendingWithdrawals: recentPendingWithdrawals.map((w) => ({
        ...w,
        amount: w.amount.toString(),
        user: {
          ...w.user,
          balance: w.user.balance.toString(),
        },
      })),
      recentPendingDeposits: recentPendingDeposits.map((t) => ({
        ...t,
        amount: t.amount.toString(),
      })),
    },
  });
}
