import { REFERENCE_PACKS } from './packs.js';

export function buildDemoUser(role = 'USER') {
  return {
    id: 'demo-user-01',
    username: role === 'ADMIN' ? 'demo_admin' : 'demo_client',
    phone: '237677001122',
    role,
    balance: '4250.00',
    totalEarned: '11750.00',
    totalWithdrawn: '7500.00',
    hasActiveOrPastPack: true,
    referralCode: 'NOVADEMO',
    referralLink: `${window.location.origin}/register?ref=NOVADEMO`,
    isBlocked: false,
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
  };
}

export const DEMO_SETTINGS = {
  siteName: 'NovaInvest',
  logoUrl: null,
  announcementBanner:
    'Aperçu UI hors-ligne actif : démarrez le backend pour vous connecter à Neon PostgreSQL.',
  maintenanceMode: false,
  minWithdrawal: '1000',
  maxWithdrawalsPerDay: 2,
  withdrawalFeePercent: '0',
  paymentAggregator: 'SANDBOX',
};

export const DEMO_TASK_PACKS = [
  {
    subscriptionId: 'demo-sub-1',
    status: 'ACTIVE',
    pack: REFERENCE_PACKS[0],
    investedAmount: '3000.00',
    dailyReward: '250.00',
    totalExpectedReturn: '12000.00',
    totalEarnedSoFar: '2500.00',
    nextClickReward: '41.67',
    nextClickNumberOfDay: 3,
    clicksToday: 2,
    dailyClicksRequired: 6,
    totalClicksCompleted: 62,
    maxTotalClicks: 288,
    progressPercent: 21.53,
    canClick: true,
    secondsRemaining: 0,
    blockReason: null,
    nextClickAvailableAt: new Date().toISOString(),
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    subscriptionId: 'demo-sub-2',
    status: 'ACTIVE',
    pack: REFERENCE_PACKS[0],
    investedAmount: '3000.00',
    dailyReward: '250.00',
    totalExpectedReturn: '12000.00',
    totalEarnedSoFar: '750.00',
    nextClickReward: '41.67',
    nextClickNumberOfDay: 2,
    clicksToday: 1,
    dailyClicksRequired: 6,
    totalClicksCompleted: 19,
    maxTotalClicks: 288,
    progressPercent: 6.6,
    canClick: false,
    secondsRemaining: 9540,
    blockReason: 'COOLDOWN_ACTIVE',
    nextClickAvailableAt: new Date(Date.now() + 9540 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

export const DEMO_TRANSACTIONS = [
  {
    id: 'demo-tx-1',
    type: 'TASK_REWARD',
    amount: '41.67',
    status: 'SUCCESS',
    provider: 'INTERNAL',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'demo-tx-2',
    type: 'REFERRAL_BONUS',
    amount: '1000.00',
    status: 'SUCCESS',
    provider: 'INTERNAL',
    createdAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'demo-tx-3',
    type: 'WITHDRAWAL',
    amount: '2500.00',
    status: 'SUCCESS',
    provider: 'ORANGE_MONEY',
    createdAt: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString(),
  },
];

export const DEMO_REFERRALS = {
  isUnlocked: true,
  referralCode: 'NOVADEMO',
  referralLink: `${window.location.origin}/register?ref=NOVADEMO`,
  stats: {
    totalRegistered: 2,
    totalValidated: 1,
    totalPending: 1,
    totalCommissions: '1000.00',
  },
  referrals: [
    {
      id: 'demo-ref-1',
      username: 'brice_douala',
      status: 'VALIDATED',
      hasActiveOrPastPack: true,
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'demo-ref-2',
      username: 'nadia_yde',
      status: 'REGISTERED',
      hasActiveOrPastPack: false,
      createdAt: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    },
  ],
  recentCommissions: [
    {
      id: 'demo-comm-1',
      amount: '1000.00',
      metadata: { referredUserId: 'demo-ref-1' },
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ],
};

export const DEMO_WITHDRAWALS = {
  minWithdrawal: '1000',
  maxWithdrawalsPerDay: 2,
  withdrawalsUsedToday: 0,
  withdrawalsRemainingToday: 2,
  withdrawalFeePercent: '0',
  withdrawals: [
    {
      id: 'demo-w-1',
      amount: '2500.00',
      operator: 'ORANGE_MONEY',
      recipientPhone: '237690001122',
      recipientAccountName: 'Demo Client',
      status: 'APPROVED',
      adminNote: 'Paiement démo simulé',
      whatsappNotified: true,
      createdAt: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString(),
    },
  ],
};

export const DEMO_ADMIN_DASHBOARD = {
  kpis: {
    totalUsers: 142,
    blockedUsers: 2,
    usersWithPack: 89,
    activeSubscribers: 76,
    activeSubscriptions: 114,
    completedSubscriptions: 19,
    totalInvested: '1485000.00',
    pendingWithdrawalsCount: 2,
    pendingWithdrawalsAmount: '35000.00',
    approvedWithdrawalsCount: 41,
    approvedWithdrawalsAmount: '520000.00',
    totalReferralBonuses: '145000.00',
    totalTaskRewards: '612000.00',
  },
  series30d: Array.from({ length: 30 }, (_, idx) => {
    const d = new Date(Date.now() - (29 - idx) * 24 * 60 * 60 * 1000);
    return {
      date: d.toISOString().slice(0, 10),
      deposits: String(25000 + ((idx * 13000) % 60000)),
      withdrawals: String(10000 + ((idx * 7000) % 30000)),
      taskRewards: '18000',
      referralBonuses: '5000',
      newUsers: (idx % 5) + 1,
    };
  }),
  recentPendingWithdrawals: [
    {
      id: 'demo-pw-1',
      amount: '15000.00',
      operator: 'ORANGE_MONEY',
      recipientPhone: '237690112233',
      recipientAccountName: 'Samuel Mvondo',
      createdAt: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
      user: { username: 'samuel_m', phone: '237690112233', balance: '2500.00' },
    },
  ],
};
