import { z } from 'zod';
import { uploadBuffer } from '../../config/cloudinary.js';
import prisma from '../../config/db.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { notifyAdminsWithdrawal } from '../../services/whatsapp.service.js';

const listQuerySchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
  operator: z.enum(['ORANGE_MONEY', 'MTN_MOMO']).optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const approveSchema = z.object({
  adminNote: z.string().trim().max(500).optional().nullable(),
  proofImageUrl: z.string().trim().url().optional().nullable(),
});

const rejectSchema = z
  .object({
    adminNote: z.string().trim().min(3).max(500).optional(),
    reason: z.string().trim().min(3).max(500).optional(),
  })
  .refine((data) => Boolean(data.adminNote || data.reason), {
    message: 'Rejection reason (adminNote) is required.',
    path: ['adminNote'],
  });

export async function listAdminWithdrawals(req, res) {
  const { status, operator, search, page, limit } = listQuerySchema.parse(req.query);

  const where = {
    ...(status && { status }),
    ...(operator && { operator }),
    ...(search && {
      OR: [
        { recipientPhone: { contains: search, mode: 'insensitive' } },
        { recipientAccountName: { contains: search, mode: 'insensitive' } },
        { user: { username: { contains: search, mode: 'insensitive' } } },
        { user: { phone: { contains: search, mode: 'insensitive' } } },
      ],
    }),
  };

  const [total, withdrawals] = await Promise.all([
    prisma.withdrawalRequest.count({ where }),
    prisma.withdrawalRequest.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            phone: true,
            balance: true,
          },
        },
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      withdrawals: withdrawals.map((w) => ({
        ...w,
        amount: w.amount.toString(),
        user: {
          ...w.user,
          balance: w.user.balance.toString(),
        },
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

export async function approveAdminWithdrawal(req, res) {
  const { id } = req.params;
  const parsed = approveSchema.parse(req.body || {});

  let proofImageUrl = parsed.proofImageUrl ?? null;
  if (req.file) {
    const uploaded = await uploadBuffer(req.file.buffer, {
      folder: 'novainvest/withdrawals',
    });
    proofImageUrl = uploaded.secure_url;
  }

  const now = new Date();

  const updated = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw`
      SELECT id FROM "WithdrawalRequest"
      WHERE id = ${id}
      FOR UPDATE
    `;

    if (!locked || locked.length === 0) {
      throw new AppError('Withdrawal request not found.', 404, 'WITHDRAWAL_NOT_FOUND');
    }

    const withdrawal = await tx.withdrawalRequest.findUnique({ where: { id } });
    if (!withdrawal) {
      throw new AppError('Withdrawal request not found.', 404, 'WITHDRAWAL_NOT_FOUND');
    }

    if (withdrawal.status !== 'PENDING') {
      throw new AppError(
        `Withdrawal request is already ${withdrawal.status}.`,
        409,
        'WITHDRAWAL_ALREADY_PROCESSED',
      );
    }

    const approved = await tx.withdrawalRequest.update({
      where: { id },
      data: {
        status: 'APPROVED',
        adminNote: parsed.adminNote ?? null,
        proofImageUrl,
        processedAt: now,
      },
    });

    await tx.user.update({
      where: { id: withdrawal.userId },
      data: {
        totalWithdrawn: { increment: withdrawal.amount },
      },
    });

    await tx.transaction.updateMany({
      where: {
        userId: withdrawal.userId,
        type: 'WITHDRAWAL',
        status: 'PENDING',
        metadata: { path: ['withdrawalRequestId'], equals: withdrawal.id },
      },
      data: {
        status: 'SUCCESS',
      },
    });

    return approved;
  });

  res.status(200).json({
    success: true,
    data: {
      withdrawal: {
        ...updated,
        amount: updated.amount.toString(),
      },
    },
  });
}

export async function rejectAdminWithdrawal(req, res) {
  const { id } = req.params;
  const parsed = rejectSchema.parse(req.body || {});
  const adminNote = parsed.adminNote || parsed.reason;
  const now = new Date();

  const { withdrawal, updatedBalance } = await prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw`
      SELECT id FROM "WithdrawalRequest"
      WHERE id = ${id}
      FOR UPDATE
    `;

    if (!locked || locked.length === 0) {
      throw new AppError('Withdrawal request not found.', 404, 'WITHDRAWAL_NOT_FOUND');
    }

    const existing = await tx.withdrawalRequest.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Withdrawal request not found.', 404, 'WITHDRAWAL_NOT_FOUND');
    }

    if (existing.status !== 'PENDING') {
      throw new AppError(
        `Withdrawal request is already ${existing.status}.`,
        409,
        'WITHDRAWAL_ALREADY_PROCESSED',
      );
    }

    await tx.$queryRaw`
      SELECT id FROM "User"
      WHERE id = ${existing.userId}
      FOR UPDATE
    `;

    const rejected = await tx.withdrawalRequest.update({
      where: { id },
      data: {
        status: 'REJECTED',
        adminNote,
        processedAt: now,
      },
    });

    const user = await tx.user.update({
      where: { id: existing.userId },
      data: {
        balance: { increment: existing.amount },
      },
      select: { balance: true },
    });

    await tx.transaction.updateMany({
      where: {
        userId: existing.userId,
        type: 'WITHDRAWAL',
        status: 'PENDING',
        metadata: { path: ['withdrawalRequestId'], equals: existing.id },
      },
      data: {
        status: 'REJECTED',
      },
    });

    return { withdrawal: rejected, updatedBalance: user.balance.toString() };
  });

  res.status(200).json({
    success: true,
    data: {
      withdrawal: {
        ...withdrawal,
        amount: withdrawal.amount.toString(),
      },
      refundedUserBalance: updatedBalance,
    },
  });
}

export async function resendWithdrawalWhatsApp(req, res) {
  const { id } = req.params;

  const withdrawal = await prisma.withdrawalRequest.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          phone: true,
          balance: true,
        },
      },
    },
  });

  if (!withdrawal) {
    throw new AppError('Withdrawal request not found.', 404, 'WITHDRAWAL_NOT_FOUND');
  }

  const notifyResult = await notifyAdminsWithdrawal(
    withdrawal,
    withdrawal.user,
    withdrawal.user.balance.toString(),
  );

  const whatsappNotified = notifyResult.notifiedCount > 0;
  if (whatsappNotified && !withdrawal.whatsappNotified) {
    await prisma.withdrawalRequest.update({
      where: { id },
      data: { whatsappNotified: true },
    });
  }

  res.status(200).json({
    success: true,
    data: {
      whatsappNotified,
      ...notifyResult,
    },
  });
}
