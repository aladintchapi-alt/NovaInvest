import { AppError } from '../middlewares/errorHandler.js';

const CAMEROON_MOBILE_REGEX = /^2376\d{8}$/;

/**
 * Normalizes a Cameroon mobile phone number to `2376XXXXXXXX`.
 * Accepts formats such as `6XXXXXXXX`, `2376XXXXXXXX`, `+237 6XX XXX XXX`, or `002376XXXXXXXX`.
 */
export function normalizeCameroonPhone(rawPhone) {
  if (typeof rawPhone !== 'string' && typeof rawPhone !== 'number') {
    throw new AppError('Invalid phone number format.', 400, 'INVALID_PHONE');
  }

  let digits = String(rawPhone).replace(/\D/g, '');

  if (digits.startsWith('00237')) {
    digits = digits.slice(2);
  } else if (digits.length === 9 && digits.startsWith('6')) {
    digits = `237${digits}`;
  }

  if (!CAMEROON_MOBILE_REGEX.test(digits)) {
    throw new AppError(
      'Invalid Cameroon mobile number. Expected format: 6XXXXXXXX or +2376XXXXXXXX.',
      400,
      'INVALID_PHONE',
    );
  }

  return digits;
}

export function isValidCameroonPhone(rawPhone) {
  try {
    normalizeCameroonPhone(rawPhone);
    return true;
  } catch {
    return false;
  }
}
