const CAMEROON_MOBILE_REGEX = /^2376\d{8}$/;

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

export function formatDateTime(dateInput) {
  if (!dateInput) return '-';
  return new Intl.DateTimeFormat('fr-FR', {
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
  return (
    err?.response?.data?.error?.message ||
    err?.response?.data?.message ||
    err?.message ||
    fallback
  );
}
