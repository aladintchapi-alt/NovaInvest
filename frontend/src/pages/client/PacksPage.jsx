import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Gift,
  Info,
  Loader2,
  ShieldCheck,
  Smartphone,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../api/axios.js';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import Input from '../../components/ui/Input.jsx';
import OperatorLogo from '../../components/ui/OperatorLogo.jsx';
import PackIcon from '../../components/ui/PackIcon.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useLanguage } from '../../hooks/useLanguage.js';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';
import {
  formatFCFA,
  getApiErrorMessage,
  isValidCameroonPhone,
  normalizeCameroonPhone,
} from '../../utils/format.js';
import { REFERENCE_PACKS } from '../../utils/packs.js';
import { getPackCardClasses } from '../../utils/packTheme.js';

export default function PacksPage() {
  const { user, isDemoMode, refreshUser } = useAuth();
  const { settings } = useSiteSettings();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [packs, setPacks] = useState(() => (isDemoMode ? REFERENCE_PACKS : []));
  const [mySubscriptions, setMySubscriptions] = useState([]);
  const [usingFallback, setUsingFallback] = useState(isDemoMode);
  const [loading, setLoading] = useState(() => !isDemoMode);

  const [selectedPack, setSelectedPack] = useState(null);
  const [operator, setOperator] = useState('ORANGE_MONEY');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [pendingCheckout, setPendingCheckout] = useState(null);
  const [simulating, setSimulating] = useState(false);
  const pollIntervalRef = useRef(null);

  const aggregator = settings?.paymentAggregator || 'SANDBOX';
  const customPackStyle = Boolean(settings?.customStyleClient);

  const refreshMyPacks = useCallback(async () => {
    if (isDemoMode) return;
    try {
      const res = await api.get('/tasks/my-packs');
      setMySubscriptions(res.data?.data?.packs || []);
    } catch {
      // Non-blocking
    }
  }, [isDemoMode]);

  useEffect(() => {
    if (isDemoMode) return undefined;

    let active = true;

    async function loadData() {
      try {
        const [packsRes, myPacksRes] = await Promise.all([
          api.get('/packs'),
          api.get('/tasks/my-packs').catch(() => null),
        ]);
        if (!active) return;

        const apiPacks = packsRes.data.data.packs || [];
        if (apiPacks.length > 0) {
          setPacks(apiPacks);
          setUsingFallback(false);
        } else {
          setPacks(REFERENCE_PACKS);
          setUsingFallback(true);
        }
        if (myPacksRes?.data?.data?.packs) {
          setMySubscriptions(myPacksRes.data.data.packs);
        }
      } catch (err) {
        if (!active) return;
        setPacks(REFERENCE_PACKS);
        setUsingFallback(true);
        toast.error(getApiErrorMessage(err, t('packs.toastFallback')));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [isDemoMode, t]);

  const stopPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

  function openSubscribeModal(pack) {
    if (usingFallback || isDemoMode) {
      toast.error(t('packs.toastNeedBackend'));
      return;
    }
    setSelectedPack(pack);
    setPhone(user?.phone || '');
    setOperator('ORANGE_MONEY');
    setPendingCheckout(null);
    stopPolling();
  }

  function closeModal() {
    stopPolling();
    setSelectedPack(null);
    setPendingCheckout(null);
  }

  const startPollingStatus = useCallback(
    (externalRef) => {
      stopPolling();
      pollIntervalRef.current = setInterval(async () => {
        try {
          const { data } = await api.get(`/subscriptions/checkout/${externalRef}`);
          const checkout = data.data.checkout;

          if (checkout?.status === 'ACTIVE') {
            stopPolling();
            setPendingCheckout((prev) => (prev ? { ...prev, status: 'ACTIVE' } : prev));
            await Promise.all([refreshUser(), refreshMyPacks()]);
            toast.success(t('packs.toastConfirmed'));
          } else if (checkout?.status === 'CANCELLED') {
            stopPolling();
            setPendingCheckout((prev) => (prev ? { ...prev, status: 'CANCELLED' } : prev));
            toast.error(t('packs.toastFailed'));
          }
        } catch {
          // Keep polling quietly
        }
      }, 3000);
    },
    [refreshMyPacks, refreshUser, stopPolling, t],
  );

  async function handleInitiatePayment(e) {
    e.preventDefault();
    if (!selectedPack) return;

    if (!isValidCameroonPhone(phone)) {
      toast.error(t('packs.toastInvalidPhone'));
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/subscriptions/initiate', {
        packId: selectedPack.id,
        operator,
        phone: normalizeCameroonPhone(phone),
      });

      const { checkout, transaction, payment } = data.data;
      const ref = checkout?.externalRef || transaction.externalRef;
      setPendingCheckout({
        externalRef: ref,
        amount: transaction.amount,
        provider: payment?.provider || aggregator,
        operator,
        status: checkout?.status || 'PENDING_PAYMENT',
      });

      startPollingStatus(ref);
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('packs.toastInitError')));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSimulateSandbox(simulatedStatus) {
    if (!pendingCheckout) return;
    setSimulating(true);
    try {
      await api.post('/payments/webhook', {
        aggregator: 'SANDBOX',
        externalRef: pendingCheckout.externalRef,
        status: simulatedStatus,
        amount: Number(pendingCheckout.amount),
      });

      if (simulatedStatus === 'SUCCESS') {
        stopPolling();
        setPendingCheckout((prev) => (prev ? { ...prev, status: 'ACTIVE' } : prev));
        await Promise.all([refreshUser(), refreshMyPacks()]);
        toast.success(t('packs.toastSandboxOk'));
      } else {
        stopPolling();
        setPendingCheckout((prev) => (prev ? { ...prev, status: 'CANCELLED' } : prev));
        toast.error(t('packs.toastSandboxFail'));
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('packs.toastSimError')));
    } finally {
      setSimulating(false);
    }
  }

  const activeCountByPackId = new Map();
  const completedCountByPackId = new Map();
  const activeSummaryList = [];
  const activeSummaryMap = new Map();

  for (const sub of mySubscriptions) {
    if (!sub.pack) continue;
    const pid = sub.pack.id;
    if (sub.status === 'ACTIVE') {
      activeCountByPackId.set(pid, (activeCountByPackId.get(pid) || 0) + 1);
      const existing = activeSummaryMap.get(pid);
      if (existing) {
        existing.count += 1;
      } else {
        const entry = {
          packId: pid,
          packName: sub.pack.name,
          badgeColor: sub.pack.badgeColor || '#10B981',
          count: 1,
        };
        activeSummaryMap.set(pid, entry);
        activeSummaryList.push(entry);
      }
    } else if (sub.status === 'COMPLETED') {
      completedCountByPackId.set(pid, (completedCountByPackId.get(pid) || 0) + 1);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div>
          <Badge tone="blue">{t('packs.badge')}</Badge>
          <h1 className="mt-2.5 font-display text-3xl font-bold text-[var(--text-primary)]">
            {t('packs.title')}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            {t('packs.subtitle')}
          </p>
        </div>

        <Badge tone={aggregator === 'SANDBOX' ? 'gold' : 'gain'}>
          <Smartphone className="h-3.5 w-3.5" />
          {t('packs.gateway', { name: aggregator })}
        </Badge>
      </div>

      {/* Active Subscribed Packs Banner */}
      {activeSummaryList.length > 0 && (
        <div className="rounded-2xl border border-[var(--gain-border)] bg-[var(--gain-bg)] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--gain)] mr-1">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {t('packs.activeBannerTitle')} :
            </span>
            {activeSummaryList.map((ap) => (
              <span
                key={ap.packId}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--gain-border)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)]"
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: ap.badgeColor }}
                />
                <span>{ap.packName}</span>
                {ap.count > 1 && (
                  <span className="font-bold text-[var(--gain)]">×{ap.count}</span>
                )}
              </span>
            ))}
          </div>
          <Link
            to="/tasks"
            className="inline-flex items-center gap-1 text-xs font-bold text-[var(--gain)] hover:underline shrink-0"
          >
            {t('packs.activeBannerCta')}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Referral Rule Callout */}
      <div className="rounded-2xl border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] p-4 flex items-start gap-3 text-sm">
        <span className="h-8 w-8 shrink-0 rounded-xl bg-amber-500/15 text-[var(--brand-gold)] flex items-center justify-center">
          <Info className="h-4 w-4" />
        </span>
        <p className="text-[var(--text-secondary)] leading-relaxed">
          <strong className="text-[var(--text-primary)] font-semibold">
            {t('packs.refNoticeTitle')}
          </strong>{' '}
          {t('packs.refNoticeBody')}
        </p>
      </div>

      {/* Packs Grid — Sober luxury cards with dedicated SVG tier icons */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <Skeleton key={idx} className="h-92 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {packs.map((pack, index) => {
            const netProfit = Number(pack.totalExpectedReturn) - Number(pack.price);
            const packTheme = getPackCardClasses(pack, customPackStyle);
            const activeCount = activeCountByPackId.get(pack.id) || 0;
            const completedCount = completedCountByPackId.get(pack.id) || 0;
            const isSubscribedActive = activeCount > 0;

            return (
              <motion.article
                key={pack.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
              >
                <Card
                  interactive
                  className={`h-full p-6 flex flex-col justify-between ${packTheme.card} ${
                    isSubscribedActive ? 'ring-2 ring-emerald-500/35 border-[var(--gain-border)]' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <PackIcon pack={pack} size="md" className={packTheme.iconFrame} />
                        <div className="min-w-0">
                          <h2 className="truncate font-display text-xl font-bold text-[var(--text-primary)]">
                            {pack.name}
                          </h2>
                          <p className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] tabular-nums">
                            <CalendarClock className="h-3.5 w-3.5" />
                            {t('common.days', { count: pack.durationDays })}
                          </p>
                        </div>
                      </div>
                      {isSubscribedActive ? (
                        <Badge tone="gain" className="shrink-0">
                          <Check className="h-3 w-3" strokeWidth={2.8} />
                          {activeCount > 1
                            ? t('packs.badgeActiveCount', { count: activeCount })
                            : t('packs.badgeActive')}
                        </Badge>
                      ) : completedCount > 0 ? (
                        <Badge tone="blue" className="shrink-0">
                          {t('packs.badgeCompleted')}
                        </Badge>
                      ) : null}
                    </div>

                    <div className={`mt-5 rounded-2xl border p-4 ${packTheme.inset}`}>
                      <p className="text-xs font-medium text-[var(--text-secondary)]">
                        {t('packs.capitalLabel')}
                      </p>
                      <p className="mt-0.5 font-display text-3xl font-bold text-[var(--text-primary)] tabular-nums">
                        {formatFCFA(pack.price)}
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[var(--gain)] tabular-nums">
                        {t('packs.netProfit', { amount: formatFCFA(netProfit) })}
                      </p>
                    </div>

                    <dl className="mt-5 space-y-3 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[var(--text-secondary)]">{t('packs.dailyReward')}</dt>
                        <dd className="font-bold text-[var(--gain)] tabular-nums">
                          {formatFCFA(pack.dailyReward)} {t('common.perDayFull')}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[var(--text-secondary)]">
                          {t('packs.totalMaturity', { days: pack.durationDays })}
                        </dt>
                        <dd className="font-bold text-[var(--text-primary)] tabular-nums">
                          {formatFCFA(pack.totalExpectedReturn)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[var(--text-secondary)]">{t('packs.validations')}</dt>
                        <dd className="font-medium text-[var(--text-primary)] tabular-nums">
                          {t('packs.validationsValue', {
                            clicks: pack.dailyClicksRequired,
                            hours: pack.clickCooldownHours,
                          })}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                        <dt className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                          <Gift className="h-3.5 w-3.5 text-[var(--brand-gold)]" />
                          {t('packs.refBonus')}
                        </dt>
                        <dd className="font-bold text-[var(--brand-gold)] tabular-nums">
                          {formatFCFA(pack.referralBonus)}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-6">
                    <Button
                      onClick={() => openSubscribeModal(pack)}
                      className={`w-full ${packTheme.button}`}
                      size="lg"
                    >
                      {isSubscribedActive
                        ? t('packs.subscribeAgainBtn', { pack: pack.name })
                        : t('packs.subscribeBtn', { pack: pack.name })}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Mobile Money Payment Modal */}
      <AnimatePresence>
        {selectedPack && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-md"
            >
              <Card className="p-6 relative shadow-2xl">
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label={t('common.close')}
                  className="absolute right-4 top-4 rounded-xl p-2 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>

                <Badge tone="blue">{t('packs.modalBadge')}</Badge>
                <div className="mt-3 flex items-center gap-3">
                  <PackIcon pack={selectedPack} size="sm" />
                  <div>
                    <h3 className="font-display text-xl font-bold text-[var(--text-primary)] leading-tight">
                      {selectedPack.name}
                    </h3>
                    <p className="text-sm text-[var(--text-secondary)] tabular-nums">
                      {t('packs.modalAmount')}{' '}
                      <strong className="text-[var(--text-primary)] font-bold">
                        {formatFCFA(selectedPack.price)}
                      </strong>
                    </p>
                  </div>
                </div>

                {!pendingCheckout ? (
                  <form onSubmit={handleInitiatePayment} className="mt-6 space-y-4">
                    <div>
                      <span className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
                        {t('packs.chooseOperator')}
                      </span>
                      <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5 sm:gap-3">
                        <button
                          type="button"
                          onClick={() => setOperator('ORANGE_MONEY')}
                          className={`relative rounded-2xl border-2 p-3 pr-7 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                            operator === 'ORANGE_MONEY'
                              ? 'border-[#FF7900] bg-orange-500/8 text-[var(--text-primary)] shadow-sm'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#FF7900]/45'
                          }`}
                        >
                          <OperatorLogo operator="ORANGE_MONEY" size="md" />
                          <div className="min-w-0">
                            <span className="block text-xs font-bold leading-tight truncate">
                              {t('common.orangeMoney')}
                            </span>
                            <span className="block text-[11px] text-[var(--text-muted)]">
                              #150#
                            </span>
                          </div>
                          {operator === 'ORANGE_MONEY' && (
                            <span className="absolute right-2 top-2 h-4 w-4 rounded-full bg-[#FF7900] text-white flex items-center justify-center">
                              <Check className="h-2.5 w-2.5" strokeWidth={3} />
                            </span>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setOperator('MTN_MOMO')}
                          className={`relative rounded-2xl border-2 p-3 pr-7 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                            operator === 'MTN_MOMO'
                              ? 'border-[#E5B800] bg-yellow-400/12 text-[var(--text-primary)] shadow-sm'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#E5B800]/60'
                          }`}
                        >
                          <OperatorLogo operator="MTN_MOMO" size="md" />
                          <div className="min-w-0">
                            <span className="block text-xs font-bold leading-tight truncate">
                              {t('common.mtnMomo')}
                            </span>
                            <span className="block text-[11px] text-[var(--text-muted)]">
                              *126#
                            </span>
                          </div>
                          {operator === 'MTN_MOMO' && (
                            <span className="absolute right-2 top-2 h-4 w-4 rounded-full bg-[#003366] text-[#FFCC00] flex items-center justify-center">
                              <Check className="h-2.5 w-2.5" strokeWidth={3} />
                            </span>
                          )}
                        </button>
                      </div>
                    </div>

                    <Input
                      id="pay-phone"
                      label={t('packs.payerPhone')}
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="677112233"
                      className="tabular-nums"
                    />

                    <div className="rounded-xl border border-[var(--gain-border)] bg-[var(--gain-bg)] p-3 text-xs text-[var(--text-primary)] flex items-start gap-2.5">
                      <ShieldCheck className="h-4 w-4 text-[var(--gain)] shrink-0 mt-0.5" />
                      <span>
                        {t('packs.contractSummary', { days: selectedPack.durationDays })}{' '}
                        <strong className="font-bold">
                          {formatFCFA(selectedPack.dailyReward)}
                        </strong>
                        .
                      </span>
                    </div>

                    <Button type="submit" loading={submitting} size="lg" className="w-full">
                      {submitting ? t('packs.initiating') : t('packs.initiateBtn')}
                    </Button>
                  </form>
                ) : (
                  <div className="mt-6 space-y-4">
                    {pendingCheckout.status === 'PENDING_PAYMENT' && (
                      <>
                        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 text-center">
                          <Loader2 className="mx-auto h-7 w-7 animate-spin text-[var(--brand-primary)]" />
                          <p className="mt-3 text-sm font-bold text-[var(--text-primary)]">
                            {t('packs.ussdTitle')}
                          </p>
                          <p className="mt-1 text-xs text-[var(--text-secondary)]">
                            {pendingCheckout.operator === 'ORANGE_MONEY'
                              ? t('packs.ussdOM')
                              : t('packs.ussdMTN')}
                          </p>
                          <p className="mt-2 text-[11px] font-mono text-[var(--text-muted)]">
                            {t('packs.refPrefix')} {pendingCheckout.externalRef}
                          </p>
                        </div>

                        {pendingCheckout.provider === 'SANDBOX' && (
                          <div className="rounded-2xl border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] p-4 space-y-3">
                            <p className="text-xs font-bold text-[var(--brand-gold)]">
                              {t('packs.sandboxTitle')}
                            </p>
                            <div className="grid grid-cols-2 gap-2.5">
                              <Button
                                size="sm"
                                variant="gain"
                                disabled={simulating}
                                onClick={() => handleSimulateSandbox('SUCCESS')}
                              >
                                {t('packs.simSuccess')}
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                disabled={simulating}
                                onClick={() => handleSimulateSandbox('FAILED')}
                              >
                                {t('packs.simFail')}
                              </Button>
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    {pendingCheckout.status === 'ACTIVE' && (
                      <div className="rounded-2xl border border-[var(--gain-border)] bg-[var(--gain-bg)] p-5 text-center space-y-3">
                        <CheckCircle2 className="mx-auto h-9 w-9 text-[var(--gain)]" />
                        <h4 className="font-display text-xl font-bold text-[var(--text-primary)]">
                          {t('packs.activatedTitle')}
                        </h4>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {t('packs.activatedDesc')}
                        </p>
                        <Button
                          className="w-full"
                          onClick={() => {
                            closeModal();
                            navigate('/tasks');
                          }}
                        >
                          {t('packs.goTasks')}
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </div>
                    )}

                    {pendingCheckout.status === 'CANCELLED' && (
                      <div className="rounded-2xl border border-[var(--loss-border)] bg-[var(--loss-bg)] p-5 text-center space-y-3">
                        <XCircle className="mx-auto h-9 w-9 text-[var(--loss)]" />
                        <h4 className="font-display text-xl font-bold text-[var(--text-primary)]">
                          {t('packs.cancelledTitle')}
                        </h4>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {t('packs.cancelledDesc')}
                        </p>
                        <Button
                          variant="secondary"
                          className="w-full"
                          onClick={() => setPendingCheckout(null)}
                        >
                          {t('common.retry')}
                        </Button>
                      </div>
                    )}

                    <div className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                      <Clock className="h-3.5 w-3.5" />
                      <span>{t('packs.autoCheck')}</span>
                    </div>
                  </div>
                )}
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
