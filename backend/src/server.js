import app from './app.js';
import { checkDatabaseHealth } from './config/db.js';
import { assertRequiredEnv, env } from './config/env.js';
import { initWithdrawalAutoReactivationScheduler } from './services/withdrawalStatus.service.js';

if (env.nodeEnv === 'production') {
  assertRequiredEnv(['DATABASE_URL', 'JWT_SECRET']);
  if (env.jwtSecret === 'dev-insecure-jwt-secret-change-in-prod' || env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be a strong secret (min 32 chars) in production.');
  }
}

app.listen(env.port, () => {
  console.log(`NovaInvest backend listening on http://localhost:${env.port}`);
  checkDatabaseHealth()
    .then(() => initWithdrawalAutoReactivationScheduler())
    .catch(() => {
      // Neon cold start will retry lazily on the next incoming request
    });
});
