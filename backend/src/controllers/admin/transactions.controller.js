import { z } from 'zod';
import prisma from '../../config/db.js';
import { processDepositTransaction } from '../../services/subscription.service.js';

const listTxQuerySchema = z.object({
  type: z
    .enum(['DEPOSIT', 'TASK_REWARD', 'REFERRAL_BONUS', 'WITHDRAWAL', 'ADMIN_ADJUSTMENT'])
    .optional(),
  status: z.enum(['PENDING', 'SUCCESS', 'FAILED', 'REJECTED']).optional(),
  provider: z.enum(['ORANGE_MONEY', 'MTN_MOMO', 'INTERNAL']).optional(),
  userId: z.string().trim().optional(),
  search: z.string().trim().optional(),
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

const validateDepositSchema = z.object({
  note: z.string().trim().max(300).optional(),
});

export async function listAdminTransactions(req, res) {
  const { type, status, provider, userId, search, dateFrom, dateTo, page, limit } =
    listTxQuerySchema.parse(req.query);

  const where = {
    ...(type && { type }),
    ...(status && { status }),
    ...(provider && { provider }),
    ...(userId && { userId }),
    ...((dateFrom || dateTo) && {
      createdAt: {
        ...(dateFrom && { gte: new Date(dateFrom) }),
        ...(dateTo && { lte: new Date(dateTo) }),
      },
    }),
    ...(search && {
      OR: [
        { externalRef: { contains: search, mode: 'insensitive' } },
        { user: { username: { contains: search, mode: 'insensitive' } } },
        { user: { phone: { contains: search, mode: 'insensitive' } } },
      ],
    }),
  };

  const [total, transactions] = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            phone: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      transactions: transactions.map((t) => ({
        ...t,
        amount: t.amount.toString(),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
}

export async function validateAdminDeposit(req, res) {
  const { id } = req.params;
  const parsed = validateDepositSchema.parse(req.body || {});

  const result = await processDepositTransaction({
    transactionId: id,
    status: 'SUCCESS',
    aggregator: 'ADMIN_MANUAL',
    extraMetadata: {
      via: 'ADMIN_MANUAL_VALIDATION',
      validatedByAdminId: req.user.id,
      note: parsed.note || 'Validated manually by admin',
    },
  });

  res.status(200).json({
    success: true,
    data: result,
  });
}
