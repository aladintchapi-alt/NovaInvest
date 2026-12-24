import { Prisma } from '../../generated/prisma/client.ts';
import prisma from '../config/db.js';

export const DEFAULT_WITHDRAWAL_DISABLE_REASON_KEY = 'HIGH_DEMAND_SATURATION';

export const WITHDRAWAL_DISABLE_PRESETS = {
  HIGH_DEMAND_SATURATION:
    'En raison d’une forte vague de retraits, le système est momentanément saturé. Nos équipes régulent actuellement les opérations afin de rétablir un traitement rapide et sécurisé pour tous.',
  OPERATOR_MAINTENANCE:
    'Une maintenance technique est actuellement en cours chez nos partenaires Orange Money et MTN MoMo. Les demandes de retrait reprendront dès la stabilisation complète des passerelles.',
  SECURITY_AUDIT:
    'Par mesure de sécurité et de contrôle de conformité, les demandes de retrait sont temporairement suspendues afin de vérifier l’intégrité des opérations en cours.',
  LIQUIDITY_REBALANCING:
    'Nos équipes procèdent actuellement à un rééquilibrage des comptes de règlement Mobile Money pour assurer le paiement rapide de toutes vos demandes.',
};

const PUBLIC_SETTINGS_CACHE_TTL_MS = 10_000;
const MAX_SAFE_TIMEOUT_MS = 2_147_483_647;

let cachedPublicSettings = null;
let cachedPublicReenableAt = null;
let cachedPublicSettingsAt = 0;
let autoReactivationTimer = null;

export function getCachedPublicSettings() {
  if (!cachedPublicSettings) return null;
  if (Date.now() - cachedPublicSettingsAt > PUBLIC_SETTINGS_CACHE_TTL_MS) {
    cachedPublicSettings = null;
    cachedPublicReenableAt = null;
    return null;
  }
  const effectiveReenableAt =
    cachedPublicReenableAt || cachedPublicSettings.withdrawalsReenableAt;
  if (
    cachedPublicSettings.withdrawalsEnabled === false &&
    effectiveReenableAt &&
    new Date(effectiveReenableAt) <= new Date()
  ) {
    cachedPublicSettings = null;
    cachedPublicReenableAt = null;
    return null;
  }
  return cachedPublicSettings;
}

export function setCachedPublicSettings(payload, rawReenableAt = null) {
  cachedPublicSettings = payload;
  cachedPublicReenableAt = rawReenableAt ? new Date(rawReenableAt).toISOString() : null;
  cachedPublicSettingsAt = Date.now();
}

export function invalidatePublicSettingsCache() {
  cachedPublicSettings = null;
  cachedPublicReenableAt = null;
  cachedPublicSettingsAt = 0;
}

export function serializeWithdrawalServiceStatus(settings, { forClient = false } = {}) {
  const showCountdown = settings?.withdrawalsShowCountdownToClient !== false;
  const rawReenableAt = settings?.withdrawalsReenableAt
    ? new Date(settings.withdrawalsReenableAt).toISOString()
    : null;
  return {
    withdrawalsEnabled: settings?.withdrawalsEnabled !== false,
    withdrawalsDisabledReason: settings?.withdrawalsDisabledReason || null,
    withdrawalsDisabledReasonKey: settings?.withdrawalsDisabledReasonKey || null,
    withdrawalsReenableAt: forClient && !showCountdown ? null : rawReenableAt,
    withdrawalsStatusChangedAt: settings?.withdrawalsStatusChangedAt
      ? new Date(settings.withdrawalsStatusChangedAt).toISOString()
      : null,
    withdrawalsStatusEventId: Number(settings?.withdrawalsStatusEventId || 0),
    withdrawalsShowCountdownToClient: showCountdown,
    showWithdrawalRulesToClient: Boolean(settings?.showWithdrawalRulesToClient),
    allowFullWithdrawalGlobal: Boolean(settings?.allowFullWithdrawalGlobal),
  };
}

export function scheduleAutoReactivation(reenableAt) {
  if (autoReactivationTimer) {
    clearTimeout(autoReactivationTimer);
    autoReactivationTimer = null;
  }

  if (!reenableAt) return;

  const targetMs = new Date(reenableAt).getTime();
  if (!Number.isFinite(targetMs)) return;

  const delayMs = targetMs - Date.now();
  if (delayMs <= 0) {
    autoReactivationTimer = setTimeout(() => {
      autoReactivationTimer = null;
      ensureWithdrawalAutoReactivation().catch(() => {});
    }, 250);
    autoReactivationTimer.unref?.();
    return;
  }

  const boundedDelay = Math.min(delayMs + 250, MAX_SAFE_TIMEOUT_MS);
  autoReactivationTimer = setTimeout(() => {
    autoReactivationTimer = null;
    ensureWithdrawalAutoReactivation().catch(() => {});
  }, boundedDelay);
  autoReactivationTimer.unref?.();
}

export async function ensureWithdrawalAutoReactivation() {
  let settings = await prisma.siteSetting.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });

  if (
    settings.withdrawalsEnabled === false &&
    settings.withdrawalsReenableAt &&
    new Date(settings.withdrawalsReenableAt) <= new Date()
  ) {
    const now = new Date();
    const updatedCount = await prisma.siteSetting.updateMany({
      where: { id: 1, withdrawalsEnabled: false },
      data: {
        withdrawalsEnabled: true,
        withdrawalsDisabledReason: null,
        withdrawalsDisabledReasonKey: null,
        withdrawalsReenableAt: null,
        withdrawalsStatusChangedAt: now,
        withdrawalsStatusEventId: { increment: 1 },
      },
    });
    invalidatePublicSettingsCache();
    scheduleAutoReactivation(null);

    if (updatedCount.count > 0) {
      settings = await prisma.siteSetting.findUnique({ where: { id: 1 } });
    } else {
      settings = await prisma.siteSetting.findUnique({ where: { id: 1 } });
    }
  } else if (settings.withdrawalsEnabled === false && settings.withdrawalsReenableAt) {
    scheduleAutoReactivation(settings.withdrawalsReenableAt);
  } else if (settings.withdrawalsEnabled !== false) {
    scheduleAutoReactivation(null);
  }

  return settings;
}

export async function initWithdrawalAutoReactivationScheduler() {
  await ensureWithdrawalAutoReactivation();
}

/**
 * Computes the conditional 80% max withdrawal rule using Decimal precision.
 * - If balance >= max(1250, minWithdrawal / 0.80): max withdrawable = 80% of balance (rounded down to 2 decimals).
 * - If balance < threshold: user may withdraw up to 100% of their balance (still subject to minWithdrawal).
 */
export function computeMaxWithdrawable(
  balanceInput,
  minWithdrawalInput = 1000,
  { allowFullWithdrawal = false } = {},
) {
  const balance = new Prisma.Decimal(balanceInput ?? 0).toDecimalPlaces(2);
  const minWithdrawal = new Prisma.Decimal(minWithdrawalInput ?? 1000).toDecimalPlaces(2);
  const computedThreshold = minWithdrawal.div('0.80').toDecimalPlaces(2);
  const capThreshold = Prisma.Decimal.max(new Prisma.Decimal(1250), computedThreshold);

  if (allowFullWithdrawal) {
    return {
      maxWithdrawable: balance,
      capActive: false,
      capPercent: 80,
      capThreshold,
      allowFullWithdrawal: true,
    };
  }

  if (balance.gte(capThreshold)) {
    const maxWithdrawable = balance
      .mul(80)
      .div(100)
      .toDecimalPlaces(2, Prisma.Decimal.ROUND_DOWN);
    return {
      maxWithdrawable,
      capActive: true,
      capPercent: 80,
      capThreshold,
      allowFullWithdrawal: false,
    };
  }

  return {
    maxWithdrawable: balance,
    capActive: false,
    capPercent: 80,
    capThreshold,
    allowFullWithdrawal: false,
  };
}
