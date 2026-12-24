import { z } from 'zod';
import { uploadBuffer } from '../../config/cloudinary.js';
import prisma from '../../config/db.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { notifyAdminsWithdrawal } from '../../services/whatsapp.service.js';
import {
  DEFAULT_WITHDRAWAL_DISABLE_REASON_KEY,
  WITHDRAWAL_DISABLE_PRESETS,
  ensureWithdrawalAutoReactivation,
  invalidatePublicSettingsCache,
  scheduleAutoReactivation,
  serializeWithdrawalServiceStatus,
} from '../../services/withdrawalStatus.service.js';

const serviceStatusSchema = z.object({
  enabled: z.boolean().optional(),
  showCountdownToClient: z.boolean().optional(),
  showWithdrawalRulesToClient: z.boolean().optional(),
  allowFullWithdrawalGlobal: z.boolean().optional(),
  reasonKey: z
    .enum([
      'HIGH_DEMAND_SATURATION',
      'OPERATOR_MAINTENANCE',
      'SECURITY_AUDIT',
      'LIQUIDITY_REBALANCING',
      'CUSTOM',
    ])
    .optional(),
  reason: z.string().trim().max(500).optional().nullable(),
  durationMode: z.enum(['TIMED', 'INDEFINITE']).optional(),
  durationValue: z.coerce.number().int().min(1).max(10000).optional().nullable(),
  durationUnit: z.enum(['MINUTES', 'HOURS', 'DAYS']).optional().nullable(),
});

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

  const [settings, total, withdrawals] = await Promise.all([
    ensureWithdrawalAutoReactivation(),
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
      serviceStatus: serializeWithdrawalServiceStatus(settings),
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

export async function updateWithdrawalServiceStatus(req, res) {
  const parsed = serviceStatusSchema.parse(req.body);
  const current = await prisma.siteSetting.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });

  const now = new Date();
  const extraToggleData = {
    ...(parsed.showCountdownToClient !== undefined && {
      withdrawalsShowCountdownToClient: parsed.showCountdownToClient,
    }),
    ...(parsed.showWithdrawalRulesToClient !== undefined && {
      showWithdrawalRulesToClient: parsed.showWithdrawalRulesToClient,
    }),
    ...(parsed.allowFullWithdrawalGlobal !== undefined && {
      allowFullWithdrawalGlobal: parsed.allowFullWithdrawalGlobal,
    }),
  };

  if (parsed.enabled === undefined) {
    if (Object.keys(extraToggleData).length === 0) {
      return res.status(200).json({
        success: true,
        data: {
          serviceStatus: serializeWithdrawalServiceStatus(current),
        },
      });
    }

    const updated = await prisma.siteSetting.update({
      where: { id: 1 },
      data: extraToggleData,
    });
    invalidatePublicSettingsCache();

    return res.status(200).json({
      success: true,
      data: {
        serviceStatus: serializeWithdrawalServiceStatus(updated),
      },
    });
  }

  if (parsed.enabled === true) {
    const wasDisabled = current.withdrawalsEnabled === false;
    const updated = await prisma.siteSetting.update({
      where: { id: 1 },
      data: {
        withdrawalsEnabled: true,
        withdrawalsDisabledReason: null,
        withdrawalsDisabledReasonKey: null,
        withdrawalsReenableAt: null,
        ...extraToggleData,
        ...(wasDisabled && {
          withdrawalsStatusChangedAt: now,
          withdrawalsStatusEventId: { increment: 1 },
        }),
      },
    });
    scheduleAutoReactivation(null);
    invalidatePublicSettingsCache();

    return res.status(200).json({
      success: true,
      data: {
        serviceStatus: serializeWithdrawalServiceStatus(updated),
      },
    });
  }

  const reasonKey = parsed.reasonKey || DEFAULT_WITHDRAWAL_DISABLE_REASON_KEY;
  const presetText = WITHDRAWAL_DISABLE_PRESETS[reasonKey] || '';
  const finalReason = String(parsed.reason || '').trim() || presetText;

  if (finalReason.length < 5) {
    throw new AppError(
      'Veuillez renseigner un motif d’indisponibilité clair (min 5 caractères).',
      400,
      'VALIDATION_ERROR',
    );
  }

  let reenableAt = null;
  if (parsed.durationMode === 'TIMED') {
    const value = Number(parsed.durationValue);
    const unit = parsed.durationUnit;
    if (!Number.isFinite(value) || value < 1 || !unit) {
      throw new AppError(
        'Veuillez indiquer une durée valide et une unité (minutes, heures ou jours).',
        400,
        'VALIDATION_ERROR',
      );
    }
    const unitMs =
      unit === 'MINUTES' ? 60_000 : unit === 'HOURS' ? 3_600_000 : 86_400_000;
    const maxMs = 365 * 86_400_000;
    const durationMs = Math.min(Math.round(value) * unitMs, maxMs);
    reenableAt = new Date(now.getTime() + durationMs);
  }

  const prevReenableIso = current.withdrawalsReenableAt
    ? new Date(current.withdrawalsReenableAt).toISOString()
    : null;
  const nextReenableIso = reenableAt ? reenableAt.toISOString() : null;
  const pauseChanged =
    current.withdrawalsEnabled !== false ||
    current.withdrawalsDisabledReason !== finalReason ||
    current.withdrawalsDisabledReasonKey !== reasonKey ||
    prevReenableIso !== nextReenableIso;

  const updated = await prisma.siteSetting.update({
    where: { id: 1 },
    data: {
      withdrawalsEnabled: false,
      withdrawalsDisabledReason: finalReason,
      withdrawalsDisabledReasonKey: reasonKey,
      withdrawalsReenableAt: reenableAt,
      ...extraToggleData,
      ...(pauseChanged && {
        withdrawalsStatusChangedAt: now,
        withdrawalsStatusEventId: { increment: 1 },
      }),
    },
  });

  scheduleAutoReactivation(reenableAt);
  invalidatePublicSettingsCache();

  return res.status(200).json({
    success: true,
    data: {
      serviceStatus: serializeWithdrawalServiceStatus(updated),
    },
  });
}
