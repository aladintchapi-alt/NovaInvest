import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axios.js';
import BrandLogo from '../components/ui/BrandLogo.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import LanguageToggle from '../components/ui/LanguageToggle.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useLanguage } from '../hooks/useLanguage.js';
import { useSiteSettings } from '../hooks/useSiteSettings.js';
import { getApiErrorCode, getApiErrorMessage } from '../utils/format.js';

export default function LoginPage() {
  const { login, enterDemoMode } = useAuth();
  const { settings } = useSiteSettings();
  const { lang, t } = useLanguage();
  const siteName = settings?.siteName || 'NovaInvest';
  const navigate = useNavigate();
  const location = useLocation();
  const requestedFrom = location.state?.from?.pathname;

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiOffline, setApiOffline] = useState(false);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [loginErr, setLoginErr] = useState(null);

  const isLocalHost =
    typeof window !== 'undefined' &&
    /^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname);

  const checkHealth = useCallback(async () => {
    setCheckingHealth(true);
    try {
      await api.get('/health', { timeout: 15000 });
      setApiOffline(false);
    } catch (err) {
      if (!err?.response) {
        setApiOffline(true);
      }
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get('/health', { timeout: 15000 })
      .then(() => {
        if (active) setApiOffline(false);
      })
      .catch((err) => {
        if (active && !err?.response) {
          setApiOffline(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmedId = identifier.trim();
    if (!trimmedId || !password) {
      setLoginErr({
        type: 'local',
        identifier: !trimmedId,
        password: !password,
      });
      toast.error(
        !trimmedId && !password
          ? t('login.toastMissing')
          : !trimmedId
            ? t('errors.field.identifierRequired')
            : t('errors.field.passwordRequired'),
      );
      return;
    }

    setLoginErr(null);
    setSubmitting(true);
    try {
      const loggedUser = await login({
        identifier: trimmedId,
        password,
      });
      setApiOffline(false);
      toast.success(t('login.toastSuccess', { username: loggedUser.username }));

      if (loggedUser.role === 'ADMIN') {
        const target = requestedFrom?.startsWith('/admin') ? requestedFrom : '/admin/dashboard';
        navigate(target, { replace: true });
      } else {
        const target =
          requestedFrom && !requestedFrom.startsWith('/admin') ? requestedFrom : '/dashboard';
        navigate(target, { replace: true });
      }
    } catch (err) {
      if (!err?.response) {
        setApiOffline(true);
        setLoginErr({ type: 'api', err, field: 'form' });
        toast.error(getApiErrorMessage(err, t('login.toastOffline'), lang));
      } else {
        const code = getApiErrorCode(err);
        let field = 'form';
        if (
          code === 'LOGIN_USERNAME_NOT_FOUND' ||
          code === 'LOGIN_PHONE_NOT_FOUND' ||
          code === 'LOGIN_PHONE_INVALID_OR_NOT_FOUND'
        ) {
          field = 'identifier';
        } else if (code === 'LOGIN_WRONG_PASSWORD') {
          field = 'password';
        }
        setLoginErr({ type: 'api', err, field });
        toast.error(getApiErrorMessage(err, t('login.toastInvalid'), lang));
      }
    } finally {
      setSubmitting(false);
    }
  }

  const identifierError =
    loginErr?.type === 'local' && loginErr.identifier
      ? t('errors.field.identifierRequired')
      : loginErr?.type === 'api' && loginErr.field === 'identifier'
        ? getApiErrorMessage(loginErr.err, t('login.toastInvalid'), lang)
        : '';

  const passwordError =
    loginErr?.type === 'local' && loginErr.password
      ? t('errors.field.passwordRequired')
      : loginErr?.type === 'api' && loginErr.field === 'password'
        ? getApiErrorMessage(loginErr.err, t('login.toastInvalid'), lang)
        : '';

  const formError =
    loginErr?.type === 'api' && loginErr.field === 'form'
      ? getApiErrorMessage(loginErr.err, t('login.toastInvalid'), lang)
      : '';

  function handleDemoPreview(role) {
    enterDemoMode(role);
    toast.success(t('login.toastDemo', { role }));
    navigate(role === 'ADMIN' ? '/admin/dashboard' : '/dashboard', { replace: true });
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] lg:p-6 xl:p-10 lg:flex lg:items-center lg:justify-center">
      <div className="min-h-screen lg:min-h-[680px] w-full lg:max-w-5xl xl:max-w-6xl lg:grid lg:grid-cols-12 lg:rounded-3xl lg:overflow-hidden lg:border lg:border-[var(--border-subtle)] lg:bg-[var(--bg-surface)] lg:shadow-2xl">
        {/* Left Architectural Showcase Panel (Desktop only) */}
        <div className="hidden lg:flex lg:col-span-6 wallet-hero-card rounded-none p-10 xl:p-12 flex-col justify-between relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-blue-400/18 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl"
          />

          <div className="relative z-10 flex items-center justify-between">
            <Link to="/" className="w-fit hover:opacity-95 transition-opacity">
              <BrandLogo inverted />
            </Link>
            <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-emerald-200">
              {t('login.badge')}
            </span>
          </div>

          <div className="relative z-10 space-y-6 my-8">
            <div className="space-y-3">
              <h2 className="font-display text-3xl xl:text-4xl font-bold leading-tight text-white">
                {t('login.heroTitle')}
              </h2>
              <p className="text-sm xl:text-[15px] text-slate-200 leading-relaxed max-w-md">
                {t('login.heroSubtitle')}
              </p>
            </div>

            <div className="space-y-3">
              {[
                {
                  icon: ShieldCheck,
                  title: t('login.feat1Title'),
                  desc: t('login.feat1Desc'),
                },
                {
                  icon: Smartphone,
                  title: t('login.feat2Title'),
                  desc: t('login.feat2Desc'),
                },
                {
                  icon: CheckCircle2,
                  title: t('login.feat3Title'),
                  desc: t('login.feat3Desc'),
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-white/12 bg-white/8 p-3.5 flex items-start gap-3.5 backdrop-blur-xs"
                  >
                    <span className="h-9 w-9 rounded-xl bg-emerald-400/18 border border-emerald-300/25 flex items-center justify-center text-emerald-300 shrink-0">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">{item.title}</p>
                      <p className="text-xs text-slate-300 mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative z-10 space-y-4">
            <div className="grid grid-cols-3 gap-3 rounded-2xl border border-white/12 bg-black/20 p-3.5 text-center">
              <div>
                <p className="font-display text-base font-bold text-white tabular-nums">3 000 F</p>
                <p className="text-[11px] text-slate-300">{t('login.statTicket')}</p>
              </div>
              <div className="border-x border-white/12">
                <p className="font-display text-base font-bold text-emerald-300 tabular-nums">
                  {t('common.days', { count: 48 })}
                </p>
                <p className="text-[11px] text-slate-300">{t('login.statCycle')}</p>
              </div>
              <div>
                <p className="font-display text-base font-bold text-amber-300">OM / MoMo</p>
                <p className="text-[11px] text-slate-300">{t('login.statPayouts')}</p>
              </div>
            </div>
            <p className="text-xs text-slate-300">{t('common.support')} : support@novainvest.cm</p>
          </div>
        </div>

        {/* Right Form Panel (mobile intact, desktop generously spaced inside shell) */}
        <div className="min-h-screen lg:min-h-0 lg:col-span-6 flex flex-col justify-between p-5 sm:p-8 lg:px-12 lg:py-10 xl:px-14 xl:py-12">
          <div className="flex items-center justify-between max-w-md lg:max-w-none mx-auto w-full gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--brand-primary)] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t('common.backHome')}
            </Link>
            <div className="flex items-center gap-2">
              <LanguageToggle compact size="sm" />
              <ThemeToggle size="sm" />
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-full max-w-md my-8 lg:my-6"
          >
            <div className="lg:hidden mb-6 flex justify-center">
              <BrandLogo />
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm p-6 sm:p-8 lg:rounded-none lg:border-0 lg:bg-transparent lg:shadow-none lg:p-0">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
                  {t('login.eyebrow')}
                </p>
                <h1 className="mt-1.5 font-display text-3xl lg:text-[34px] font-bold text-[var(--text-primary)]">
                  {t('login.title')}
                </h1>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                  {t('login.subtitle')}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {formError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[var(--loss-border)] bg-[var(--loss-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--loss)] flex items-start gap-2"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                <Input
                  id="login-identifier"
                  label={t('login.identifierLabel')}
                  type="text"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    setLoginErr((prev) => {
                      if (!prev) return null;
                      if (prev.type === 'local') {
                        return prev.password ? { ...prev, identifier: false } : null;
                      }
                      return prev.field === 'identifier' || prev.field === 'form' ? null : prev;
                    });
                  }}
                  placeholder={t('login.identifierPlaceholder')}
                  autoComplete="username"
                  error={identifierError}
                />

                <Input
                  id="login-password"
                  label={t('login.passwordLabel')}
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setLoginErr((prev) => {
                      if (!prev) return null;
                      if (prev.type === 'local') {
                        return prev.identifier ? { ...prev, password: false } : null;
                      }
                      return prev.field === 'password' || prev.field === 'form' ? null : prev;
                    });
                  }}
                  placeholder={t('login.passwordPlaceholder')}
                  autoComplete="current-password"
                  error={passwordError}
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-1"
                      aria-label={t('login.togglePasswordAria')}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  }
                />

                <Button type="submit" loading={submitting} size="lg" className="w-full mt-2">
                  {submitting ? t('login.submitting') : t('login.submit')}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>

              <p className="mt-6 border-t border-[var(--border-subtle)] pt-5 text-center text-xs text-[var(--text-secondary)]">
                {t('login.noAccount')}{' '}
                <Link
                  to="/register"
                  className="font-semibold text-[var(--brand-primary)] hover:underline"
                >
                  {t('login.openAccount')}
                </Link>
              </p>

              {apiOffline && (
                <div className="mt-5 rounded-xl border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--brand-gold)]">
                      <WifiOff className="h-4 w-4 shrink-0" />
                      <span>{t('common.apiUnreachable')}</span>
                    </div>
                    <button
                      type="button"
                      disabled={checkingHealth}
                      onClick={checkHealth}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <RefreshCw className={`h-3 w-3 ${checkingHealth ? 'animate-spin' : ''}`} />
                      {t('common.retry')}
                    </button>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {isLocalHost ? t('login.offlineHint') : t('login.offlineHintRemote')}
                  </p>
                  {isLocalHost && (
                    <div className="grid grid-cols-2 gap-2">
                      <Button size="sm" variant="secondary" onClick={() => handleDemoPreview('USER')}>
                        {t('login.demoClient')}
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => handleDemoPreview('ADMIN')}>
                        {t('login.demoAdmin')}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>

          <div className="text-center text-[11px] text-[var(--text-muted)]">
            {t('login.footer', { siteName })}
          </div>
        </div>
      </div>
    </div>
  );
}
