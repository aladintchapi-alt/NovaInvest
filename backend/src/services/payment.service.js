import crypto from 'node:crypto';
import axios from 'axios';
import prisma from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../middlewares/errorHandler.js';

function timingSafeHexEqual(provided, expected) {
  if (!provided || !expected) return false;
  const sigBuf = Buffer.from(String(provided).trim());
  const expBuf = Buffer.from(String(expected).trim());
  return sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);
}

function hmacSha256Hex(secret, rawBody) {
  return crypto
    .createHmac('sha256', secret)
    .update(typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody))
    .digest('hex');
}

class CampayAdapter {
  name = 'CAMPAY';

  async initiateDeposit({ amount, phone, operator, externalRef, description }) {
    const { baseUrl, username, password } = env.paymentAggregator.campay;
    if (!username || !password) {
      throw new AppError('CamPay credentials are not configured.', 500, 'PAYMENT_CONFIG_ERROR');
    }

    const authRes = await axios.post(`${baseUrl}/token/`, { username, password }, { timeout: 10000 });
    const token = authRes.data?.token;

    const collectRes = await axios.post(
      `${baseUrl}/collect/`,
      {
        amount: String(Math.round(Number(amount))),
        currency: 'XAF',
        from: phone,
        description: `${description} (${operator})`,
        external_reference: externalRef,
      },
      { headers: { Authorization: `Token ${token}` }, timeout: 15000 },
    );

    return {
      provider: this.name,
      operator,
      externalRef,
      providerRef: collectRes.data?.reference || externalRef,
      status: 'PENDING',
      raw: collectRes.data,
    };
  }

  verifyWebhookSignature({ headers, rawBody }) {
    const secret = env.paymentAggregator.campay.webhookSecret;
    if (!secret) return false;
    const signature = headers['x-campay-signature'] || headers['x-webhook-signature'];
    return timingSafeHexEqual(signature, hmacSha256Hex(secret, rawBody));
  }

  parseWebhookPayload(body) {
    const rawStatus = String(body?.status || '').toUpperCase();
    return {
      aggregator: this.name,
      externalRef: body?.external_reference || body?.externalRef,
      providerRef: body?.reference || null,
      amount: body?.amount ?? null,
      status: rawStatus === 'SUCCESSFUL' || rawStatus === 'SUCCESS' ? 'SUCCESS' : 'FAILED',
      raw: body,
    };
  }
}

class NotchpayAdapter {
  name = 'NOTCHPAY';

  async initiateDeposit({ amount, phone, operator, externalRef, description, user }) {
    const { baseUrl, publicKey } = env.paymentAggregator.notchpay;
    if (!publicKey) {
      throw new AppError('NotchPay credentials are not configured.', 500, 'PAYMENT_CONFIG_ERROR');
    }

    const channel = operator === 'ORANGE_MONEY' ? 'cm.orange' : 'cm.mtn';
    const res = await axios.post(
      `${baseUrl}/payments/initialize`,
      {
        amount: Number(amount),
        currency: 'XAF',
        reference: externalRef,
        description,
        channel,
        customer: {
          name: user?.username || 'NovaInvest User',
          phone,
        },
      },
      { headers: { Authorization: publicKey }, timeout: 15000 },
    );

    return {
      provider: this.name,
      operator,
      externalRef,
      providerRef: res.data?.transaction?.reference || externalRef,
      authorizationUrl: res.data?.authorization_url || null,
      status: 'PENDING',
      raw: res.data,
    };
  }

  verifyWebhookSignature({ headers, rawBody }) {
    const secret = env.paymentAggregator.notchpay.webhookHash;
    if (!secret) return false;
    const signature = headers['x-notch-signature'] || headers['x-webhook-signature'];
    return timingSafeHexEqual(signature, hmacSha256Hex(secret, rawBody));
  }

  parseWebhookPayload(body) {
    const data = body?.data || body;
    const event = String(body?.event || '').toLowerCase();
    const rawStatus = String(data?.status || '').toUpperCase();
    const isSuccess = event === 'payment.complete' || rawStatus === 'COMPLETE' || rawStatus === 'SUCCESS';

    return {
      aggregator: this.name,
      externalRef: data?.merchant_reference || data?.reference || body?.externalRef,
      providerRef: data?.reference || null,
      amount: data?.amount ?? null,
      status: isSuccess ? 'SUCCESS' : 'FAILED',
      raw: body,
    };
  }
}

class FapshiAdapter {
  name = 'FAPSHI';

  async initiateDeposit({ amount, phone, operator, externalRef, description, user }) {
    const { baseUrl, apiUser, apiKey } = env.paymentAggregator.fapshi;
    if (!apiUser || !apiKey) {
      throw new AppError('Fapshi credentials are not configured.', 500, 'PAYMENT_CONFIG_ERROR');
    }

    const medium = operator === 'ORANGE_MONEY' ? 'orange money' : 'mobile money';
    const res = await axios.post(
      `${baseUrl}/direct-pay`,
      {
        amount: Number(amount),
        phone,
        medium,
        externalId: externalRef,
        userId: user?.id,
        message: description,
      },
      { headers: { apiuser: apiUser, apikey: apiKey }, timeout: 15000 },
    );

    return {
      provider: this.name,
      operator,
      externalRef,
      providerRef: res.data?.transId || externalRef,
      status: 'PENDING',
      raw: res.data,
    };
  }

  verifyWebhookSignature({ headers, rawBody }) {
    const secret = env.paymentAggregator.fapshi.webhookSecret;
    if (!secret) return false;
    const signature = headers['x-fapshi-signature'] || headers['x-webhook-signature'];
    return timingSafeHexEqual(signature, hmacSha256Hex(secret, rawBody));
  }

  parseWebhookPayload(body) {
    const rawStatus = String(body?.status || '').toUpperCase();
    return {
      aggregator: this.name,
      externalRef: body?.externalId || body?.externalRef,
      providerRef: body?.transId || null,
      amount: body?.amount ?? null,
      status: rawStatus === 'SUCCESSFUL' || rawStatus === 'SUCCESS' ? 'SUCCESS' : 'FAILED',
      raw: body,
    };
  }
}

class SandboxAdapter {
  name = 'SANDBOX';

  async initiateDeposit({ amount, phone, operator, externalRef, description }) {
    return {
      provider: this.name,
      operator,
      phone,
      amount: String(amount),
      description,
      externalRef,
      providerRef: `SBX-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
      status: 'PENDING',
      message: 'Sandbox Mobile Money payment initialized. Confirm via /api/payments/webhook.',
    };
  }

  verifyWebhookSignature() {
    return true;
  }

  parseWebhookPayload(body) {
    const rawStatus = String(body?.status || 'SUCCESS').toUpperCase();
    return {
      aggregator: this.name,
      externalRef: body?.externalRef || body?.external_reference || body?.reference,
      providerRef: body?.providerRef || body?.reference || null,
      amount: body?.amount ?? null,
      status: rawStatus === 'SUCCESS' || rawStatus === 'SUCCESSFUL' ? 'SUCCESS' : 'FAILED',
      raw: body,
    };
  }
}

const ADAPTERS = {
  CAMPAY: new CampayAdapter(),
  NOTCHPAY: new NotchpayAdapter(),
  FAPSHI: new FapshiAdapter(),
  SANDBOX: new SandboxAdapter(),
};

/**
 * Resolves the active payment aggregator from SiteSetting or environment default.
 */
export async function getActiveAggregator() {
  try {
    const settings = await prisma.siteSetting.findUnique({
      where: { id: 1 },
      select: { paymentAggregator: true },
    });
    return settings?.paymentAggregator || env.paymentAggregator.defaultProvider;
  } catch {
    return env.paymentAggregator.defaultProvider;
  }
}

export function getPaymentAdapter(aggregator) {
  const key = String(aggregator || 'SANDBOX').toUpperCase();
  const adapter = ADAPTERS[key];
  if (!adapter) {
    throw new AppError(`Unsupported payment aggregator: ${aggregator}`, 400, 'UNSUPPORTED_AGGREGATOR');
  }
  return adapter;
}

/**
 * Initiates a Mobile Money deposit through the active aggregator adapter.
 */
export async function initiateDeposit({
  amount,
  phone,
  operator,
  externalRef = `NV-${crypto.randomUUID()}`,
  description = 'Souscription pack NovaInvest',
  user = null,
  aggregatorOverride = null,
}) {
  const aggregator = aggregatorOverride || (await getActiveAggregator());
  const adapter = getPaymentAdapter(aggregator);

  return adapter.initiateDeposit({
    amount,
    phone,
    operator,
    externalRef,
    description,
    user,
  });
}

/**
 * Validates webhook signature and parses payload via the active aggregator configured in SiteSetting.
 * Never trusts an untrusted query/body aggregator hint to prevent signature-bypass spoofing.
 */
export async function verifyAndParseWebhook({ headers, body, rawBody }) {
  const activeAggregator = await getActiveAggregator();
  const adapter = getPaymentAdapter(activeAggregator);

  const validSignature = adapter.verifyWebhookSignature({ headers, rawBody, body });
  if (!validSignature) {
    throw new AppError('Invalid payment webhook signature.', 401, 'INVALID_WEBHOOK_SIGNATURE');
  }

  const parsed = adapter.parseWebhookPayload(body);
  if (!parsed.externalRef) {
    throw new AppError('Missing externalRef in payment webhook payload.', 400, 'INVALID_WEBHOOK_PAYLOAD');
  }

  return parsed;
}
