import { verifyAndParseWebhook } from '../services/payment.service.js';
import { processDepositTransaction } from '../services/subscription.service.js';

export async function handlePaymentWebhook(req, res) {
  const parsed = await verifyAndParseWebhook({
    headers: req.headers,
    body: req.body,
    rawBody: req.rawBody,
  });

  const result = await processDepositTransaction({
    externalRef: parsed.externalRef,
    status: parsed.status,
    paidAmount: parsed.amount,
    aggregator: parsed.aggregator,
    providerRef: parsed.providerRef,
    extraMetadata: { via: 'WEBHOOK' },
  });

  res.status(200).json({
    success: true,
    data: result,
  });
}
