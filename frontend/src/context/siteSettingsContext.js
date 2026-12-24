import { createContext } from 'react';

export const DEFAULT_SITE_SETTINGS = {
  siteName: 'NovaInvest',
  logoUrl: null,
  announcementBanner: null,
  maintenanceMode: false,
  customStyleClient: false,
  customStyleAdmin: false,
  defaultSimulatorPackSlug: 'nova-starter',
  withdrawalsEnabled: true,
  withdrawalsDisabledReason: null,
  withdrawalsDisabledReasonKey: null,
  withdrawalsReenableAt: null,
  withdrawalsStatusChangedAt: null,
  withdrawalsStatusEventId: 0,
  withdrawalsShowCountdownToClient: true,
  showWithdrawalRulesToClient: false,
  allowFullWithdrawalGlobal: false,
  minWithdrawal: '1000',
  maxWithdrawalsPerDay: 2,
  withdrawalFeePercent: '0',
  paymentAggregator: 'SANDBOX',
};

export const SiteSettingsContext = createContext({
  settings: DEFAULT_SITE_SETTINGS,
  loading: false,
  refreshSettings: async () => DEFAULT_SITE_SETTINGS,
  updateLocalSettings: () => {},
});
