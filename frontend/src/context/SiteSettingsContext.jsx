import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import api from '../api/axios.js';
import { useLanguage } from '../hooks/useLanguage.js';
import { DEFAULT_SITE_SETTINGS, SiteSettingsContext } from './siteSettingsContext.js';

function normalizeSettings(raw) {
  if (!raw || typeof raw !== 'object') return DEFAULT_SITE_SETTINGS;
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...raw,
    siteName: raw.siteName || DEFAULT_SITE_SETTINGS.siteName,
    logoUrl: raw.logoUrl || null,
    announcementBanner: raw.announcementBanner || null,
    maintenanceMode: Boolean(raw.maintenanceMode),
    customStyleClient: Boolean(raw.customStyleClient),
    customStyleAdmin: Boolean(raw.customStyleAdmin),
    defaultSimulatorPackSlug: raw.defaultSimulatorPackSlug || DEFAULT_SITE_SETTINGS.defaultSimulatorPackSlug,
    withdrawalsEnabled: raw.withdrawalsEnabled !== false,
    withdrawalsDisabledReason: raw.withdrawalsDisabledReason || null,
    withdrawalsDisabledReasonKey: raw.withdrawalsDisabledReasonKey || null,
    withdrawalsReenableAt: raw.withdrawalsReenableAt || null,
    withdrawalsStatusChangedAt: raw.withdrawalsStatusChangedAt || null,
    withdrawalsStatusEventId: Number(raw.withdrawalsStatusEventId || 0),
    withdrawalsShowCountdownToClient: raw.withdrawalsShowCountdownToClient !== false,
    showWithdrawalRulesToClient: Boolean(raw.showWithdrawalRulesToClient),
    allowFullWithdrawalGlobal: Boolean(raw.allowFullWithdrawalGlobal),
    minWithdrawal: String(raw.minWithdrawal ?? DEFAULT_SITE_SETTINGS.minWithdrawal),
    maxWithdrawalsPerDay: Number(
      raw.maxWithdrawalsPerDay ?? DEFAULT_SITE_SETTINGS.maxWithdrawalsPerDay,
    ),
    withdrawalFeePercent: String(
      raw.withdrawalFeePercent ?? DEFAULT_SITE_SETTINGS.withdrawalFeePercent,
    ),
    paymentAggregator: raw.paymentAggregator || DEFAULT_SITE_SETTINGS.paymentAggregator,
  };
}

export function SiteSettingsProvider({ children }) {
  const { t } = useLanguage();
  const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(true);
  const settingsRef = useRef(DEFAULT_SITE_SETTINGS);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const refreshSettings = useCallback(async () => {
    try {
      const { data } = await api.get('/settings/public');
      const normalized = normalizeSettings(data?.data?.settings);
      setSettings(normalized);
      return normalized;
    } catch {
      return settingsRef.current;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateLocalSettings = useCallback((partial) => {
    setSettings((prev) => normalizeSettings({ ...prev, ...partial }));
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get('/settings/public')
      .then(({ data }) => {
        if (active) setSettings(normalizeSettings(data?.data?.settings));
      })
      .catch(() => {
        // Keep default settings silently if backend is unreachable
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const syncSettings = () => {
      if (document.visibilityState !== 'visible') return;
      refreshSettings();
    };

    const intervalId = window.setInterval(syncSettings, 15_000);
    window.addEventListener('focus', syncSettings);
    window.addEventListener('online', syncSettings);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', syncSettings);
      window.removeEventListener('online', syncSettings);
    };
  }, [refreshSettings]);

  // Schedule exact refresh when timed withdrawal pause expires (with clock-skew retry)
  useEffect(() => {
    if (settings.withdrawalsEnabled || !settings.withdrawalsReenableAt) return undefined;
    const targetMs = new Date(settings.withdrawalsReenableAt).getTime();
    if (!Number.isFinite(targetMs)) return undefined;

    let cancelled = false;
    let retryCount = 0;
    let timer = null;

    const pollExpiry = async () => {
      if (cancelled) return;
      const next = await refreshSettings();
      if (!cancelled && next && !next.withdrawalsEnabled && retryCount < 5) {
        retryCount += 1;
        timer = window.setTimeout(pollExpiry, 2000);
      }
    };

    const delayMs = Math.max(400, Math.min(targetMs - Date.now() + 800, 2_147_483_647));
    timer = window.setTimeout(pollExpiry, delayMs);

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [settings.withdrawalsEnabled, settings.withdrawalsReenableAt, refreshSettings]);

  useEffect(() => {
    const name = settings.siteName || 'NovaInvest';
    document.title = t('common.documentTitle', { siteName: name });

    const iconLink = document.querySelector("link[rel='icon']");
    if (iconLink) {
      iconLink.href = settings.logoUrl || '/favicon.svg';
    }
  }, [settings.siteName, settings.logoUrl, t]);

  const value = useMemo(
    () => ({ settings, loading, refreshSettings, updateLocalSettings }),
    [settings, loading, refreshSettings, updateLocalSettings],
  );

  return (
    <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>
  );
}
