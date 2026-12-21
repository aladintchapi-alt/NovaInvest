import axios from 'axios';
import prisma from '../config/db.js';
import { env } from '../config/env.js';

const DEFAULT_ADMIN_NUMBERS = ['237656232129', '237698663317', '237690145472'];

/**
 * Normalizes a phone number into Green-API chatId format (`237XXXXXXXXX@c.us`).
 */
export function formatWhatsAppChatId(phone) {
  const digits = String(phone).replace(/\D/g, '');
  const normalized = digits.startsWith('237') ? digits : `237${digits}`;
  return `${normalized}@c.us`;
}

export function isGreenApiConfigured() {
  return Boolean(env.greenApi.idInstance && env.greenApi.apiToken);
}

/**
 * Sends a WhatsApp text message via Green-API.
 */
export async function sendWhatsAppMessage(phone, message) {
  if (!isGreenApiConfigured()) {
    return {
      sent: false,
      skipped: true,
      phone,
      reason: 'Green-API credentials are not configured.',
    };
  }

  const url = `${env.greenApi.apiUrl}/waInstance${env.greenApi.idInstance}/sendMessage/${env.greenApi.apiToken}`;
  const chatId = formatWhatsAppChatId(phone);

  const response = await axios.post(
    url,
    { chatId, message },
    { timeout: 10000 },
  );

  return {
    sent: true,
    phone,
    idMessage: response.data?.idMessage || null,
  };
}

/**
 * Formats and sends a withdrawal alert to all configured admin WhatsApp numbers.
 * Never throws: failures are returned in the summary with `notifiedCount: 0`.
 */
export async function notifyAdminsWithdrawal(withdrawal, user, remainingBalance) {
  let adminNumbers = DEFAULT_ADMIN_NUMBERS;
  let siteName = 'NovaInvest';

  try {
    const settings = await prisma.siteSetting.findUnique({
      where: { id: 1 },
      select: { siteName: true, whatsappAdminNumbers: true },
    });
    if (settings?.siteName) {
      siteName = settings.siteName;
    }
    if (Array.isArray(settings?.whatsappAdminNumbers) && settings.whatsappAdminNumbers.length > 0) {
      adminNumbers = settings.whatsappAdminNumbers;
    }
  } catch {
    // Fallback to default admin numbers if settings lookup fails
  }

  const formattedDate = new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'short',
    timeStyle: 'medium',
    timeZone: 'Africa/Douala',
  }).format(new Date(withdrawal.createdAt));

  const message = [
    `*${siteName} - Demande de Retrait*`,
    `ID Demande: ${withdrawal.id}`,
    `Utilisateur: @${user.username}`,
    `Telephone compte: ${user.phone}`,
    `Montant: ${withdrawal.amount} FCFA`,
    `Operateur: ${withdrawal.operator}`,
    `Numero beneficiaire: ${withdrawal.recipientPhone}`,
    `Nom du compte: ${withdrawal.recipientAccountName}`,
    `Solde restant: ${remainingBalance} FCFA`,
    `Date: ${formattedDate}`,
  ].join('\n');

  const settled = await Promise.allSettled(
    adminNumbers.map((num) => sendWhatsAppMessage(num, message)),
  );

  const results = settled.map((item, idx) =>
    item.status === 'fulfilled'
      ? item.value
      : { sent: false, phone: adminNumbers[idx], reason: item.reason?.message },
  );

  const notifiedCount = results.filter((r) => r.sent).length;
  return { notifiedCount, totalAdmins: adminNumbers.length, results };
}
