import { z } from 'zod';
import { isCloudinaryConfigured, uploadBuffer } from '../../config/cloudinary.js';
import prisma from '../../config/db.js';
import { env } from '../../config/env.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { toDecimal } from '../../services/task.service.js';
import { isGreenApiConfigured, sendWhatsAppMessage } from '../../services/whatsapp.service.js';
import { normalizeCameroonPhone } from '../../utils/phone.js';
import {
  ensureWithdrawalAutoReactivation,
  invalidatePublicSettingsCache,
  serializeWithdrawalServiceStatus,
} from '../../services/withdrawalStatus.service.js';

function parseBooleanInput(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
  }
  return undefined;
}

function parseWhatsappNumbersInput(value) {
  if (value === undefined) return undefined;
  let arr = value;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.startsWith('[')) {
      arr = JSON.parse(trimmed);
    } else {
      arr = trimmed
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  if (!Array.isArray(arr)) return arr;
  return arr.map((phone) => normalizeCameroonPhone(phone));
}

const settingsUpdateSchema = z.object({
  siteName: z.string().trim().min(2).max(80).optional(),
  logoUrl: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    z.string().trim().url().optional().nullable(),
  ),
  removeLogo: z.preprocess(parseBooleanInput, z.boolean()).optional(),
  announcementBanner: z.string().trim().max(500).optional().nullable(),
  maintenanceMode: z.preprocess(parseBooleanInput, z.boolean()).optional(),
  customStyleClient: z.preprocess(parseBooleanInput, z.boolean()).optional(),
  customStyleAdmin: z.preprocess(parseBooleanInput, z.boolean()).optional(),
  withdrawalsShowCountdownToClient: z.preprocess(parseBooleanInput, z.boolean()).optional(),
  showWithdrawalRulesToClient: z.preprocess(parseBooleanInput, z.boolean()).optional(),
  allowFullWithdrawalGlobal: z.preprocess(parseBooleanInput, z.boolean()).optional(),
  defaultSimulatorPackSlug: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
    z.string().trim().max(100).optional().nullable(),
  ),
  minWithdrawal: z.coerce.number().min(0).optional(),
  maxWithdrawalsPerDay: z.coerce.number().int().min(1).max(50).optional(),
  withdrawalFeePercent: z.coerce.number().min(0).max(100).optional(),
  whatsappAdminNumbers: z
    .preprocess(parseWhatsappNumbersInput, z.array(z.string()).min(1))
    .optional(),
  paymentAggregator: z.enum(['CAMPAY', 'NOTCHPAY', 'FAPSHI', 'SANDBOX']).optional(),
});

function serializeSettings(settings) {
  return {
    ...settings,
    ...serializeWithdrawalServiceStatus(settings),
    defaultSimulatorPackSlug: settings.defaultSimulatorPackSlug || 'nova-starter',
    minWithdrawal: settings.minWithdrawal.toString(),
    withdrawalFeePercent: settings.withdrawalFeePercent.toString(),
  };
}

function getIntegrationsStatus() {
  return {
    cloudinaryConfigured: isCloudinaryConfigured(),
    greenApiConfigured: isGreenApiConfigured(),
    campayConfigured: Boolean(
      env.paymentAggregator.campay.username && env.paymentAggregator.campay.password,
    ),
    notchpayConfigured: Boolean(env.paymentAggregator.notchpay.publicKey),
    fapshiConfigured: Boolean(
      env.paymentAggregator.fapshi.apiUser && env.paymentAggregator.fapshi.apiKey,
    ),
  };
}

export async function getAdminSettings(_req, res) {
  const settings = await ensureWithdrawalAutoReactivation();

  res.status(200).json({
    success: true,
    data: {
      settings: serializeSettings(settings),
      integrations: getIntegrationsStatus(),
    },
  });
}

export async function updateAdminSettings(req, res) {
  const parsed = settingsUpdateSchema.parse(req.body);

  const existing = await prisma.siteSetting.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });

  let logoUrl = parsed.logoUrl !== undefined ? parsed.logoUrl : existing.logoUrl;
  if (parsed.removeLogo === true) {
    logoUrl = null;
  } else if (req.file) {
    if (!isCloudinaryConfigured()) {
      throw new AppError(
        'Cloudinary non configuré dans /backend/.env (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).',
        400,
        'CLOUDINARY_NOT_CONFIGURED',
      );
    }
    const uploaded = await uploadBuffer(req.file.buffer, {
      folder: 'novainvest/branding',
    });
    logoUrl = uploaded.secure_url;
  }

  if (parsed.defaultSimulatorPackSlug) {
    const packExists = await prisma.pack.findUnique({
      where: { slug: parsed.defaultSimulatorPackSlug },
      select: { slug: true },
    });
    if (!packExists) {
      throw new AppError('Pack simulateur introuvable.', 404, 'PACK_NOT_FOUND');
    }
  }

  const updated = await prisma.siteSetting.update({
    where: { id: 1 },
    data: {
      ...(parsed.siteName !== undefined && { siteName: parsed.siteName }),
      logoUrl,
      ...(parsed.announcementBanner !== undefined && {
        announcementBanner: parsed.announcementBanner || null,
      }),
      ...(parsed.maintenanceMode !== undefined && { maintenanceMode: parsed.maintenanceMode }),
      ...(parsed.customStyleClient !== undefined && {
        customStyleClient: parsed.customStyleClient,
      }),
      ...(parsed.customStyleAdmin !== undefined && {
        customStyleAdmin: parsed.customStyleAdmin,
      }),
      ...(parsed.withdrawalsShowCountdownToClient !== undefined && {
        withdrawalsShowCountdownToClient: parsed.withdrawalsShowCountdownToClient,
      }),
      ...(parsed.showWithdrawalRulesToClient !== undefined && {
        showWithdrawalRulesToClient: parsed.showWithdrawalRulesToClient,
      }),
      ...(parsed.allowFullWithdrawalGlobal !== undefined && {
        allowFullWithdrawalGlobal: parsed.allowFullWithdrawalGlobal,
      }),
      ...(parsed.defaultSimulatorPackSlug !== undefined && {
        defaultSimulatorPackSlug: parsed.defaultSimulatorPackSlug || 'nova-starter',
      }),
      ...(parsed.minWithdrawal !== undefined && {
        minWithdrawal: toDecimal(parsed.minWithdrawal),
      }),
      ...(parsed.maxWithdrawalsPerDay !== undefined && {
        maxWithdrawalsPerDay: parsed.maxWithdrawalsPerDay,
      }),
      ...(parsed.withdrawalFeePercent !== undefined && {
        withdrawalFeePercent: toDecimal(parsed.withdrawalFeePercent),
      }),
      ...(parsed.whatsappAdminNumbers !== undefined && {
        whatsappAdminNumbers: parsed.whatsappAdminNumbers,
      }),
      ...(parsed.paymentAggregator !== undefined && {
        paymentAggregator: parsed.paymentAggregator,
      }),
    },
  });

  invalidatePublicSettingsCache();

  res.status(200).json({
    success: true,
    data: { settings: serializeSettings(updated) },
  });
}

export async function testAdminWhatsApp(req, res) {
  const settings = await prisma.siteSetting.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });

  const requestedNumbers = Array.isArray(req.body?.numbers)
    ? req.body.numbers.map((n) => normalizeCameroonPhone(n))
    : Array.isArray(settings.whatsappAdminNumbers)
      ? settings.whatsappAdminNumbers
      : [];

  const testMessage = [
    `*${settings.siteName} - Message Test Green API*`,
    `Declenche par: @${req.user.username}`,
    `Date: ${new Date().toLocaleString('fr-FR', { timeZone: 'Africa/Douala' })}`,
    'Configuration WhatsApp operationnelle.',
  ].join('\n');

  const settled = await Promise.allSettled(
    requestedNumbers.map((num) => sendWhatsAppMessage(num, testMessage)),
  );

  const results = settled.map((item, idx) =>
    item.status === 'fulfilled'
      ? item.value
      : { sent: false, phone: requestedNumbers[idx], reason: item.reason?.message },
  );

  res.status(200).json({
    success: true,
    data: {
      configured: isGreenApiConfigured(),
      sentCount: results.filter((r) => r.sent).length,
      totalAdmins: requestedNumbers.length,
      results,
    },
  });
}
