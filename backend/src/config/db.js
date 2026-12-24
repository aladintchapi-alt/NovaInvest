import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';
import { env } from './env.js';

const globalForPrisma = globalThis;

function createPrismaClient() {
  if (!env.databaseUrl) {
    throw new Error('DATABASE_URL is not configured in environment variables.');
  }

  const adapter = new PrismaPg(
    {
      connectionString: env.databaseUrl,
      max: 10,
      idleTimeoutMillis: 15_000,
      connectionTimeoutMillis: 25_000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 5_000,
    },
    {
      onPoolError: (err) => {
        console.warn('[PG Pool Error]', err?.message || err);
      },
      onConnectionError: (err) => {
        console.warn('[PG Connection Error]', err?.message || err);
      },
    },
  );

  return new PrismaClient({
    adapter,
    transactionOptions: {
      maxWait: 20_000,
      timeout: 20_000,
    },
    log: env.nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
  });
}

export const prisma = globalForPrisma.__novainvestPrisma ?? createPrismaClient();

if (env.nodeEnv !== 'production') {
  globalForPrisma.__novainvestPrisma = prisma;
}

export async function checkDatabaseHealth() {
  await prisma.$queryRaw`SELECT 1`;
  return true;
}

export default prisma;
