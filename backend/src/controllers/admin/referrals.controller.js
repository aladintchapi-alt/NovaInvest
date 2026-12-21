import { Prisma } from '../../../generated/prisma/client.ts';
import prisma from '../../config/db.js';

export async function getAdminReferralsOverview(_req, res) {
  const [totalReferredUsers, validatedReferredUsers, totalCommissionsAgg, sponsors, recentCommissions] =
    await Promise.all([
      prisma.user.count({ where: { referredById: { not: null } } }),
      prisma.user.count({
        where: { referredById: { not: null }, hasActiveOrPastPack: true },
      }),
      prisma.transaction.aggregate({
        where: { type: 'REFERRAL_BONUS', status: 'SUCCESS' },
        _sum: { amount: true },
      }),
      prisma.user.findMany({
        where: { referrals: { some: {} } },
        select: {
          id: true,
          username: true,
          phone: true,
          referralCode: true,
          referrals: {
            select: { id: true, hasActiveOrPastPack: true },
          },
          transactions: {
            where: { type: 'REFERRAL_BONUS', status: 'SUCCESS' },
            select: { amount: true },
          },
        },
        take: 50,
      }),
      prisma.transaction.findMany({
        where: { type: 'REFERRAL_BONUS', status: 'SUCCESS' },
        orderBy: { createdAt: 'desc' },
        take: 25,
        include: {
          user: { select: { id: true, username: true, phone: true } },
        },
      }),
    ]);

  const leaderboard = sponsors
    .map((s) => {
      const totalReferrals = s.referrals.length;
      const validatedReferrals = s.referrals.filter((r) => r.hasActiveOrPastPack).length;
      const commissions = s.transactions.reduce(
        (acc, t) => acc.add(new Prisma.Decimal(t.amount)),
        new Prisma.Decimal(0),
      );
      return {
        id: s.id,
        username: s.username,
        phone: s.phone,
        referralCode: s.referralCode,
        totalReferrals,
        validatedReferrals,
        totalCommissions: commissions.toFixed(2),
      };
    })
    .sort((a, b) => Number(b.totalCommissions) - Number(a.totalCommissions));

  res.status(200).json({
    success: true,
    data: {
      kpis: {
        totalReferredUsers,
        validatedReferredUsers,
        pendingReferredUsers: totalReferredUsers - validatedReferredUsers,
        totalCommissionsPaid: new Prisma.Decimal(
          totalCommissionsAgg._sum.amount ?? 0,
        ).toFixed(2),
      },
      leaderboard,
      recentCommissions: recentCommissions.map((t) => ({
        ...t,
        amount: t.amount.toString(),
      })),
    },
  });
}
