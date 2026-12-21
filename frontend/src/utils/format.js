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

export function getApiErrorMessage(err, fallback = 'Une erreur est survenue.') {
  const apiErr = err?.response?.data?.error;
  const firstDetail = Array.isArray(apiErr?.details) ? apiErr.details[0]?.message : null;
  if (apiErr?.message && apiErr.message !== 'Invalid request payload.') {
    return apiErr.message;
  }
  if (firstDetail) {
    return firstDetail;
  }
  return apiErr?.message || err?.response?.data?.message || fallback;
}
