import { Prisma } from '../../generated/prisma/client.ts';
import prisma from '../config/db.js';
import { resolvePublicOrigin } from '../utils/origin.js';

export async function getReferralStats(req, res) {
  const userId = req.user.id;

  const [user, referrals, commissionAgg, recentCommissions] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        referralCode: true,
        hasActiveOrPastPack: true,
      },
    }),
    prisma.user.findMany({
      where: { referredById: userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        username: true,
        hasActiveOrPastPack: true,
        createdAt: true,
      },
    }),
    prisma.transaction.aggregate({
      where: {
        userId,
        type: 'REFERRAL_BONUS',
        status: 'SUCCESS',
      },
      _sum: { amount: true },
    }),
    prisma.transaction.findMany({
      where: {
        userId,
        type: 'REFERRAL_BONUS',
        status: 'SUCCESS',
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        amount: true,
        metadata: true,
        createdAt: true,
      },
    }),
  ]);

  const isUnlocked = user?.hasActiveOrPastPack === true;
  const totalRegistered = referrals.length;
  const totalValidated = referrals.filter((r) => r.hasActiveOrPastPack).length;
  const totalPending = totalRegistered - totalValidated;
  const totalCommissions = new Prisma.Decimal(commissionAgg._sum.amount ?? 0).toDecimalPlaces(2);
  const publicOrigin = resolvePublicOrigin(req);

  res.status(200).json({
    success: true,
    data: {
      isUnlocked,
      referralCode: isUnlocked ? user.referralCode : null,
      referralLink: isUnlocked ? `${publicOrigin}/register?ref=${user.referralCode}` : null,
      stats: {
        totalRegistered,
        totalValidated,
        totalPending,
        totalCommissions: totalCommissions.toString(),
      },
      referrals: referrals.map((ref) => ({
        id: ref.id,
        username: ref.username,
        status: ref.hasActiveOrPastPack ? 'VALIDATED' : 'REGISTERED',
        hasActiveOrPastPack: ref.hasActiveOrPastPack,
        createdAt: ref.createdAt,
      })),
      recentCommissions: recentCommissions.map((tx) => ({
        id: tx.id,
        amount: tx.amount.toString(),
        metadata: tx.metadata,
        createdAt: tx.createdAt,
      })),
    },
  });
}
