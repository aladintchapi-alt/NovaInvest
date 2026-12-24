import { Prisma } from '../../../generated/prisma/client.ts';
import prisma from '../../config/db.js';
import { toDecimal } from '../../services/task.service.js';

const ZERO = new Prisma.Decimal(0);

function formatDateKey(date) {
  return date.toISOString().slice(0, 10);
}

function dec(value) {
  if (value === null || value === undefined) return ZERO;
  try {
    return new Prisma.Decimal(value);
  } catch {
    return ZERO;
  }
}

function computeMarginPercent(netRevenue, totalInvested) {
  if (totalInvested.lte(ZERO)) return 0;
  return Number(netRevenue.mul(100).div(totalInvested).toDecimalPlaces(2).toString());
}

function resolveRiskLevel(netRevenue, totalInvested) {
  if (netRevenue.lt(ZERO)) return 'DEFICIT';
  if (totalInvested.gt(ZERO) && netRevenue.div(totalInvested).lt(new Prisma.Decimal(0.15))) {
    return 'VIGILANCE';
  }
  return 'HEALTHY';
}

export async function getAdminFinance(_req, res) {
  const now = new Date();
  const start30d = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 29),
  );
  const start7d = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6),
  );
  const startToday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );

  const settings = await prisma.siteSetting.findUnique({
    where: { id: 1 },
    select: {
      minWithdrawal: true,
      maxWithdrawalsPerDay: true,
      withdrawalFeePercent: true,
      paymentAggregator: true,
    },
  });

  const minWithdrawalDec = dec(settings?.minWithdrawal ?? 1000);
  const maxWithdrawalsPerDay = Number(settings?.maxWithdrawalsPerDay ?? 2);
  const withdrawalFeePercentDec = dec(settings?.withdrawalFeePercent ?? 0);
  const paymentAggregator = settings?.paymentAggregator || 'SANDBOX';

  const [
    userBalancesAllAgg,
    usersPositiveCount,
    eligibleBalancesAgg,
    withdrawalByStatusRows,
    pendingByOperatorRows,
    pendingDepositAgg,
    subByPackRows,
    packsList,
    rewardByTypeRows,
    retainedFeesRows,
    openingTxRows,
    dailyTxRows,
    pendingQueue,
    topBalancesRows,
  ] = await Promise.all([
    prisma.user.aggregate({
      where: { role: 'USER' },
      _sum: { balance: true },
      _count: { _all: true },
    }),
    prisma.user.count({
      where: { role: 'USER', balance: { gt: 0 } },
    }),
    prisma.user.aggregate({
      where: { role: 'USER', balance: { gte: minWithdrawalDec } },
      _sum: { balance: true },
      _count: { _all: true },
    }),
    prisma.withdrawalRequest.groupBy({
      by: ['status'],
      _count: { _all: true },
      _sum: { amount: true },
    }),
    prisma.withdrawalRequest.groupBy({
      by: ['operator'],
      where: { status: 'PENDING' },
      _count: { _all: true },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: { type: 'DEPOSIT', status: 'PENDING' },
      _count: { _all: true },
      _sum: { amount: true },
    }),
    prisma.userSubscription.groupBy({
      by: ['packId', 'status'],
      where: { status: { in: ['ACTIVE', 'COMPLETED'] } },
      _count: { _all: true },
      _sum: {
        investedAmount: true,
        dailyReward: true,
        totalExpectedReturn: true,
        totalEarnedSoFar: true,
      },
    }),
    prisma.pack.findMany({
      orderBy: { displayOrder: 'asc' },
      select: { id: true, name: true, price: true, badgeColor: true },
    }),
    prisma.transaction.groupBy({
      by: ['type'],
      where: {
        status: 'SUCCESS',
        type: { in: ['TASK_REWARD', 'REFERRAL_BONUS'] },
      },
      _sum: { amount: true },
    }),
    prisma.$queryRaw`
      SELECT COALESCE(SUM(
        CASE
          WHEN "metadata"->>'feeAmount' ~ '^[0-9]+(\\.[0-9]+)?$'
          THEN ("metadata"->>'feeAmount')::numeric
          ELSE 0
        END
      ), 0)::text AS total
      FROM "Transaction"
      WHERE "type" = 'WITHDRAWAL' AND "status" = 'SUCCESS'
    `,
    prisma.transaction.groupBy({
      by: ['type'],
      where: {
        status: 'SUCCESS',
        type: { in: ['DEPOSIT', 'WITHDRAWAL'] },
        createdAt: { lt: start30d },
      },
      _sum: { amount: true },
    }),
    prisma.$queryRaw`
      SELECT
        TO_CHAR(DATE_TRUNC('day', "createdAt" AT TIME ZONE 'Africa/Douala'), 'YYYY-MM-DD') AS day,
        "type"::text AS type,
        COALESCE(SUM("amount"), 0)::text AS total
      FROM "Transaction"
      WHERE "status" = 'SUCCESS'
        AND "type" IN ('DEPOSIT', 'WITHDRAWAL', 'TASK_REWARD', 'REFERRAL_BONUS')
        AND "createdAt" >= ${start30d}
      GROUP BY day, "type"
      ORDER BY day ASC
    `,
    prisma.withdrawalRequest.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            phone: true,
            balance: true,
            totalWithdrawn: true,
          },
        },
      },
    }),
    prisma.user.findMany({
      where: { role: 'USER', balance: { gt: 0 } },
      orderBy: { balance: 'desc' },
      take: 8,
      select: {
        id: true,
        username: true,
        phone: true,
        balance: true,
        totalEarned: true,
        totalWithdrawn: true,
        isBlocked: true,
      },
    }),
  ]);

  const pendingUserIds = Array.from(new Set(pendingQueue.map((w) => w.userId)));
  const pendingIdsSet = new Set(pendingQueue.map((w) => w.id));
  const [pendingUserInvestedRows, pendingTxRows] =
    pendingQueue.length > 0
      ? await Promise.all([
          prisma.userSubscription.groupBy({
            by: ['userId'],
            where: {
              userId: { in: pendingUserIds },
              status: { in: ['ACTIVE', 'COMPLETED'] },
            },
            _sum: { investedAmount: true },
          }),
          prisma.transaction.findMany({
            where: {
              type: 'WITHDRAWAL',
              status: 'PENDING',
              userId: { in: pendingUserIds },
            },
            select: { metadata: true },
          }),
        ])
      : [[], []];

  const userInvestedMap = new Map(
    pendingUserInvestedRows.map((row) => [row.userId, dec(row._sum.investedAmount)]),
  );
  const pendingFeeMap = new Map();
  for (const tx of pendingTxRows) {
    const reqId = tx?.metadata?.withdrawalRequestId;
    if (reqId && pendingIdsSet.has(reqId)) {
      pendingFeeMap.set(reqId, {
        feeAmount: dec(tx.metadata.feeAmount),
        netAmount: dec(tx.metadata.netAmount),
      });
    }
  }

  // Subscriptions & pack exposure
  let activeInvested = ZERO;
  let completedInvested = ZERO;
  let activeSubscriptionsCount = 0;
  let completedSubscriptionsCount = 0;
  let activeDailyBurnRate = ZERO;
  let remainingContractLiability = ZERO;

  const packStatsMap = new Map();
  for (const pack of packsList) {
    packStatsMap.set(pack.id, {
      id: pack.id,
      name: pack.name,
      price: pack.price.toString(),
      badgeColor: pack.badgeColor || '#10B981',
      activeCount: 0,
      totalCount: 0,
      investedVolume: ZERO,
      dailyObligation: ZERO,
      remainingLiability: ZERO,
    });
  }

  for (const row of subByPackRows) {
    const invested = dec(row._sum.investedAmount);
    const daily = dec(row._sum.dailyReward);
    const expected = dec(row._sum.totalExpectedReturn);
    const earned = dec(row._sum.totalEarnedSoFar);
    const count = row._count._all;

    const entry = packStatsMap.get(row.packId);
    if (entry) {
      entry.totalCount += count;
      entry.investedVolume = entry.investedVolume.add(invested);
    }

    if (row.status === 'ACTIVE') {
      activeInvested = activeInvested.add(invested);
      activeSubscriptionsCount += count;
      activeDailyBurnRate = activeDailyBurnRate.add(daily);
      const rem = Prisma.Decimal.max(ZERO, expected.sub(earned));
      remainingContractLiability = remainingContractLiability.add(rem);
      if (entry) {
        entry.activeCount += count;
        entry.dailyObligation = entry.dailyObligation.add(daily);
        entry.remainingLiability = entry.remainingLiability.add(rem);
      }
    } else if (row.status === 'COMPLETED') {
      completedInvested = completedInvested.add(invested);
      completedSubscriptionsCount += count;
    }
  }

  const totalInvested = activeInvested.add(completedInvested);

  // Withdrawals by status
  const statusMap = {
    PENDING: { count: 0, amount: ZERO },
    APPROVED: { count: 0, amount: ZERO },
    REJECTED: { count: 0, amount: ZERO },
  };
  for (const row of withdrawalByStatusRows) {
    if (statusMap[row.status]) {
      statusMap[row.status] = {
        count: row._count._all,
        amount: dec(row._sum.amount),
      };
    }
  }

  const pendingWithdrawalsCount = statusMap.PENDING.count;
  const pendingWithdrawalsAmount = statusMap.PENDING.amount;
  const approvedWithdrawalsCount = statusMap.APPROVED.count;
  const approvedWithdrawalsAmount = statusMap.APPROVED.amount;
  const rejectedWithdrawalsCount = statusMap.REJECTED.count;
  const rejectedWithdrawalsAmount = statusMap.REJECTED.amount;

  // Pending withdrawals by operator
  const operatorBreakdown = {
    ORANGE_MONEY: { count: 0, amount: '0.00' },
    MTN_MOMO: { count: 0, amount: '0.00' },
  };
  for (const row of pendingByOperatorRows) {
    if (operatorBreakdown[row.operator]) {
      operatorBreakdown[row.operator] = {
        count: row._count._all,
        amount: dec(row._sum.amount).toFixed(2),
      };
    }
  }

  // User circulating balances
  const totalUserBalances = dec(userBalancesAllAgg._sum.balance);
  const eligibleBalancesAmount = dec(eligibleBalancesAgg._sum.balance);
  const eligibleBalancesCount = eligibleBalancesAgg._count._all;

  // Rewards & retained fees
  let totalTaskRewards = ZERO;
  let totalReferralBonuses = ZERO;
  for (const row of rewardByTypeRows) {
    if (row.type === 'TASK_REWARD') totalTaskRewards = dec(row._sum.amount);
    else if (row.type === 'REFERRAL_BONUS') totalReferralBonuses = dec(row._sum.amount);
  }
  const retainedWithdrawalFees = dec(retainedFeesRows?.[0]?.total ?? 0);

  // Opening treasury prior to 30-day window
  let openingDeposits = ZERO;
  let openingWithdrawals = ZERO;
  for (const row of openingTxRows) {
    if (row.type === 'DEPOSIT') openingDeposits = dec(row._sum.amount);
    else if (row.type === 'WITHDRAWAL') openingWithdrawals = dec(row._sum.amount);
  }
  const openingTreasury = openingDeposits.sub(openingWithdrawals);

  // 30-day series & period aggregates
  const seriesMap = new Map();
  for (let i = 0; i < 30; i += 1) {
    const d = new Date(start30d.getTime() + i * 24 * 60 * 60 * 1000);
    const key = formatDateKey(d);
    seriesMap.set(key, {
      date: key,
      deposits: ZERO,
      withdrawals: ZERO,
      taskRewards: ZERO,
      referralBonuses: ZERO,
    });
  }

  for (const row of dailyTxRows) {
    const bucket = seriesMap.get(row.day);
    if (!bucket) continue;
    const amount = toDecimal(row.total);
    if (row.type === 'DEPOSIT') bucket.deposits = amount;
    else if (row.type === 'WITHDRAWAL') bucket.withdrawals = amount;
    else if (row.type === 'TASK_REWARD') bucket.taskRewards = amount;
    else if (row.type === 'REFERRAL_BONUS') bucket.referralBonuses = amount;
  }

  const todayKey = formatDateKey(startToday);
  const start7dKey = formatDateKey(start7d);

  let runningTreasury = openingTreasury;
  let todayIn = ZERO;
  let todayOut = ZERO;
  let last7In = ZERO;
  let last7Out = ZERO;
  let last30In = ZERO;
  let last30Out = ZERO;

  const series30d = [];
  for (const bucket of seriesMap.values()) {
    const netDay = bucket.deposits.sub(bucket.withdrawals);
    runningTreasury = runningTreasury.add(netDay);

    last30In = last30In.add(bucket.deposits);
    last30Out = last30Out.add(bucket.withdrawals);
    if (bucket.date >= start7dKey) {
      last7In = last7In.add(bucket.deposits);
      last7Out = last7Out.add(bucket.withdrawals);
    }
    if (bucket.date === todayKey) {
      todayIn = todayIn.add(bucket.deposits);
      todayOut = todayOut.add(bucket.withdrawals);
    }

    series30d.push({
      date: bucket.date,
      deposits: bucket.deposits.toFixed(2),
      withdrawals: bucket.withdrawals.toFixed(2),
      taskRewards: bucket.taskRewards.toFixed(2),
      referralBonuses: bucket.referralBonuses.toFixed(2),
      netDay: netDay.toFixed(2),
      cumulativeTreasury: runningTreasury.toFixed(2),
    });
  }

  // Server-verified contingency baseline scenarios
  const halfPending = pendingWithdrawalsAmount.mul(new Prisma.Decimal(0.5)).toDecimalPlaces(2);
  const eligiblePct = totalUserBalances.gt(ZERO)
    ? Math.min(
        100,
        Number(eligibleBalancesAmount.mul(100).div(totalUserBalances).toDecimalPlaces(2).toString()),
      )
    : 0;

  const scenarioDefs = [
    {
      id: 'cash_only',
      label: 'Ne rien payer maintenant',
      shortLabel: 'Sans retraits attente',
      description: 'Trésorerie encaissée nette des retraits déjà payés uniquement.',
      pendingPct: 0,
      balancesPct: 0,
      futureLiabilityPct: 0,
      pendingDepositsPct: 0,
      deductions: approvedWithdrawalsAmount,
    },
    {
      id: 'pay_half_pending',
      label: 'Paiement partiel (50 %)',
      shortLabel: '50 % retraits attente',
      description: 'Règlement de la moitié de la file des retraits en attente.',
      pendingPct: 50,
      balancesPct: 0,
      futureLiabilityPct: 0,
      pendingDepositsPct: 0,
      deductions: approvedWithdrawalsAmount.add(halfPending),
    },
    {
      id: 'pay_all_pending',
      label: 'Payer 100 % des retraits en attente',
      shortLabel: '100 % retraits attente',
      description: 'Règlement intégral de toutes les demandes de retrait en attente.',
      pendingPct: 100,
      balancesPct: 0,
      futureLiabilityPct: 0,
      pendingDepositsPct: 0,
      deductions: approvedWithdrawalsAmount.add(pendingWithdrawalsAmount),
    },
    {
      id: 'eligible_plus_pending',
      label: 'Retraits + Soldes éligibles',
      shortLabel: 'Attente + Éligibles',
      description: `Règlement de la file en attente et des soldes ≥ ${minWithdrawalDec.toFixed(0)} FCFA.`,
      pendingPct: 100,
      balancesPct: eligiblePct,
      futureLiabilityPct: 0,
      pendingDepositsPct: 0,
      deductions: approvedWithdrawalsAmount
        .add(pendingWithdrawalsAmount)
        .add(eligibleBalancesAmount),
    },
    {
      id: 'full_liquidation',
      label: 'Liquidation totale immédiate',
      shortLabel: 'Liquidation totale',
      description: 'Paiement des retraits en attente et de 100 % des soldes en circulation.',
      pendingPct: 100,
      balancesPct: 100,
      futureLiabilityPct: 0,
      pendingDepositsPct: 0,
      deductions: approvedWithdrawalsAmount
        .add(pendingWithdrawalsAmount)
        .add(totalUserBalances),
    },
    {
      id: 'end_of_cycle',
      label: 'Stress-test fin de cycle 48j',
      shortLabel: 'Fin de cycle 48j',
      description: 'Paiement des retraits, soldes en circulation et tous les gains futurs actifs.',
      pendingPct: 100,
      balancesPct: 100,
      futureLiabilityPct: 100,
      pendingDepositsPct: 0,
      deductions: approvedWithdrawalsAmount
        .add(pendingWithdrawalsAmount)
        .add(totalUserBalances)
        .add(remainingContractLiability),
    },
  ];

  const baselineScenarios = scenarioDefs.map((s) => {
    const netRevenue = totalInvested.sub(s.deductions);
    return {
      id: s.id,
      label: s.label,
      shortLabel: s.shortLabel,
      description: s.description,
      pendingPct: s.pendingPct,
      balancesPct: s.balancesPct,
      futureLiabilityPct: s.futureLiabilityPct,
      pendingDepositsPct: s.pendingDepositsPct,
      totalOutflows: s.deductions.toFixed(2),
      netRevenue: netRevenue.toFixed(2),
      marginPercent: computeMarginPercent(netRevenue, totalInvested),
      riskLevel: resolveRiskLevel(netRevenue, totalInvested),
    };
  });

  const netCashflow = totalInvested.sub(approvedWithdrawalsAmount);

  res.status(200).json({
    success: true,
    data: {
      generatedAt: now.toISOString(),
      summary: {
        totalInvested: totalInvested.toFixed(2),
        activeInvested: activeInvested.toFixed(2),
        completedInvested: completedInvested.toFixed(2),
        activeSubscriptionsCount,
        completedSubscriptionsCount,
        pendingDepositsCount: pendingDepositAgg._count._all,
        pendingDepositsAmount: dec(pendingDepositAgg._sum.amount).toFixed(2),
        totalUserBalances: totalUserBalances.toFixed(2),
        totalClientUsers: userBalancesAllAgg._count._all,
        usersWithPositiveBalanceCount: usersPositiveCount,
        eligibleBalancesAmount: eligibleBalancesAmount.toFixed(2),
        eligibleBalancesCount,
        eligibleBalancesPercent: eligiblePct,
        pendingWithdrawalsCount,
        pendingWithdrawalsAmount: pendingWithdrawalsAmount.toFixed(2),
        approvedWithdrawalsCount,
        approvedWithdrawalsAmount: approvedWithdrawalsAmount.toFixed(2),
        rejectedWithdrawalsCount,
        rejectedWithdrawalsAmount: rejectedWithdrawalsAmount.toFixed(2),
        activeDailyBurnRate: activeDailyBurnRate.toFixed(2),
        remainingContractLiability: remainingContractLiability.toFixed(2),
        totalTaskRewards: totalTaskRewards.toFixed(2),
        totalReferralBonuses: totalReferralBonuses.toFixed(2),
        retainedWithdrawalFees: retainedWithdrawalFees.toFixed(2),
        netCashflow: netCashflow.toFixed(2),
      },
      rules: {
        minWithdrawal: minWithdrawalDec.toFixed(2),
        maxWithdrawalsPerDay,
        withdrawalFeePercent: withdrawalFeePercentDec.toFixed(2),
        paymentAggregator,
      },
      operatorBreakdown,
      periods: {
        today: {
          inflows: todayIn.toFixed(2),
          outflows: todayOut.toFixed(2),
          net: todayIn.sub(todayOut).toFixed(2),
        },
        last7d: {
          inflows: last7In.toFixed(2),
          outflows: last7Out.toFixed(2),
          net: last7In.sub(last7Out).toFixed(2),
        },
        last30d: {
          inflows: last30In.toFixed(2),
          outflows: last30Out.toFixed(2),
          net: last30In.sub(last30Out).toFixed(2),
        },
      },
      baselineScenarios,
      series30d,
      packExposure: Array.from(packStatsMap.values()).map((p) => ({
        ...p,
        investedVolume: p.investedVolume.toFixed(2),
        dailyObligation: p.dailyObligation.toFixed(2),
        remainingLiability: p.remainingLiability.toFixed(2),
      })),
      pendingQueue: pendingQueue.map((w) => {
        const feeMeta = pendingFeeMap.get(w.id);
        const amountDec = dec(w.amount);
        const computedFee = feeMeta
          ? feeMeta.feeAmount
          : amountDec.mul(withdrawalFeePercentDec).div(100).toDecimalPlaces(2);
        const netPayout = feeMeta
          ? feeMeta.netAmount
          : amountDec.sub(computedFee).toDecimalPlaces(2);
        const investedDec = userInvestedMap.get(w.userId) ?? ZERO;
        return {
          id: w.id,
          amount: amountDec.toFixed(2),
          feeAmount: computedFee.toFixed(2),
          netPayout: netPayout.toFixed(2),
          operator: w.operator,
          recipientPhone: w.recipientPhone,
          recipientAccountName: w.recipientAccountName,
          whatsappNotified: w.whatsappNotified,
          createdAt: w.createdAt,
          user: {
            id: w.user.id,
            username: w.user.username,
            phone: w.user.phone,
            balance: w.user.balance.toString(),
            totalInvested: investedDec.toFixed(2),
            totalWithdrawn: dec(w.user.totalWithdrawn).toFixed(2),
          },
        };
      }),
      topBalances: topBalancesRows.map((u) => ({
        id: u.id,
        username: u.username,
        phone: u.phone,
        balance: u.balance.toString(),
        totalEarned: u.totalEarned.toString(),
        totalWithdrawn: u.totalWithdrawn.toString(),
        isBlocked: u.isBlocked,
      })),
    },
  });
}
