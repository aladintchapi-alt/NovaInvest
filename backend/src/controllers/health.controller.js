import { checkDatabaseHealth } from '../config/db.js';

/**
 * Reports API liveness immediately and checks DB connectivity with a bounded 1.5s timeout
 * so Neon cold starts never cause false-offline health timeouts in the browser.
 */
export async function getHealth(_req, res) {
  let database = 'connected';

  try {
    await Promise.race([
      checkDatabaseHealth(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('DB_HEALTH_TIMEOUT')), 1500)),
    ]);
  } catch (err) {
    database = err?.message === 'DB_HEALTH_TIMEOUT' ? 'warming' : 'unavailable';
  }

  res.status(200).json({
    status: 'ok',
    service: 'NovaInvest API',
    database,
    timestamp: new Date().toISOString(),
  });
}
