import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'novainvest_token';
export const USER_STORAGE_KEY = 'novainvest_user';

const LOCAL_HOST_REGEX = /^(localhost|127\.0\.0\.1|\[::1\])$/;
const configuredApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const pointsToLocalBackend = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?\b/.test(
  configuredApiUrl,
);
const isRemoteBrowser =
  typeof window !== 'undefined' && !LOCAL_HOST_REGEX.test(window.location.hostname);

const resolvedBaseURL = isRemoteBrowser && pointsToLocalBackend ? '/api' : configuredApiUrl;

const api = axios.create({
  baseURL: resolvedBaseURL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config;
    const status = error?.response?.status;
    const errorCode = error?.response?.data?.error?.code;
    const requestUrl = config?.url || '';
    const method = String(config?.method || 'get').toLowerCase();
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    // Retry transient network/timeout/gateway failures on idempotent GET requests only
    const isTransient =
      !error?.response || status === 502 || status === 503 || status === 504;
    if (
      config &&
      method === 'get' &&
      !config._noRetry &&
      isTransient &&
      (config._retryCount || 0) < 2
    ) {
      config._retryCount = (config._retryCount || 0) + 1;
      const delayMs = 1000 * config._retryCount;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return api(config);
    }

    const isExplicitSessionEnd =
      !isAuthEndpoint &&
      (status === 401 || (status === 403 && errorCode === 'ACCOUNT_BLOCKED'));

    if (isExplicitSessionEnd) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      window.dispatchEvent(
        new CustomEvent('novainvest:unauthorized', {
          detail: { code: errorCode || 'SESSION_EXPIRED' },
        }),
      );
    }

    return Promise.reject(error);
  },
);

export default api;
