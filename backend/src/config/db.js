import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';
import { env } from './env.js';

const globalForPrisma = globalThis;

function createPrismaClient() {
  if (!env.databaseUrl) {
    throw new Error('DATABASE_URL is not configured in environment variables.');
  }

  const adapter = new PrismaPg({
    connectionString: env.databaseUrl,
  });

  return new PrismaClient({
    adapter,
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
