import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import api, { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../api/axios.js';
import { translate } from '../i18n/translations.js';
import { buildDemoUser } from '../utils/demoData.js';
import { AuthContext } from './authContext.js';
import { LANGUAGE_STORAGE_KEY } from './languageContext.js';

const DEMO_ROLE_STORAGE_KEY = 'novainvest_demo_role';
const SYNC_THROTTLE_MS = 15_000;

function readCachedUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && parsed.id ? parsed : null;
  } catch {
    return null;
  }
}

function writeCachedUser(nextUser) {
  try {
    if (nextUser) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota issues
  }
}

function isExplicitAuthRejection(err) {
  const status = err?.response?.status;
  const code = err?.response?.data?.error?.code;
  return status === 401 || (status === 403 && code === 'ACCOUNT_BLOCKED');
}

export function AuthProvider({ children }) {
  const [demoRole, setDemoRole] = useState(() => sessionStorage.getItem(DEMO_ROLE_STORAGE_KEY));
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(() => {
    const storedDemo = sessionStorage.getItem(DEMO_ROLE_STORAGE_KEY);
    if (storedDemo) return buildDemoUser(storedDemo);
    const hasToken = Boolean(localStorage.getItem(TOKEN_STORAGE_KEY));
    return hasToken ? readCachedUser() : null;
  });
  // Only block rendering on initial load when we have a token but no cached user snapshot yet
  const [loading, setLoading] = useState(() => {
    const hasDemo = Boolean(sessionStorage.getItem(DEMO_ROLE_STORAGE_KEY));
    const hasToken = Boolean(localStorage.getItem(TOKEN_STORAGE_KEY));
    const hasCachedUser = Boolean(hasToken && readCachedUser());
    return !hasDemo && hasToken && !hasCachedUser;
  });

  const userRef = useRef(user);
  const lastSyncRef = useRef(0);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const isDemoMode = Boolean(demoRole);

  const persistSession = useCallback((nextToken, nextUser) => {
    if (nextToken) {
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
      setToken(nextToken);
    }
    if (nextUser) {
      writeCachedUser(nextUser);
      setUser(nextUser);
    }
    lastSyncRef.current = Date.now();
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    writeCachedUser(null);
    sessionStorage.removeItem(DEMO_ROLE_STORAGE_KEY);
    setDemoRole(null);
    setToken(null);
    setUser(null);
  }, []);

  const enterDemoMode = useCallback((role = 'USER') => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    writeCachedUser(null);
    sessionStorage.setItem(DEMO_ROLE_STORAGE_KEY, role);
    setToken(null);
    setDemoRole(role);
    setUser(buildDemoUser(role));
    setLoading(false);
  }, []);

  const updateDemoBalance = useCallback((nextBalance) => {
    setUser((prev) => (prev ? { ...prev, balance: String(nextBalance) } : prev));
  }, []);

  // Stable reference (never depends on `user`) to avoid useEffect re-fetch loops
  const refreshUser = useCallback(async () => {
    if (sessionStorage.getItem(DEMO_ROLE_STORAGE_KEY)) {
      return userRef.current;
    }

    const activeToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!activeToken) {
      writeCachedUser(null);
      setToken(null);
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const { data } = await api.get('/auth/me');
      persistSession(data.data.token || activeToken, data.data.user);
      return data.data.user;
    } catch (err) {
      // NEVER log out on transient network/timeout/5xx/429 failures — keep cached session alive
      if (isExplicitAuthRejection(err)) {
        logout();
        return null;
      }
      return userRef.current;
    } finally {
      setLoading(false);
    }
  }, [logout, persistSession]);

  useEffect(() => {
    if (sessionStorage.getItem(DEMO_ROLE_STORAGE_KEY)) return undefined;

    let active = true;
    const activeToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!activeToken) return undefined;

    api
      .get('/auth/me')
      .then(({ data }) => {
        if (active) {
          persistSession(data.data.token || activeToken, data.data.user);
        }
      })
      .catch((err) => {
        // Keep session intact on timeout, offline, or transient server errors
        if (active && isExplicitAuthRejection(err)) {
          logout();
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [logout, persistSession]);

  // Keep session freshly synced when connectivity returns or tab becomes visible
  useEffect(() => {
    const syncIfDue = () => {
      if (sessionStorage.getItem(DEMO_ROLE_STORAGE_KEY)) return;
      if (!localStorage.getItem(TOKEN_STORAGE_KEY)) return;
      if (Date.now() - lastSyncRef.current < SYNC_THROTTLE_MS) return;
      refreshUser();
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncIfDue();
    };

    window.addEventListener('online', syncIfDue);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('online', syncIfDue);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [refreshUser]);

  // Synchronize sign-out / account changes cleanly across browser tabs
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === TOKEN_STORAGE_KEY) {
        if (!event.newValue) {
          setToken(null);
          setUser(null);
        } else {
          setToken(event.newValue);
          const cached = readCachedUser();
          if (cached) setUser(cached);
          refreshUser();
        }
      } else if (event.key === USER_STORAGE_KEY && event.newValue) {
        const cached = readCachedUser();
        if (cached && localStorage.getItem(TOKEN_STORAGE_KEY)) {
          setUser(cached);
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = (event) => {
      if (!sessionStorage.getItem(DEMO_ROLE_STORAGE_KEY)) {
        if (userRef.current) {
          const isAdminRoute = window.location?.pathname?.startsWith('/admin');
          const activeLang = isAdminRoute
            ? 'fr'
            : localStorage.getItem(LANGUAGE_STORAGE_KEY) || 'fr';
          const code = event?.detail?.code;
          const msgKey =
            code === 'ACCOUNT_BLOCKED' ? 'errors.ACCOUNT_BLOCKED' : 'errors.SESSION_EXPIRED';
          toast.error(translate(activeLang, msgKey), { id: 'session-expired' });
        }
        logout();
      }
    };
    window.addEventListener('novainvest:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('novainvest:unauthorized', handleUnauthorized);
  }, [logout]);

  const login = useCallback(
    async (credentials) => {
      sessionStorage.removeItem(DEMO_ROLE_STORAGE_KEY);
      setDemoRole(null);
      const { data } = await api.post('/auth/login', credentials);
      const { token: nextToken, user: nextUser } = data.data;
      persistSession(nextToken, nextUser);
      return nextUser;
    },
    [persistSession],
  );

  const register = useCallback(
    async (payload) => {
      sessionStorage.removeItem(DEMO_ROLE_STORAGE_KEY);
      setDemoRole(null);
      const { data } = await api.post('/auth/register', payload);
      const { token: nextToken, user: nextUser } = data.data;
      persistSession(nextToken, nextUser);
      return nextUser;
    },
    [persistSession],
  );

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isDemoMode,
      isAuthenticated: Boolean((user && token) || (isDemoMode && user)),
      isAdmin: user?.role === 'ADMIN',
      login,
      register,
      logout,
      refreshUser,
      enterDemoMode,
      updateDemoBalance,
    }),
    [
      user,
      token,
      loading,
      isDemoMode,
      login,
      register,
      logout,
      refreshUser,
      enterDemoMode,
      updateDemoBalance,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
