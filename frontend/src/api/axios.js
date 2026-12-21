import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'novainvest_token';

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
  timeout: 20000,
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
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthEndpoint) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent('novainvest:unauthorized'));
    }

    return Promise.reject(error);
  },
);

export default api;
