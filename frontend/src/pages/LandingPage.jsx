import { animate, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Gift,
  Lock,
  ShieldCheck,
  Smartphone,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';
import Badge from '../components/ui/Badge.jsx';
import BrandLogo from '../components/ui/BrandLogo.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Footer from '../components/ui/Footer.jsx';
import LanguageToggle from '../components/ui/LanguageToggle.jsx';
import PackIcon from '../components/ui/PackIcon.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useLanguage } from '../hooks/useLanguage.js';
import { useSiteSettings } from '../hooks/useSiteSettings.js';
import { formatFCFA } from '../utils/format.js';
import { REFERENCE_PACKS } from '../utils/packs.js';
import { getPackCardClasses } from '../utils/packTheme.js';

const MOTION_EASE = [0.22, 1, 0.36, 1];

function AnimatedFCFA({ value, className = '' }) {
  const target = Number(value || 0);
  const [shown, setShown] = useState(target);

  useEffect(() => {
    const ctrl = animate(shown, target, {
      duration: 0.45,
      ease: MOTION_EASE,
      onUpdate: (latest) => setShown(latest),
    });
    return () => ctrl.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  return <span className={`tabular-nums ${className}`}>{formatFCFA(shown)}</span>;
}

export default function LandingPage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const { settings } = useSiteSettings();
  const { t } = useLanguage();
  const siteName = settings?.siteName || 'NovaInvest';
  const minWithdrawalLabel = formatFCFA(settings?.minWithdrawal ?? 1000);
  const maxWithdrawalsPerDay = settings?.maxWithdrawalsPerDay ?? 2;
  const [packs, setPacks] = useState(REFERENCE_PACKS);
  const [manualPackSlug, setManualPackSlug] = useState(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get('/packs')
      .then(({ data }) => {
        if (active && Array.isArray(data?.data?.packs) && data.data.packs.length > 0) {
          setPacks(data.data.packs);
        }
      })
      .catch(() => {
        // Silent fallback to reference packs for public showcase
      });
    return () => {
      active = false;
    };
  }, []);

  const configuredDefaultSlug = settings?.defaultSimulatorPackSlug || 'nova-starter';
  const activePack =
    (manualPackSlug && packs.find((p) => p.slug === manualPackSlug)) ||
    packs.find((p) => p.slug === configuredDefaultSlug) ||
    packs.find((p) => p.slug === 'nova-starter') ||
    packs[0] ||
    REFERENCE_PACKS[0];
  const activeNetProfit = Number(activePack.totalExpectedReturn) - Number(activePack.price);

  function handleScrollToSimulator(e) {
    e.preventDefault();
    const el = document.getElementById('simulateur');
    if (!el) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
  }

  const customClientStyle = Boolean(settings?.customStyleClient);

  return (
    <div
      data-custom-client={customClientStyle ? 'true' : 'false'}
      className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col"
    >
      {/* Sticky Bright Navbar */}
      <header
        className={`sticky top-0 z-40 transition-all duration-200 ${
          scrolled
            ? 'bg-[var(--bg-surface)]/92 backdrop-blur-md border-b border-[var(--border-subtle)] shadow-sm'
            : 'bg-[var(--bg-surface)]/75 backdrop-blur-sm border-b border-transparent'
        }`}
      >
        <div className="mx-auto max-w-6xl px-2.5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-1.5 sm:gap-4">
          <Link to="/" className="shrink-0">
            <BrandLogo size="responsive" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--text-secondary)]">
            <a href="#simulateur" className="hover:text-[var(--brand-primary)] transition-colors">
              {t('landing.navSimulator')}
            </a>
            <a href="#offres" className="hover:text-[var(--brand-primary)] transition-colors">
              {t('landing.navOffers')}
            </a>
            <a
              href="#fonctionnement"
              className="hover:text-[var(--brand-primary)] transition-colors"
            >
              {t('landing.navHow')}
            </a>
            <a href="#securite" className="hover:text-[var(--brand-primary)] transition-colors">
              {t('landing.navSecurity')}
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LanguageToggle responsive />
            <ThemeToggle size="responsive" />
            {isAuthenticated ? (
              <Link to={isAdmin ? '/admin/dashboard' : '/dashboard'}>
                <Button size="nav" className="whitespace-nowrap">
                  {isAdmin ? t('landing.navAdmin') : t('landing.navDashboard')}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center h-8 sm:h-10 px-2 sm:px-3.5 rounded-lg sm:rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11px] sm:text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] transition-colors whitespace-nowrap"
                >
                  {t('landing.navLogin')}
                </Link>
                <Link to="/register">
                  <Button size="nav" className="whitespace-nowrap">
                    <span className="sm:hidden">{t('landing.navRegisterShort')}</span>
                    <span className="hidden sm:inline">{t('landing.navRegisterLong')}</span>
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Vibrant 2-Column Hero with Live Simulator */}
        <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-gradient-to-b from-[var(--bg-surface)] via-[var(--bg-canvas)] to-[var(--bg-canvas)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-28 -left-24 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl"
          />

          <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-12 pb-16 sm:pt-16 sm:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: MOTION_EASE }}
              className="lg:col-span-6 space-y-6"
            >
              <Badge tone="gain" size="md">
                <Smartphone className="h-3.5 w-3.5" />
                {t('landing.heroBadge')}
              </Badge>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold leading-[1.06] text-[var(--text-primary)]">
                {t('landing.heroTitleStart')}
                <span className="bg-gradient-to-r from-emerald-600 via-teal-500 to-blue-600 bg-clip-text text-transparent">
                  {t('landing.heroTitleHighlight')}
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-xl">
                {t('landing.heroSubtitle')}
              </p>

              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center gap-3">
                  <Link to={isAuthenticated ? (isAdmin ? '/admin/dashboard' : '/dashboard') : '/register'}>
                    <Button size="lg">
                      {isAuthenticated
                        ? isAdmin
                          ? t('landing.heroCtaAuthAdmin')
                          : t('landing.heroCtaAuthClient')
                        : t('landing.heroCtaRegister')}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  {!isAuthenticated ? (
                    <Link to="/login">
                      <Button variant="secondary" size="lg">
                        {t('landing.heroCtaLogin')}
                      </Button>
                    </Link>
                  ) : (
                    <a href="#simulateur" onClick={handleScrollToSimulator}>
                      <Button variant="secondary" size="lg">
                        {t('landing.heroCtaSim')}
                      </Button>
                    </a>
                  )}
                </div>

                {!isAuthenticated && (
                  <div className="lg:hidden">
                    <a
                      href="#simulateur"
                      onClick={handleScrollToSimulator}
                      className="inline-flex w-full sm:w-auto min-h-[48px] items-center justify-between sm:justify-center gap-3 rounded-xl border border-[var(--gain-border)] bg-[var(--brand-primary-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--brand-primary)] shadow-xs transition-all duration-200 hover:brightness-95 active:scale-[0.99]"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <span className="h-7 w-7 rounded-lg bg-[var(--bg-surface)] text-[var(--brand-primary)] border border-[var(--gain-border)] flex items-center justify-center shrink-0">
                          <TrendingUp className="h-4 w-4" />
                        </span>
                        <span>{t('landing.heroCtaSim')}</span>
                      </span>
                      <ArrowDown className="h-4 w-4 shrink-0" />
                    </a>
                  </div>
                )}
              </div>

              <div className="pt-4 grid grid-cols-3 gap-3 max-w-lg">
                {[
                  { label: t('landing.chipMinTicket'), val: '3 000 FCFA' },
                  { label: t('landing.chipCycle'), val: t('common.days', { count: 48 }) },
                  { label: t('landing.chipWithdrawFrom'), val: minWithdrawalLabel },
                ].map((chip) => (
                  <div
                    key={chip.label}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 shadow-sm"
                  >
                    <p className="text-[11px] font-medium text-[var(--text-muted)]">{chip.label}</p>
                    <p className="mt-0.5 font-display text-sm sm:text-base font-bold text-[var(--text-primary)] tabular-nums">
                      {chip.val}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Right Interactive Simulator Card (Zero percentages) */}
            <motion.div
              id="simulateur"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: MOTION_EASE }}
              className="lg:col-span-6 scroll-mt-24"
            >
              <Card className="p-5 sm:p-7 border-[var(--border-subtle)] shadow-xl">
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--border-subtle)]">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
                      {t('landing.simEyebrow')}
                    </p>
                    <h2 className="mt-0.5 font-display text-xl font-bold text-[var(--text-primary)]">
                      {t('landing.simTitle')}
                    </h2>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-[var(--brand-primary-soft)] flex items-center justify-center text-[var(--brand-primary)]">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                </div>

                {/* Animated Pill Selector */}
                <div className="mt-4 grid grid-cols-3 sm:grid-cols-6 gap-1.5 rounded-xl bg-[var(--bg-elevated)] p-1.5">
                  {packs.map((pack) => {
                    const active = pack.slug === activePack.slug;
                    return (
                      <button
                        key={pack.id || pack.slug}
                        type="button"
                        onClick={() => setManualPackSlug(pack.slug)}
                        className={`relative rounded-lg py-2 px-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'text-white'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="landing-pack-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-lg bg-[#0F172A] shadow-sm"
                          />
                        )}
                        <span className="relative z-10">
                          {pack.name.replace('Nova ', '')}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Live Highlight Panel */}
                <div className="mt-5 wallet-hero-card p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-300">
                        {t('landing.simTotalLabel', { days: activePack.durationDays })}
                      </p>
                      <p className="mt-1 font-display text-3xl sm:text-4xl font-bold text-white">
                        <AnimatedFCFA value={activePack.totalExpectedReturn} />
                      </p>
                    </div>
                    <span
                      className="h-3.5 w-3.5 rounded-full ring-4 ring-white/15 shrink-0 mt-1"
                      style={{ backgroundColor: activePack.badgeColor || '#10B981' }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-white/15 pt-4 text-xs">
                    <div>
                      <span className="text-slate-300">{t('landing.simInvested')}</span>
                      <p className="mt-0.5 font-display text-base font-semibold text-white">
                        <AnimatedFCFA value={activePack.price} />
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-300">{t('landing.simDaily')}</span>
                      <p className="mt-0.5 font-display text-base font-semibold text-emerald-300">
                        <AnimatedFCFA value={activePack.dailyReward} />
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-[var(--brand-primary-soft)] border border-[var(--gain-border)] p-3">
                    <span className="text-[var(--text-secondary)]">{t('landing.simNet48')}</span>
                    <p className="mt-0.5 font-display text-base font-bold text-[var(--gain)]">
                      +<AnimatedFCFA value={activeNetProfit} />
                    </p>
                  </div>
                  <div className="rounded-xl bg-[var(--brand-gold-soft)] border border-[var(--brand-gold-border)] p-3">
                    <span className="text-[var(--text-secondary)]">{t('landing.simRefBonus')}</span>
                    <p className="mt-0.5 font-display text-base font-bold text-[var(--brand-gold)]">
                      +<AnimatedFCFA value={activePack.referralBonus} />
                    </p>
                  </div>
                </div>

                <Link
                  to={isAuthenticated ? (isAdmin ? '/admin/dashboard' : '/packs') : '/register'}
                  className="mt-5 block"
                >
                  <Button variant="gold" size="lg" className="w-full">
                    {t('landing.simCta', { pack: activePack.name })}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </Card>
            </motion.div>
          </div>
        </section>

        {/* Tiered Pack Grid (ZERO Percentages) */}
        <section id="offres" className="py-16 sm:py-24 scroll-mt-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <Badge tone="blue" size="md">
                {t('landing.offersBadge')}
              </Badge>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
                {t('landing.offersTitle')}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[var(--text-secondary)]">
                {t('landing.offersSubtitle')}
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {packs.map((pack, index) => {
                const netProfit = Number(pack.totalExpectedReturn) - Number(pack.price);
                const packTheme = getPackCardClasses(pack, customClientStyle);

                return (
                  <motion.div
                    key={pack.id || pack.slug}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.35, delay: index * 0.04, ease: MOTION_EASE }}
                  >
                    <Card
                      interactive
                      className={`h-full p-6 flex flex-col justify-between ${packTheme.card}`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <PackIcon pack={pack} size="md" className={packTheme.iconFrame} />
                            <div className="min-w-0">
                              <h3 className="truncate font-display text-xl font-bold text-[var(--text-primary)]">
                                {pack.name}
                              </h3>
                              <p className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
                                {t('landing.packContractDays', { days: pack.durationDays })}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div
                          className={`mt-5 rounded-2xl border p-4 ${packTheme.inset}`}
                        >
                          <p className="text-xs font-medium text-[var(--text-muted)]">
                            {t('landing.packSubscription')}
                          </p>
                          <p className="mt-1 font-display text-3xl font-bold text-[var(--text-primary)] tabular-nums">
                            {formatFCFA(pack.price)}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-[var(--gain)] tabular-nums">
                            {t('landing.packNetOverDays', {
                              amount: formatFCFA(netProfit),
                              days: pack.durationDays,
                            })}
                          </p>
                        </div>

                        <dl className="mt-5 space-y-3 text-sm">
                          <div className="flex items-center justify-between">
                            <dt className="text-[var(--text-secondary)]">{t('landing.packDaily')}</dt>
                            <dd className="font-semibold text-[var(--gain)] tabular-nums">
                              {formatFCFA(pack.dailyReward)} {t('common.perDay')}
                            </dd>
                          </div>
                          <div className="flex items-center justify-between">
                            <dt className="text-[var(--text-secondary)]">{t('landing.packTotalMaturity')}</dt>
                            <dd className="font-bold text-[var(--text-primary)] tabular-nums">
                              {formatFCFA(pack.totalExpectedReturn)}
                            </dd>
                          </div>
                          <div className="flex items-center justify-between">
                            <dt className="text-[var(--text-secondary)]">{t('landing.packValidations')}</dt>
                            <dd className="font-medium text-[var(--text-primary)] tabular-nums">
                              {t('landing.packValidationsValue', {
                                clicks: pack.dailyClicksRequired,
                                hours: pack.clickCooldownHours,
                              })}
                            </dd>
                          </div>
                          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                            <dt className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                              <Gift className="h-3.5 w-3.5 text-[var(--brand-gold)]" />
                              {t('landing.packRefBonus')}
                            </dt>
                            <dd className="font-semibold text-[var(--brand-gold)] tabular-nums">
                              +{formatFCFA(pack.referralBonus)}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="mt-6">
                        <Link
                          to={isAuthenticated ? (isAdmin ? '/admin/dashboard' : '/packs') : '/register'}
                          className="block"
                        >
                          <Button
                            variant={customClientStyle ? 'primary' : 'secondary'}
                            className={`w-full ${
                              customClientStyle
                                ? packTheme.button
                                : 'hover:border-emerald-500 hover:text-[var(--brand-primary)]'
                            }`}
                          >
                            {t('landing.packChoose', { pack: pack.name })}
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="fonctionnement"
          className="border-t border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16 sm:py-24 scroll-mt-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <Badge tone="gold" size="md">
                {t('landing.howBadge')}
              </Badge>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
                {t('landing.howTitle')}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[var(--text-secondary)]">
                {t('landing.howSubtitle')}
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  num: '01',
                  icon: Wallet,
                  color: 'bg-blue-50 text-blue-600 border-blue-200',
                  title: t('landing.step1Title'),
                  text: t('landing.step1Text'),
                },
                {
                  num: '02',
                  icon: CalendarClock,
                  color: 'bg-emerald-50 text-emerald-600 border-emerald-200',
                  title: t('landing.step2Title'),
                  text: t('landing.step2Text'),
                },
                {
                  num: '03',
                  icon: Smartphone,
                  color: 'bg-amber-50 text-amber-600 border-amber-200',
                  title: t('landing.step3Title'),
                  text: t('landing.step3Text', { min: minWithdrawalLabel }),
                },
              ].map((step, i) => {
                const Icon = step.icon;
                return (
                  <motion.div
                    key={step.num}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.35, delay: i * 0.08, ease: MOTION_EASE }}
                  >
                    <Card interactive className="p-6 h-full space-y-4">
                      <div className="flex items-center justify-between">
                        <div
                          className={`h-12 w-12 rounded-2xl border flex items-center justify-center ${step.color}`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="font-display text-2xl font-bold text-[var(--border-strong)] tabular-nums">
                          {step.num}
                        </span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                        {step.title}
                      </h3>
                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                        {step.text}
                      </p>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Security & Final CTA Banner */}
        <section id="securite" className="py-16 sm:py-24 scroll-mt-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  icon: ShieldCheck,
                  title: t('landing.sec1Title'),
                  desc: t('landing.sec1Desc'),
                },
                {
                  icon: Lock,
                  title: t('landing.sec2Title'),
                  desc: t('landing.sec2Desc'),
                },
                {
                  icon: CheckCircle2,
                  title: t('landing.sec3Title'),
                  desc: t('landing.sec3Desc', {
                    min: minWithdrawalLabel,
                    max: maxWithdrawalsPerDay,
                  }),
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.title} className="p-6 flex items-start gap-4">
                    <div className="h-10 w-10 shrink-0 rounded-xl bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] flex items-center justify-center">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </Card>
                );
              })}
            </div>

            <div className="wallet-hero-card p-8 sm:p-12 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="max-w-xl">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  {t('landing.finalTitle', { siteName })}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-slate-200">
                  {t('landing.finalSubtitle')}
                </p>
              </div>
              <Link to={isAuthenticated ? (isAdmin ? '/admin/dashboard' : '/dashboard') : '/register'}>
                <Button variant="gold" size="lg" className="shrink-0">
                  {isAuthenticated ? t('landing.finalCtaAuth') : t('landing.finalCtaGuest')}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
