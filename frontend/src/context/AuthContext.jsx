import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import api, { TOKEN_STORAGE_KEY } from '../api/axios.js';
import { translate } from '../i18n/translations.js';
import { buildDemoUser } from '../utils/demoData.js';
import { AuthContext } from './authContext.js';
import { LANGUAGE_STORAGE_KEY } from './languageContext.js';

const DEMO_ROLE_STORAGE_KEY = 'novainvest_demo_role';

export function AuthProvider({ children }) {
  const [demoRole, setDemoRole] = useState(() => sessionStorage.getItem(DEMO_ROLE_STORAGE_KEY));
  const [user, setUser] = useState(() => {
    const storedDemo = sessionStorage.getItem(DEMO_ROLE_STORAGE_KEY);
    return storedDemo ? buildDemoUser(storedDemo) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [loading, setLoading] = useState(() => {
    const hasDemo = Boolean(sessionStorage.getItem(DEMO_ROLE_STORAGE_KEY));
    return !hasDemo && Boolean(localStorage.getItem(TOKEN_STORAGE_KEY));
  });

  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const isDemoMode = Boolean(demoRole);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(DEMO_ROLE_STORAGE_KEY);
    setDemoRole(null);
    setToken(null);
    setUser(null);
  }, []);

  const enterDemoMode = useCallback((role = 'USER') => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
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
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const { data } = await api.get('/auth/me');
      setUser(data.data.user);
      return data.data.user;
    } catch {
      logout();
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (sessionStorage.getItem(DEMO_ROLE_STORAGE_KEY)) return undefined;

    let active = true;
    const activeToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!activeToken) return undefined;

    api
      .get('/auth/me')
      .then(({ data }) => {
        if (active) setUser(data.data.user);
      })
      .catch(() => {
        if (active) logout();
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [logout]);

  useEffect(() => {
    const handleUnauthorized = () => {
      if (!sessionStorage.getItem(DEMO_ROLE_STORAGE_KEY)) {
        if (userRef.current) {
          const isAdminRoute = window.location?.pathname?.startsWith('/admin');
          const activeLang = isAdminRoute
            ? 'fr'
            : localStorage.getItem(LANGUAGE_STORAGE_KEY) || 'fr';
          toast.error(translate(activeLang, 'errors.SESSION_EXPIRED'), { id: 'session-expired' });
        }
        logout();
      }
    };
    window.addEventListener('novainvest:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('novainvest:unauthorized', handleUnauthorized);
  }, [logout]);

  const login = useCallback(async (credentials) => {
    sessionStorage.removeItem(DEMO_ROLE_STORAGE_KEY);
    setDemoRole(null);
    const { data } = await api.post('/auth/login', credentials);
    const { token: nextToken, user: nextUser } = data.data;
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
    return nextUser;
  }, []);

  const register = useCallback(async (payload) => {
    sessionStorage.removeItem(DEMO_ROLE_STORAGE_KEY);
    setDemoRole(null);
    const { data } = await api.post('/auth/register', payload);
    const { token: nextToken, user: nextUser } = data.data;
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
    return nextUser;
  }, []);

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
