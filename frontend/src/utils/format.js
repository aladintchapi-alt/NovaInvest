import { LANGUAGE_STORAGE_KEY } from '../context/languageContext.js';
import { translate } from '../i18n/translations.js';

const CAMEROON_MOBILE_REGEX = /^2376\d{8}$/;
const USERNAME_REGEX = /^[\p{L}\p{N}_.@+\-\s]+$/u;

export function normalizeUsername(raw) {
  return String(raw || '').trim().replace(/\s+/g, ' ');
}

export function isValidUsername(raw) {
  const normalized = normalizeUsername(raw);
  return normalized.length >= 3 && normalized.length <= 60 && USERNAME_REGEX.test(normalized);
}

export function formatFCFA(amount, { showDecimalsWhenWhole = false } = {}) {
  const num = Number(amount || 0);
  if (!Number.isFinite(num)) return '0 FCFA';

  const isWhole = Math.abs(num - Math.round(num)) < 0.001;
  const formatted = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: isWhole && !showDecimalsWhenWhole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(num);

  return `${formatted} FCFA`;
}

export function formatDateTime(dateInput, lang = 'fr') {
  if (!dateInput) return '-';
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateInput));
}

export function normalizeCameroonPhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('00237')) {
    digits = digits.slice(2);
  } else if (digits.length === 9 && digits.startsWith('6')) {
    digits = `237${digits}`;
  }
  return digits;
}

export function isValidCameroonPhone(raw) {
  return CAMEROON_MOBILE_REGEX.test(normalizeCameroonPhone(raw));
}

function resolveErrorLang(langOverride) {
  if (langOverride === 'fr' || langOverride === 'en') return langOverride;
  if (typeof window !== 'undefined') {
    if (window.location?.pathname?.startsWith('/admin')) return 'fr';
    try {
      const stored = window.localStorage?.getItem(LANGUAGE_STORAGE_KEY);
      if (stored === 'fr' || stored === 'en') return stored;
    } catch {
      // Ignore storage access errors
    }
  }
  return 'fr';
}

export function formatCountdownLong(seconds, lang = 'fr') {
  const total = Math.max(0, Math.ceil(Number(seconds) || 0));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  if (days > 0) {
    return lang === 'en'
      ? `${days}d ${hours}h ${String(minutes).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`
      : `${days}j ${hours}h ${String(minutes).padStart(2, '0')}min ${String(secs).padStart(2, '0')}s`;
  }
  if (hours > 0) {
    return lang === 'en'
      ? `${hours}h ${String(minutes).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`
      : `${hours}h ${String(minutes).padStart(2, '0')}min ${String(secs).padStart(2, '0')}s`;
  }
  return lang === 'en'
    ? `${minutes}m ${String(secs).padStart(2, '0')}s`
    : `${minutes} min ${String(secs).padStart(2, '0')}s`;
}

export function resolveWithdrawalPauseReason({ reasonKey, reason }, lang = 'fr') {
  const presetKeys = [
    'HIGH_DEMAND_SATURATION',
    'OPERATOR_MAINTENANCE',
    'SECURITY_AUDIT',
    'LIQUIDITY_REBALANCING',
  ];
  const key = reasonKey && presetKeys.includes(reasonKey) ? reasonKey : null;
  if (key) {
    const presetFr = translate('fr', `withdrawals.preset.${key}`);
    const trimmed = String(reason || '').trim();
    if (!trimmed || trimmed === presetFr || lang === 'en') {
      return translate(lang, `withdrawals.preset.${key}`);
    }
    return trimmed;
  }
  const custom = String(reason || '').trim();
  if (custom) return custom;
  return translate(lang, 'withdrawals.preset.HIGH_DEMAND_SATURATION');
}

function formatDurationCompact(seconds, lang = 'fr') {
  const total = Math.max(1, Math.ceil(Number(seconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  if (hours > 0) {
    return lang === 'en'
      ? `${hours}h ${String(minutes).padStart(2, '0')}m`
      : `${hours}h ${String(minutes).padStart(2, '0')}min`;
  }
  if (minutes > 0) {
    return lang === 'en' ? `${minutes}m ${secs}s` : `${minutes} min ${secs}s`;
  }
  return `${secs}s`;
}

function resolveValidationMessage(details, lang) {
  if (!Array.isArray(details) || details.length === 0) {
    return translate(lang, 'errors.VALIDATION_GENERIC');
  }
  const issue = details[0] || {};
  const path = String(issue.path || '');
  const issueCode = String(issue.code || '');
  const rawMsg = String(issue.message || '').toLowerCase();

  if (path === 'identifier' || rawMsg.includes('identifier')) {
    return translate(lang, 'errors.field.identifierRequired');
  }
  if (path === 'password') {
    if (issueCode === 'too_big' || rawMsg.includes('most')) {
      return translate(lang, 'errors.field.passwordMax');
    }
    if (issueCode === 'too_small' || rawMsg.includes('at least') || rawMsg.includes('4')) {
      return rawMsg.includes('required')
        ? translate(lang, 'errors.field.passwordRequired')
        : translate(lang, 'errors.field.passwordMin');
    }
    return translate(lang, 'errors.field.passwordRequired');
  }
  if (path === 'username') {
    if (issueCode === 'too_small' || rawMsg.includes('at least 3')) {
      return translate(lang, 'errors.field.usernameMin');
    }
    if (issueCode === 'too_big' || rawMsg.includes('at most 60')) {
      return translate(lang, 'errors.field.usernameMax');
    }
    return translate(lang, 'errors.field.usernameChars');
  }
  if (path === 'phone' || path === 'recipientPhone') {
    return translate(lang, 'errors.field.phoneInvalid');
  }
  if (path === 'operator') {
    return translate(lang, 'errors.field.operatorInvalid');
  }
  if (path === 'recipientAccountName') {
    if (issueCode === 'too_big' || rawMsg.includes('too long')) {
      return translate(lang, 'errors.field.recipientNameMax');
    }
    return translate(lang, 'errors.field.recipientNameRequired');
  }
  if (path === 'amount') {
    return translate(lang, 'errors.INVALID_AMOUNT');
  }
  if (path === 'referralCode') {
    return translate(lang, 'errors.INVALID_REFERRAL_CODE');
  }

  return translate(lang, 'errors.VALIDATION_GENERIC');
}

export function getApiErrorCode(err) {
  return err?.response?.data?.error?.code || null;
}

export function getApiErrorField(err) {
  const apiErr = err?.response?.data?.error;
  if (!apiErr) return null;
  if (apiErr.details && !Array.isArray(apiErr.details) && apiErr.details.field) {
    return String(apiErr.details.field);
  }
  if (Array.isArray(apiErr.details) && apiErr.details[0]?.path) {
    return String(apiErr.details[0].path);
  }
  switch (apiErr.code) {
    case 'LOGIN_USERNAME_NOT_FOUND':
    case 'LOGIN_PHONE_NOT_FOUND':
    case 'LOGIN_PHONE_INVALID_OR_NOT_FOUND':
      return 'identifier';
    case 'LOGIN_WRONG_PASSWORD':
      return 'password';
    case 'USERNAME_ALREADY_EXISTS':
      return 'username';
    case 'PHONE_ALREADY_EXISTS':
    case 'INVALID_PHONE':
      return 'phone';
    case 'INVALID_REFERRAL_CODE':
      return 'referralCode';
    case 'INVALID_AMOUNT':
    case 'BELOW_MIN_WITHDRAWAL':
    case 'INSUFFICIENT_BALANCE':
      return 'amount';
    default:
      return null;
  }
}

export function getApiErrorMessage(err, fallback, langOverride) {
  const lang = resolveErrorLang(langOverride);
  const isAdminRoute =
    typeof window !== 'undefined' && Boolean(window.location?.pathname?.startsWith('/admin'));

  // Network / timeout errors (no HTTP response)
  if (!err?.response) {
    const errCode = String(err?.code || '').toUpperCase();
    const errMsg = String(err?.message || '').toLowerCase();
    if (errCode === 'ECONNABORTED' || errMsg.includes('timeout')) {
      return translate(lang, 'errors.REQUEST_TIMEOUT');
    }
    return translate(lang, 'errors.NETWORK_OFFLINE');
  }

  const status = err.response.status;
  const apiErr = err.response.data?.error;
  const code = apiErr?.code;
  const details = apiErr?.details;

  if (code === 'VALIDATION_ERROR') {
    if (isAdminRoute && apiErr?.message && apiErr.message !== 'Invalid request payload.') {
      return apiErr.message;
    }
    return resolveValidationMessage(details, lang);
  }

  if (code === 'RATE_LIMIT_EXCEEDED') {
    const scope = details && !Array.isArray(details) ? details.scope : null;
    if (scope === 'auth') return translate(lang, 'errors.RATE_LIMIT_AUTH');
    if (scope === 'click') return translate(lang, 'errors.RATE_LIMIT_CLICK');
    if (scope === 'withdrawal') return translate(lang, 'errors.RATE_LIMIT_WITHDRAWAL');
    return translate(lang, 'errors.RATE_LIMIT_EXCEEDED');
  }

  if (code === 'COOLDOWN_ACTIVE') {
    const secs = details && !Array.isArray(details) ? details.secondsRemaining : null;
    if (secs) {
      return translate(lang, 'errors.COOLDOWN_ACTIVE', {
        time: formatDurationCompact(secs, lang),
      });
    }
    return translate(lang, 'errors.COOLDOWN_ACTIVE_SHORT');
  }

  if (code === 'DAILY_LIMIT_REACHED') {
    const secs = details && !Array.isArray(details) ? details.secondsRemaining : null;
    const count = (details && !Array.isArray(details) && details.dailyClicksRequired) || 6;
    if (secs) {
      return translate(lang, 'errors.DAILY_LIMIT_REACHED', {
        count,
        time: formatDurationCompact(secs, lang),
      });
    }
    return translate(lang, 'errors.DAILY_LIMIT_REACHED_SHORT');
  }

  if (code === 'BELOW_MIN_WITHDRAWAL') {
    const min = details && !Array.isArray(details) ? details.minWithdrawal : null;
    if (min !== null && min !== undefined) {
      return translate(lang, 'errors.BELOW_MIN_WITHDRAWAL', { min: formatFCFA(min) });
    }
    return translate(lang, 'errors.BELOW_MIN_WITHDRAWAL_GENERIC');
  }

  if (code === 'INSUFFICIENT_BALANCE') {
    const bal = details && !Array.isArray(details) ? details.availableBalance : null;
    if (bal !== null && bal !== undefined) {
      return translate(lang, 'errors.INSUFFICIENT_BALANCE', { balance: formatFCFA(bal) });
    }
    return translate(lang, 'errors.INSUFFICIENT_BALANCE_GENERIC');
  }

  if (code === 'DAILY_WITHDRAWAL_LIMIT') {
    const max = details && !Array.isArray(details) ? details.maxWithdrawalsPerDay : null;
    if (max !== null && max !== undefined) {
      return translate(lang, 'errors.DAILY_WITHDRAWAL_LIMIT', { max });
    }
    return translate(lang, 'errors.DAILY_WITHDRAWAL_LIMIT_GENERIC');
  }

  if (code === 'EXCEEDS_MAX_WITHDRAWABLE') {
    const showRules = details && !Array.isArray(details) && details.showRules === true;
    const max = details && !Array.isArray(details) ? details.maxWithdrawable : null;
    const bal = details && !Array.isArray(details) ? details.availableBalance : null;
    if (showRules && max !== null && max !== undefined && bal !== null && bal !== undefined) {
      return translate(lang, 'errors.EXCEEDS_MAX_WITHDRAWABLE', {
        max: formatFCFA(max),
        balance: formatFCFA(bal),
      });
    }
    return translate(lang, 'errors.EXCEEDS_MAX_WITHDRAWABLE_GENERIC');
  }

  if (code === 'WITHDRAWALS_DISABLED') {
    const reasonText =
      details && !Array.isArray(details)
        ? resolveWithdrawalPauseReason(
            { reasonKey: details.reasonKey, reason: details.reason },
            lang,
          )
        : '';
    if (reasonText) {
      return translate(lang, 'errors.WITHDRAWALS_DISABLED', { reason: reasonText });
    }
    return translate(lang, 'errors.WITHDRAWALS_DISABLED_GENERIC');
  }

  if (code === 'UNIQUE_CONSTRAINT') {
    const target = details && !Array.isArray(details) ? String(details.target || '') : '';
    if (target.includes('phone')) return translate(lang, 'errors.PHONE_ALREADY_EXISTS');
    if (target.includes('username')) return translate(lang, 'errors.USERNAME_ALREADY_EXISTS');
    return translate(lang, 'errors.UNIQUE_CONSTRAINT');
  }

  if (code) {
    const translationKey = `errors.${code}`;
    const translated = translate(lang, translationKey);
    if (translated !== translationKey) {
      return translated;
    }
  }

  // Admin stays French: allow explicit French backend messages for admin-specific errors
  if (isAdminRoute && apiErr?.message && apiErr.message !== 'Invalid request payload.') {
    return apiErr.message;
  }

  if (status === 429) return translate(lang, 'errors.RATE_LIMIT_EXCEEDED');
  if (status === 503) return translate(lang, 'errors.MAINTENANCE_MODE');
  if (status === 401) return translate(lang, 'errors.SESSION_EXPIRED');
  if (status === 403) return translate(lang, 'errors.FORBIDDEN');
  if (status >= 500) return translate(lang, 'errors.SERVER_ERROR');

  return fallback || translate(lang, 'errors.GENERIC');
}
