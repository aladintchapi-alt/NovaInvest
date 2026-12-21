import { useCallback, useEffect, useMemo, useState } from 'react';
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

  const refreshSettings = useCallback(async () => {
    try {
      const { data } = await api.get('/settings/public');
      const normalized = normalizeSettings(data?.data?.settings);
      setSettings(normalized);
      return normalized;
    } catch {
      return DEFAULT_SITE_SETTINGS;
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
