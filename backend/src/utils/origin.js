import { env } from '../config/env.js';

const DEV_LOCAL_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;
const DEV_NGROK_ORIGIN_REGEX =
  /^https:\/\/[a-z0-9-]+\.(ngrok-free\.app|ngrok-free\.dev|ngrok\.app|ngrok\.io)$/i;

function normalizeOrigin(value) {
  if (!value || typeof value !== 'string') return null;
  try {
    return new URL(value.trim()).origin;
  } catch {
    return null;
  }
}

function isAllowedOrigin(origin) {
  const configured = normalizeOrigin(env.frontendUrl);
  if (configured && origin === configured) return true;
  if (env.nodeEnv !== 'production') {
    return DEV_LOCAL_ORIGIN_REGEX.test(origin) || DEV_NGROK_ORIGIN_REGEX.test(origin);
  }
  return false;
}

/**
 * Resolves the public frontend origin matching the current request (e.g., ngrok tunnel in dev),
 * falling back to `env.frontendUrl`.
 */
export function resolvePublicOrigin(req) {
  const fallback = String(env.frontendUrl || 'http://localhost:5173').replace(/\/+$/, '');
  if (!req?.headers) return fallback;

  const headerOrigin = normalizeOrigin(req.headers.origin);
  if (headerOrigin && isAllowedOrigin(headerOrigin)) {
    return headerOrigin;
  }

  const forwardedHost = String(req.headers['x-forwarded-host'] || '')
    .split(',')[0]
    .trim();
  const forwardedProto = String(req.headers['x-forwarded-proto'] || 'https')
    .split(',')[0]
    .trim();
  if (forwardedHost) {
    const forwardedOrigin = normalizeOrigin(`${forwardedProto}://${forwardedHost}`);
    if (forwardedOrigin && isAllowedOrigin(forwardedOrigin)) {
      return forwardedOrigin;
    }
  }

  return fallback;
}
