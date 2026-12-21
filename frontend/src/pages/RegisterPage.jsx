import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Gift,
  Smartphone,
} from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Badge from '../components/ui/Badge.jsx';
import BrandLogo from '../components/ui/BrandLogo.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import LanguageToggle from '../components/ui/LanguageToggle.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useLanguage } from '../hooks/useLanguage.js';
import { useSiteSettings } from '../hooks/useSiteSettings.js';
import {
  formatFCFA,
  getApiErrorCode,
  getApiErrorField,
  getApiErrorMessage,
  isValidCameroonPhone,
  isValidUsername,
  normalizeCameroonPhone,
  normalizeUsername,
} from '../utils/format.js';

export default function RegisterPage() {
  const { register } = useAuth();
  const { settings } = useSiteSettings();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const refFromUrl = (searchParams.get('ref') || '').trim().toUpperCase();

  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState(refFromUrl);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [regErr, setRegErr] = useState(null);

  const phoneEntered = phone.trim().length > 0;
  const phoneValid = isValidCameroonPhone(phone);
  const normalizedUsername = normalizeUsername(username);
  const usernameInvalidChars =
    normalizedUsername.length >= 3 && !isValidUsername(normalizedUsername);

  function clearFieldError(field) {
    setRegErr((prev) => {
      if (!prev) return null;
      if (prev.type === 'local' && prev.field === field) return null;
      if (prev.type === 'api' && (prev.field === field || prev.field === 'form')) return null;
      return prev;
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (normalizedUsername.length < 3) {
      setRegErr({ type: 'local', field: 'username', key: 'errors.field.usernameMin' });
      toast.error(t('errors.field.usernameMin'));
      return;
    }
    if (!isValidUsername(normalizedUsername)) {
      setRegErr({ type: 'local', field: 'username', key: 'errors.field.usernameChars' });
      toast.error(t('errors.field.usernameChars'));
      return;
    }
    if (!phoneValid) {
      setRegErr({ type: 'local', field: 'phone', key: 'errors.field.phoneInvalid' });
      toast.error(t('errors.field.phoneInvalid'));
      return;
    }
    if (password.length < 4) {
      setRegErr({ type: 'local', field: 'password', key: 'errors.field.passwordMin' });
      toast.error(t('errors.field.passwordMin'));
      return;
    }
    if (password !== confirmPassword) {
      setRegErr({ type: 'local', field: 'confirmPassword', key: 'errors.field.passwordMismatch' });
      toast.error(t('errors.field.passwordMismatch'));
      return;
    }

    setRegErr(null);
    setSubmitting(true);
    try {
      const createdUser = await register({
        username: normalizedUsername,
        phone: normalizeCameroonPhone(phone),
        password,
        ...(referralCode.trim() && { referralCode: referralCode.trim().toUpperCase() }),
      });
      toast.success(t('register.toastSuccess', { username: createdUser.username }));
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const code = getApiErrorCode(err);
      const rawField = getApiErrorField(err);
      let field = 'form';
      if (code === 'USERNAME_ALREADY_EXISTS' || rawField === 'username') field = 'username';
      else if (code === 'PHONE_ALREADY_EXISTS' || code === 'INVALID_PHONE' || rawField === 'phone')
        field = 'phone';
      else if (code === 'INVALID_REFERRAL_CODE' || rawField === 'referralCode')
        field = 'referralCode';
      else if (rawField === 'password') field = 'password';

      setRegErr({ type: 'api', field, err });
      toast.error(getApiErrorMessage(err, t('register.toastError'), lang));
    } finally {
      setSubmitting(false);
    }
  }

  function resolveFieldError(field) {
    if (regErr?.type === 'local' && regErr.field === field) return t(regErr.key);
    if (regErr?.type === 'api' && regErr.field === field) {
      return getApiErrorMessage(regErr.err, t('register.toastError'), lang);
    }
    return '';
  }

  const usernameError =
    resolveFieldError('username') || (usernameInvalidChars ? t('errors.field.usernameChars') : '');
  const phoneError =
    resolveFieldError('phone') || (phoneEntered && !phoneValid ? t('errors.field.phoneInvalid') : '');
  const passwordError = resolveFieldError('password');
  const confirmPasswordError = resolveFieldError('confirmPassword');
  const referralCodeError = resolveFieldError('referralCode');
  const formError =
    regErr?.type === 'api' && regErr.field === 'form'
      ? getApiErrorMessage(regErr.err, t('register.toastError'), lang)
      : '';

  const minWithdrawalLabel = formatFCFA(settings?.minWithdrawal ?? 1000);
  const maxPerDay = settings?.maxWithdrawalsPerDay ?? 2;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] lg:p-6 xl:p-10 lg:flex lg:items-center lg:justify-center">
      <div className="min-h-screen lg:min-h-[700px] w-full lg:max-w-5xl xl:max-w-6xl lg:grid lg:grid-cols-12 lg:rounded-3xl lg:overflow-hidden lg:border lg:border-[var(--border-subtle)] lg:bg-[var(--bg-surface)] lg:shadow-2xl">
        {/* Left Architectural Showcase Panel (Desktop only) */}
        <div className="hidden lg:flex lg:col-span-5 wallet-hero-card rounded-none p-10 xl:p-12 flex-col justify-between relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-emerald-400/18 blur-3xl"
          />

          <div className="relative z-10 flex items-center justify-between">
            <Link to="/" className="w-fit hover:opacity-95 transition-opacity">
              <BrandLogo inverted />
            </Link>
            <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-amber-200">
              {t('register.badge')}
            </span>
          </div>

          <div className="relative z-10 space-y-6 my-8">
            <div className="space-y-3">
              <h2 className="font-display text-3xl xl:text-4xl font-bold leading-tight text-white">
                {t('register.heroTitle')}
              </h2>
              <p className="text-sm xl:text-[15px] text-slate-200 leading-relaxed">
                {t('register.heroSubtitle')}
              </p>
            </div>

            <div className="space-y-3">
              {[
                {
                  icon: Smartphone,
                  title: t('register.feat1Title'),
                  desc: t('register.feat1Desc'),
                },
                {
                  icon: CheckCircle2,
                  title: t('register.feat2Title', { min: minWithdrawalLabel }),
                  desc: t('register.feat2Desc', { max: maxPerDay }),
                },
                {
                  icon: Gift,
                  title: t('register.feat3Title'),
                  desc: t('register.feat3Desc'),
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-white/12 bg-white/8 p-3.5 flex items-start gap-3.5 backdrop-blur-xs"
                  >
                    <span className="h-9 w-9 rounded-xl bg-amber-400/18 border border-amber-300/25 flex items-center justify-center text-amber-300 shrink-0">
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
            <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-white/12 bg-black/20 p-3.5 text-center">
              <div>
                <p className="font-display text-base font-bold text-white tabular-nums">
                  {t('register.statPacksValue')}
                </p>
                <p className="text-[11px] text-slate-300">{t('register.statPacksLabel')}</p>
              </div>
              <div className="border-x border-white/12">
                <p className="font-display text-base font-bold text-emerald-300 tabular-nums">
                  {minWithdrawalLabel}
                </p>
                <p className="text-[11px] text-slate-300">{t('register.statMinLabel')}</p>
              </div>
              <div>
                <p className="font-display text-base font-bold text-amber-300 tabular-nums">
                  {maxPerDay} {t('common.perDay')}
                </p>
                <p className="text-[11px] text-slate-300">{t('register.statQuotaLabel')}</p>
              </div>
            </div>
            <p className="text-xs text-slate-300">{t('common.support')} : support@novainvest.cm</p>
          </div>
        </div>

        {/* Right Form Panel (mobile intact, desktop generously spaced inside shell) */}
        <div className="min-h-screen lg:min-h-0 lg:col-span-7 flex flex-col justify-between p-5 sm:p-8 lg:px-12 lg:py-10 xl:px-14 xl:py-12">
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
            className="mx-auto w-full max-w-md lg:max-w-lg my-6"
          >
            <div className="lg:hidden mb-6 flex justify-center">
              <BrandLogo />
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm p-6 sm:p-8 lg:rounded-none lg:border-0 lg:bg-transparent lg:shadow-none lg:p-0">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
                  {t('register.eyebrow')}
                </p>
                <h1 className="mt-1.5 font-display text-3xl lg:text-[34px] font-bold text-[var(--text-primary)]">
                  {t('register.title')}
                </h1>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                  {t('register.subtitle')}
                </p>
              </div>

              {refFromUrl && (
                <div className="mt-4">
                  <Badge tone="gain">
                    <Check className="h-3 w-3" />
                    {t('register.refApplied')} <span className="font-mono">{refFromUrl}</span>
                  </Badge>
                </div>
              )}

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

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <Input
                    id="reg-username"
                    label={t('register.usernameLabel')}
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      clearFieldError('username');
                    }}
                    placeholder={t('register.usernamePlaceholder')}
                    autoComplete="username"
                    error={usernameError}
                  />

                  <Input
                    id="reg-phone"
                    label={t('register.phoneLabel')}
                    hint={
                      phoneEntered
                        ? phoneValid
                          ? t('register.phoneHintValid')
                          : t('register.phoneHintInvalid')
                        : '6XXXXXXXX'
                    }
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      clearFieldError('phone');
                    }}
                    placeholder="677 11 22 33"
                    autoComplete="tel"
                    className="tabular-nums"
                    error={phoneError}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    id="reg-password"
                    label={t('register.passwordLabel')}
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFieldError('password');
                    }}
                    placeholder={t('register.passwordPlaceholder')}
                    autoComplete="new-password"
                    error={passwordError}
                    rightSlot={
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-1"
                        aria-label={t('register.showPasswordAria')}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    }
                  />

                  <Input
                    id="reg-confirm"
                    label={t('register.confirmLabel')}
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      clearFieldError('confirmPassword');
                    }}
                    placeholder={t('register.confirmPlaceholder')}
                    autoComplete="new-password"
                    error={confirmPasswordError}
                  />
                </div>

                <Input
                  id="reg-ref"
                  label={t('register.refLabel')}
                  type="text"
                  value={referralCode}
                  onChange={(e) => {
                    setReferralCode(e.target.value.toUpperCase());
                    clearFieldError('referralCode');
                  }}
                  placeholder={t('register.refPlaceholder')}
                  className="font-mono uppercase placeholder:font-sans placeholder:normal-case"
                  error={referralCodeError}
                />

                <Button type="submit" loading={submitting} size="lg" className="w-full mt-2">
                  {submitting ? t('register.submitting') : t('register.submit')}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>

              <p className="mt-6 border-t border-[var(--border-subtle)] pt-5 text-center text-xs text-[var(--text-secondary)]">
                {t('register.alreadyRegistered')}{' '}
                <Link
                  to="/login"
                  className="font-semibold text-[var(--brand-primary)] hover:underline"
                >
                  {t('register.signIn')}
                </Link>
              </p>
            </div>
          </motion.div>

          <div className="text-center text-[11px] text-[var(--text-muted)]">
            {t('register.legalPrefix')}{' '}
            <Link to="/legal/terms" className="underline hover:text-[var(--text-primary)]">
              {t('register.legalTerms')}
            </Link>{' '}
            {t('register.legalAnd')}{' '}
            <Link to="/legal/risk" className="underline hover:text-[var(--text-primary)]">
              {t('register.legalRisk')}
            </Link>
            .
          </div>
        </div>
      </div>
    </div>
  );
}
