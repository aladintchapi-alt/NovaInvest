import 'dotenv/config';

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'dev-insecure-jwt-secret-change-in-prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '30d',
  admin: {
    username: process.env.ADMIN_USERNAME || 'admin',
    phone: process.env.ADMIN_PHONE || '237656232129',
    password: process.env.ADMIN_PASSWORD || '',
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  greenApi: {
    idInstance: process.env.GREEN_API_ID_INSTANCE || '',
    apiToken: process.env.GREEN_API_TOKEN || '',
    apiUrl: process.env.GREEN_API_URL || 'https://api.green-api.com',
  },
  paymentAggregator: {
    defaultProvider:
      process.env.PAYMENT_AGGREGATOR || process.env.PAYMENT_AGGREGATOR_DEFAULT || 'SANDBOX',
    campay: {
      baseUrl: process.env.PAYMENT_AGGREGATOR_CAMPAY_URL || 'https://demo.campay.net/api',
      username: process.env.PAYMENT_AGGREGATOR_CAMPAY_USERNAME || '',
      password: process.env.PAYMENT_AGGREGATOR_CAMPAY_PASSWORD || '',
      webhookSecret: process.env.PAYMENT_AGGREGATOR_CAMPAY_WEBHOOK_SECRET || '',
    },
    notchpay: {
      baseUrl: process.env.PAYMENT_AGGREGATOR_NOTCHPAY_URL || 'https://api.notchpay.co',
      publicKey: process.env.PAYMENT_AGGREGATOR_NOTCHPAY_PUBLIC_KEY || '',
      secretKey: process.env.PAYMENT_AGGREGATOR_NOTCHPAY_SECRET_KEY || '',
      webhookHash: process.env.PAYMENT_AGGREGATOR_NOTCHPAY_WEBHOOK_HASH || '',
    },
    fapshi: {
      baseUrl: process.env.PAYMENT_AGGREGATOR_FAPSHI_URL || 'https://sandbox.fapshi.com',
      apiUser: process.env.PAYMENT_AGGREGATOR_FAPSHI_API_USER || '',
      apiKey: process.env.PAYMENT_AGGREGATOR_FAPSHI_API_KEY || '',
      webhookSecret: process.env.PAYMENT_AGGREGATOR_FAPSHI_WEBHOOK_SECRET || '',
    },
  },
};

export function assertRequiredEnv(keys = ['DATABASE_URL', 'JWT_SECRET']) {
  const missing = keys.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}
