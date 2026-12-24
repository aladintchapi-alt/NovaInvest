import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  CheckSquare,
  Clock,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Package,
  Shield,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import BrandLogo from '../components/ui/BrandLogo.jsx';
import Card from '../components/ui/Card.jsx';
import Footer from '../components/ui/Footer.jsx';
import LanguageToggle from '../components/ui/LanguageToggle.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useLanguage } from '../hooks/useLanguage.js';
import { useSiteSettings } from '../hooks/useSiteSettings.js';
import {
  formatCountdownLong,
  formatFCFA,
  resolveWithdrawalPauseReason,
} from '../utils/format.js';

const DISMISSED_BANNER_KEY = 'novainvest_dismissed_banner';
const SEEN_WITHDRAWAL_EVENT_KEY = 'novainvest_seen_w_event';
const DISMISSED_WITHDRAWAL_BANNER_KEY = 'novainvest_dismissed_w_banner';

const NAV_ITEMS = [
  { to: '/dashboard', labelKey: 'nav.homeShort', desktopLabelKey: 'nav.homeLong', icon: LayoutDashboard },
  { to: '/packs', labelKey: 'nav.packsShort', desktopLabelKey: 'nav.packsLong', icon: Package },
  { to: '/tasks', labelKey: 'nav.tasksShort', desktopLabelKey: 'nav.tasksLong', icon: CheckSquare },
  { to: '/referrals', labelKey: 'nav.referralsShort', desktopLabelKey: 'nav.referralsLong', icon: Users },
  { to: '/withdrawals', labelKey: 'nav.withdrawalsShort', desktopLabelKey: 'nav.withdrawalsLong', icon: Wallet },
];

export default function ClientLayout() {
  const { user, isAdmin, isDemoMode, logout } = useAuth();
  const { settings } = useSiteSettings();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const [dismissedBanner, setDismissedBanner] = useState(() => {
    try {
      return localStorage.getItem(DISMISSED_BANNER_KEY) || '';
    } catch {
      return '';
    }
  });
  const [dismissedWithdrawalEvent, setDismissedWithdrawalEvent] = useState(() => {
    try {
      return localStorage.getItem(DISMISSED_WITHDRAWAL_BANNER_KEY) || '';
    } catch {
      return '';
    }
  });
  const [nowMs, setNowMs] = useState(() => Date.now());

  const bannerText = (settings?.announcementBanner || '').trim();
  const showBanner = Boolean(bannerText && dismissedBanner !== bannerText);
  const inMaintenance = Boolean(settings?.maintenanceMode && !isAdmin);
  const isCustomClient = Boolean(settings?.customStyleClient);

  const withdrawalsEnabled = settings?.withdrawalsEnabled !== false;
  const withdrawalEventId = Number(settings?.withdrawalsStatusEventId || 0);
  const withdrawalReenableAt = settings?.withdrawalsReenableAt || null;
  const withdrawalChangedAt = settings?.withdrawalsStatusChangedAt || null;
  const pauseReason = resolveWithdrawalPauseReason(
    {
      reasonKey: settings?.withdrawalsDisabledReasonKey,
      reason: settings?.withdrawalsDisabledReason,
    },
    lang,
  );
  const changedWithin48h = Boolean(
    withdrawalChangedAt &&
      nowMs - new Date(withdrawalChangedAt).getTime() < 48 * 3600 * 1000,
  );
  const remainingPauseSecs =
    !withdrawalsEnabled && withdrawalReenableAt
      ? Math.max(0, Math.ceil((new Date(withdrawalReenableAt).getTime() - nowMs) / 1000))
      : 0;

  const showPausedNotif =
    !inMaintenance &&
    !withdrawalsEnabled &&
    dismissedWithdrawalEvent !== `paused-${withdrawalEventId}`;
  const showResumedNotif =
    !inMaintenance &&
    withdrawalsEnabled &&
    withdrawalEventId > 0 &&
    changedWithin48h &&
    dismissedWithdrawalEvent !== `resumed-${withdrawalEventId}`;

  // Tick live countdown while a timed withdrawal pause is active & keep nowMs fresh on event updates
  useEffect(() => {
    const syncNow = () => setNowMs(Date.now());
    const t0 = window.setTimeout(syncNow, 0);
    if (withdrawalsEnabled || !withdrawalReenableAt) {
      return () => window.clearTimeout(t0);
    }
    const id = window.setInterval(syncNow, 1000);
    return () => {
      window.clearTimeout(t0);
      window.clearInterval(id);
    };
  }, [withdrawalsEnabled, withdrawalReenableAt, withdrawalEventId]);

  // Notify investor via toast whenever admin pauses or restores withdrawals
  useEffect(() => {
    if (inMaintenance || withdrawalEventId <= 0) return;
    let seen = '';
    try {
      seen = localStorage.getItem(SEEN_WITHDRAWAL_EVENT_KEY) || '';
    } catch {
      seen = '';
    }
    if (String(withdrawalEventId) === seen) return;

    try {
      localStorage.setItem(SEEN_WITHDRAWAL_EVENT_KEY, String(withdrawalEventId));
    } catch {
      // Ignore storage quota errors
    }

    if (!withdrawalsEnabled) {
      toast(t('withdrawals.notifPausedToast', { reason: pauseReason }), {
        id: `w-status-${withdrawalEventId}`,
        icon: <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0" />,
        duration: 7000,
      });
    } else if (changedWithin48h) {
      toast.success(t('withdrawals.notifResumedDesc'), {
        id: `w-status-${withdrawalEventId}`,
        duration: 6000,
      });
    }
  }, [inMaintenance, withdrawalEventId, withdrawalsEnabled, pauseReason, changedWithin48h, t]);

  function handleDismissWithdrawalBanner(key) {
    setDismissedWithdrawalEvent(key);
    try {
      localStorage.setItem(DISMISSED_WITHDRAWAL_BANNER_KEY, key);
    } catch {
      // Ignore storage quota errors
    }
  }

  function handleDismissBanner() {
    setDismissedBanner(bannerText);
    try {
      localStorage.setItem(DISMISSED_BANNER_KEY, bannerText);
    } catch {
      // Ignore storage quota errors
    }
  }

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div
      data-custom-client={isCustomClient ? 'true' : 'false'}
      className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col"
    >
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:w-68 lg:flex-col border-r z-30 ${
          isCustomClient
            ? 'client-sidebar-custom'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
        }`}
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-[var(--border-subtle)] gap-2">
          <Link to="/" className="hover:opacity-90 transition-opacity min-w-0">
            <BrandLogo size="sm" />
          </Link>
          <div className="flex items-center gap-1.5 shrink-0">
            <LanguageToggle compact size="sm" />
            <ThemeToggle size="sm" />
          </div>
        </div>

        {/* Mini Wallet Card */}
        <div className="px-4 pt-5 pb-3">
          <div className="wallet-hero-card p-4 relative overflow-hidden">
            <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-emerald-400/20 blur-xl" />
            <div className="relative flex items-center justify-between gap-2">
              <span className="truncate text-xs font-medium text-slate-300">
                {user?.username}
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  user?.hasActiveOrPastPack
                    ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-300/30'
                    : 'bg-white/10 text-slate-200 border border-white/15'
                }`}
              >
                {user?.hasActiveOrPastPack ? t('nav.statusActive') : t('nav.statusNew')}
              </span>
            </div>
            <p className="relative mt-3 text-[11px] font-medium text-slate-300">
              {t('nav.availableBalance')}
            </p>
            <p className="relative mt-0.5 font-display text-2xl font-bold tracking-tight text-white tabular-nums">
              {formatFCFA(user?.balance)}
            </p>
            {Array.isArray(user?.activePacks) && user.activePacks.length > 0 && (
              <div className="relative mt-3 pt-2.5 border-t border-white/15 flex flex-wrap gap-1.5">
                {user.activePacks.slice(0, 3).map((ap) => (
                  <Link
                    key={ap.packId}
                    to="/tasks"
                    className="inline-flex items-center gap-1 rounded-full bg-white/12 border border-white/15 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-white/20 transition-colors"
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: ap.badgeColor || '#10B981' }}
                    />
                    <span className="truncate max-w-[115px]">{ap.packName}</span>
                    {ap.count > 1 && <span className="text-emerald-300">×{ap.count}</span>}
                  </Link>
                ))}
                {user.activePacks.length > 3 && (
                  <Link
                    to="/tasks"
                    className="inline-flex items-center rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-200"
                  >
                    +{user.activePacks.length - 3}
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Desktop Nav */}
        <nav
          className="flex-1 px-3 py-3 space-y-1 overflow-y-auto"
          aria-label={t('nav.clientAria')}
        >
          {NAV_ITEMS.map(({ to, desktopLabelKey, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 min-h-[44px] text-sm transition-all duration-200 ${
                  isActive
                    ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] font-semibold shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] font-medium'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              <span>{t(desktopLabelKey)}</span>
            </NavLink>
          ))}

          {isAdmin && (
            <NavLink
              to="/admin"
              className="mt-5 flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--brand-secondary-soft)] px-3.5 min-h-[44px] text-xs font-semibold text-[var(--brand-secondary)] hover:brightness-95 transition-all"
            >
              <span className="flex items-center gap-2.5">
                <Shield className="h-4 w-4" />
                {t('nav.admin')}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </NavLink>
          )}
        </nav>

        <div className="p-4 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] min-h-[44px] px-4 text-xs font-semibold text-[var(--text-secondary)] transition-all hover:text-[var(--loss)] hover:border-[var(--loss-border)] hover:bg-[var(--loss-bg)] cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            {t('nav.logout')}
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md px-3 sm:px-4 h-15 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Link to="/" className="shrink-0">
            <BrandLogo size="sm" />
          </Link>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            to="/dashboard"
            className="hidden sm:inline-flex rounded-full border border-[var(--gain-border)] bg-[var(--gain-bg)] px-2.5 py-1 text-xs font-bold text-[var(--gain)] tabular-nums"
          >
            {formatFCFA(user?.balance)}
          </Link>
          <LanguageToggle compact size="sm" />
          <ThemeToggle size="sm" />
          {isAdmin && (
            <NavLink
              to="/admin"
              aria-label={t('nav.admin')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--brand-secondary-soft)] text-[var(--brand-secondary)]"
            >
              <Shield className="h-4 w-4" />
            </NavLink>
          )}
          <button
            type="button"
            onClick={handleLogout}
            aria-label={t('nav.logout')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--loss)] cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="lg:pl-68 flex-1 flex flex-col">
        {isDemoMode && (
          <div className="border-b border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] px-4 py-2 text-center text-xs font-medium text-[var(--brand-gold)] flex flex-wrap items-center justify-center gap-3">
            <span>{t('common.demoBanner')}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-[var(--brand-gold-border)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-gold)] hover:brightness-95 cursor-pointer"
            >
              {t('common.quit')}
            </button>
          </div>
        )}

        <main className="flex-1 mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:py-9 space-y-6">
          <AnimatePresence>
            {showPausedNotif && (
              <motion.div
                key={`w-paused-${withdrawalEventId}`}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8, transition: { duration: 0.18 } }}
                role="alert"
                className="rounded-2xl border border-[var(--loss-border)] bg-[var(--loss-bg)] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="h-9 w-9 shrink-0 rounded-xl bg-rose-500/15 text-[var(--loss)] flex items-center justify-center">
                    <AlertTriangle className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[var(--text-primary)]">
                        {t('withdrawals.notifPausedTitle')}
                      </p>
                      {settings?.withdrawalsShowCountdownToClient !== false && remainingPauseSecs > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--loss-border)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--loss)] tabular-nums">
                          <Clock className="h-3 w-3" />
                          {formatCountdownLong(remainingPauseSecs, lang)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed break-words">
                      {pauseReason}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <Link
                    to="/withdrawals"
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--loss-border)] bg-[var(--bg-surface)] px-3 min-h-[36px] text-xs font-semibold text-[var(--loss)] hover:brightness-95 transition-all"
                  >
                    {t('withdrawals.notifViewDetails')}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDismissWithdrawalBanner(`paused-${withdrawalEventId}`)}
                    aria-label={t('common.closeNotice')}
                    className="shrink-0 h-8 w-8 rounded-lg flex items-center justify-center text-[var(--loss)] hover:bg-rose-500/15 transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {showResumedNotif && (
              <motion.div
                key={`w-resumed-${withdrawalEventId}`}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8, transition: { duration: 0.18 } }}
                role="status"
                className="rounded-2xl border border-[var(--gain-border)] bg-[var(--gain-bg)] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="h-9 w-9 shrink-0 rounded-xl bg-emerald-500/15 text-[var(--gain)] flex items-center justify-center">
                    <CheckCircle2 className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      {t('withdrawals.notifResumedTitle')}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {t('withdrawals.notifResumedDesc')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <Link
                    to="/withdrawals"
                    className="inline-flex items-center gap-1 rounded-xl bg-[var(--brand-primary)] px-3 min-h-[36px] text-xs font-semibold text-white hover:brightness-95 transition-all"
                  >
                    {t('withdrawals.notifWithdrawNow')}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDismissWithdrawalBanner(`resumed-${withdrawalEventId}`)}
                    aria-label={t('common.closeNotice')}
                    className="shrink-0 h-8 w-8 rounded-lg flex items-center justify-center text-[var(--gain)] hover:bg-emerald-500/15 transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {showBanner && !inMaintenance && (
              <motion.div
                key={bannerText}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8, transition: { duration: 0.18 } }}
                role="status"
                className="rounded-2xl border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] px-4 py-3 flex items-start justify-between gap-3 text-sm shadow-xs"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="h-8 w-8 shrink-0 rounded-xl bg-amber-500/15 text-[var(--brand-gold)] flex items-center justify-center">
                    <Megaphone className="h-4 w-4" />
                  </span>
                  <p className="text-[var(--text-primary)] font-medium leading-relaxed pt-1 break-words">
                    {bannerText}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDismissBanner}
                  aria-label={t('common.dismissAnnouncement')}
                  title={t('common.dismissAnnouncement')}
                  className="shrink-0 h-8 w-8 rounded-lg flex items-center justify-center text-[var(--brand-gold)] hover:bg-amber-500/15 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {inMaintenance ? (
            <Card className="p-8 text-center max-w-xl mx-auto my-8 border-[var(--brand-gold-border)]">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] flex items-center justify-center">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h1 className="mt-4 font-display text-2xl font-bold text-[var(--text-primary)]">
                {t('common.maintenanceTitle')}
              </h1>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {bannerText || t('common.maintenanceFallback')}
              </p>
            </Card>
          ) : (
            <Outlet />
          )}
        </main>

        <div className="hidden lg:block">
          <Footer />
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label={t('nav.mobileAria')}
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map(({ to, labelKey, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 rounded-xl min-h-[52px] text-[11px] transition-colors ${
                  isActive
                    ? 'text-[var(--brand-primary)] bg-[var(--brand-primary-soft)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5" />
              <span>{t(labelKey)}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
