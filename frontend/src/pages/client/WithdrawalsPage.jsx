import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { EmptyState, Skeleton } from '../../components/ui/Feedback.jsx';
import Input from '../../components/ui/Input.jsx';
import OperatorLogo from '../../components/ui/OperatorLogo.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useLanguage } from '../../hooks/useLanguage.js';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';
import { DEMO_WITHDRAWALS } from '../../utils/demoData.js';
import {
  formatCountdownLong,
  formatDateTime,
  formatFCFA,
  getApiErrorCode,
  getApiErrorField,
  getApiErrorMessage,
  isValidCameroonPhone,
  normalizeCameroonPhone,
  resolveWithdrawalPauseReason,
} from '../../utils/format.js';

const WITHDRAWAL_STATUS_META = {
  PENDING: { labelKey: 'status.PENDING', tone: 'gold' },
  APPROVED: { labelKey: 'status.APPROVED', tone: 'gain' },
  REJECTED: { labelKey: 'status.REJECTED', tone: 'loss' },
};

export default function WithdrawalsPage() {
  const { user, isDemoMode, refreshUser } = useAuth();
  const { settings, refreshSettings, updateLocalSettings } = useSiteSettings();
  const { lang, t } = useLanguage();

  const [loading, setLoading] = useState(() => !isDemoMode);
  const [minWithdrawal, setMinWithdrawal] = useState(() =>
    isDemoMode ? DEMO_WITHDRAWALS.minWithdrawal : '1000',
  );
  const [maxPerDay, setMaxPerDay] = useState(() =>
    isDemoMode ? DEMO_WITHDRAWALS.maxWithdrawalsPerDay : 2,
  );
  const [usedToday, setUsedToday] = useState(() =>
    isDemoMode ? DEMO_WITHDRAWALS.withdrawalsUsedToday : 0,
  );
  const [remainingToday, setRemainingToday] = useState(() =>
    isDemoMode ? DEMO_WITHDRAWALS.withdrawalsRemainingToday : 2,
  );
  const [feePercent, setFeePercent] = useState(() =>
    isDemoMode ? DEMO_WITHDRAWALS.withdrawalFeePercent : '0',
  );
  const [serverCap, setServerCap] = useState(null);
  const [withdrawals, setWithdrawals] = useState(() =>
    isDemoMode ? DEMO_WITHDRAWALS.withdrawals : [],
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [operator, setOperator] = useState('ORANGE_MONEY');
  const [amount, setAmount] = useState('');
  const [recipientPhone, setRecipientPhone] = useState(() => user?.phone || '');
  const [recipientAccountName, setRecipientAccountName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [wErr, setWErr] = useState(null);
  const [justSubmitted, setJustSubmitted] = useState(null);

  function clearFieldError(field) {
    setWErr((prev) => {
      if (!prev) return null;
      if (prev.field === field || prev.field === 'form') return null;
      return prev;
    });
  }

  const applyWithdrawalState = useCallback(
    (d) => {
      setMinWithdrawal(d.minWithdrawal || '1000');
      setMaxPerDay(d.maxWithdrawalsPerDay ?? 2);
      setUsedToday(d.withdrawalsUsedToday ?? 0);
      setRemainingToday(d.withdrawalsRemainingToday ?? 2);
      setFeePercent(d.withdrawalFeePercent || '0');
      setWithdrawals(d.withdrawals || []);

      if (d.maxWithdrawableAmount !== undefined) {
        setServerCap({
          availableBalance: Number(d.availableBalance ?? user?.balance ?? 0),
          maxWithdrawableAmount: Number(d.maxWithdrawableAmount),
          capActive: Boolean(d.withdrawalCapActive),
          capThreshold: Number(d.withdrawalCapThreshold ?? 1250),
          allowFullWithdrawal: Boolean(d.allowFullWithdrawal),
          showRules: Boolean(d.showWithdrawalRulesToClient),
        });
      }

      if (d.withdrawalsEnabled !== undefined) {
        updateLocalSettings({
          withdrawalsEnabled: Boolean(d.withdrawalsEnabled),
          withdrawalsDisabledReason: d.withdrawalsDisabledReason || null,
          withdrawalsDisabledReasonKey: d.withdrawalsDisabledReasonKey || null,
          withdrawalsReenableAt: d.withdrawalsReenableAt || null,
          withdrawalsStatusChangedAt: d.withdrawalsStatusChangedAt || null,
          withdrawalsStatusEventId: Number(d.withdrawalsStatusEventId || 0),
          withdrawalsShowCountdownToClient: d.withdrawalsShowCountdownToClient !== false,
          showWithdrawalRulesToClient: Boolean(d.showWithdrawalRulesToClient),
          allowFullWithdrawalGlobal: Boolean(d.allowFullWithdrawalGlobal),
        });
      }
    },
    [updateLocalSettings, user?.balance],
  );

  const fetchWithdrawals = useCallback(async () => {
    try {
      const { data } = await api.get('/withdrawals');
      applyWithdrawalState(data.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('withdrawals.toastLoadError'), lang));
    } finally {
      setLoading(false);
    }
  }, [applyWithdrawalState, lang, t]);

  useEffect(() => {
    if (isDemoMode) return undefined;

    let active = true;
    api
      .get('/withdrawals')
      .then(({ data }) => {
        if (active) applyWithdrawalState(data.data);
      })
      .catch((err) => {
        if (active) toast.error(getApiErrorMessage(err, t('withdrawals.toastLoadError'), lang));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applyWithdrawalState, isDemoMode, lang, t, settings?.withdrawalsStatusEventId]);

  const availableBalance = serverCap?.availableBalance ?? Number(user?.balance || 0);
  const minAmountNum = Number(minWithdrawal || 1000);
  const showRules = Boolean(settings?.showWithdrawalRulesToClient);
  const allowFull = Boolean(
    settings?.allowFullWithdrawalGlobal ||
      serverCap?.allowFullWithdrawal ||
      user?.allowFullWithdrawal,
  );
  const showCountdown = settings?.withdrawalsShowCountdownToClient !== false;
  const capThreshold =
    serverCap?.capThreshold ?? Math.max(1250, Number((minAmountNum / 0.8).toFixed(2)));
  const capActive = !allowFull && availableBalance >= capThreshold;
  const maxWithdrawable = allowFull
    ? availableBalance
    : capActive
      ? Math.floor(availableBalance * 80) / 100
      : availableBalance;
  const feePercentNum = Number(feePercent || 0);
  const parsedAmount = Number(amount || 0);
  const feePreview =
    feePercentNum > 0 && Number.isFinite(parsedAmount) && parsedAmount > 0
      ? Number(((parsedAmount * feePercentNum) / 100).toFixed(2))
      : 0;
  const netPreview = Math.max(0, parsedAmount - feePreview);

  const withdrawalsEnabled = settings?.withdrawalsEnabled !== false;
  const withdrawalsReenableAt = settings?.withdrawalsReenableAt || null;
  const pauseReason = resolveWithdrawalPauseReason(
    {
      reasonKey: settings?.withdrawalsDisabledReasonKey,
      reason: settings?.withdrawalsDisabledReason,
    },
    lang,
  );
  const pauseSecondsLeft =
    !withdrawalsEnabled && withdrawalsReenableAt
      ? Math.max(0, Math.ceil((new Date(withdrawalsReenableAt).getTime() - nowMs) / 1000))
      : 0;

  useEffect(() => {
    if (withdrawalsEnabled || !withdrawalsReenableAt) return undefined;
    let expiryTriggered = false;
    const tick = () => {
      const current = Date.now();
      setNowMs(current);
      if (!expiryTriggered && current >= new Date(withdrawalsReenableAt).getTime()) {
        expiryTriggered = true;
        refreshSettings();
        fetchWithdrawals();
      }
    };
    const t0 = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(t0);
      window.clearInterval(id);
    };
  }, [withdrawalsEnabled, withdrawalsReenableAt, refreshSettings, fetchWithdrawals]);

  function setQuickPercent(ratio) {
    if (maxWithdrawable <= 0) {
      setAmount('0');
      return;
    }
    const target = ratio === 1 ? Math.floor(maxWithdrawable) : Math.floor(maxWithdrawable * ratio);
    setAmount(String(target));
    clearFieldError('amount');
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (isDemoMode) {
      toast.error(t('withdrawals.toastDemo'));
      return;
    }
    if (!withdrawalsEnabled) {
      toast.error(t('errors.WITHDRAWALS_DISABLED', { reason: pauseReason }));
      return;
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount < minAmountNum) {
      setWErr({
        type: 'local',
        field: 'amount',
        key: 'withdrawals.toastMin',
        vars: { min: formatFCFA(minAmountNum) },
      });
      toast.error(t('withdrawals.toastMin', { min: formatFCFA(minAmountNum) }));
      return;
    }
    if (numericAmount > availableBalance) {
      setWErr({ type: 'local', field: 'amount', key: 'withdrawals.toastBalance' });
      toast.error(t('withdrawals.toastBalance'));
      return;
    }
    if (capActive && numericAmount > maxWithdrawable) {
      if (showRules) {
        setWErr({
          type: 'local',
          field: 'amount',
          key: 'withdrawals.toastExceedsCap',
          vars: { max: formatFCFA(maxWithdrawable) },
        });
        toast.error(t('withdrawals.toastExceedsCap', { max: formatFCFA(maxWithdrawable) }));
      } else {
        setWErr({ type: 'local', field: 'amount', key: 'withdrawals.toastCannotEmpty48' });
        toast.error(t('withdrawals.toastCannotEmpty48'));
      }
      return;
    }
    if (remainingToday <= 0) {
      setWErr({
        type: 'local',
        field: 'form',
        key: 'withdrawals.toastQuota',
        vars: { max: maxPerDay },
      });
      toast.error(t('withdrawals.toastQuota', { max: maxPerDay }));
      return;
    }
    if (!isValidCameroonPhone(recipientPhone)) {
      setWErr({ type: 'local', field: 'recipientPhone', key: 'withdrawals.toastPhone' });
      toast.error(t('withdrawals.toastPhone'));
      return;
    }
    if (recipientAccountName.trim().length < 2) {
      setWErr({ type: 'local', field: 'recipientAccountName', key: 'withdrawals.toastName' });
      toast.error(t('withdrawals.toastName'));
      return;
    }

    setWErr(null);
    setJustSubmitted(null);
    setSubmitting(true);
    try {
      const { data } = await api.post('/withdrawals/request', {
        amount: numericAmount,
        operator,
        recipientPhone: normalizeCameroonPhone(recipientPhone),
        recipientAccountName: recipientAccountName.trim(),
      });

      const created = data.data.withdrawal;
      setJustSubmitted({
        amount: created.amount,
        operator: created.operator,
        recipientPhone: created.recipientPhone,
        createdAt: created.createdAt,
      });
      toast.success(t('withdrawals.toastSuccess'), { duration: 6000 });

      setAmount('');
      setRecipientAccountName('');
      await Promise.all([refreshUser(), fetchWithdrawals()]);
    } catch (err) {
      const code = getApiErrorCode(err);
      const rawField = getApiErrorField(err);
      let field = 'form';
      if (
        code === 'INVALID_AMOUNT' ||
        code === 'BELOW_MIN_WITHDRAWAL' ||
        code === 'INSUFFICIENT_BALANCE' ||
        code === 'EXCEEDS_MAX_WITHDRAWABLE' ||
        rawField === 'amount'
      ) {
        field = 'amount';
      } else if (code === 'WITHDRAWALS_DISABLED') {
        field = 'form';
        refreshSettings();
        fetchWithdrawals();
      } else if (code === 'INVALID_PHONE' || rawField === 'recipientPhone' || rawField === 'phone') {
        field = 'recipientPhone';
      } else if (rawField === 'recipientAccountName') {
        field = 'recipientAccountName';
      }
      setWErr({ type: 'api', field, err });
      toast.error(getApiErrorMessage(err, t('withdrawals.toastError'), lang));
    } finally {
      setSubmitting(false);
    }
  }

  function resolveFieldError(field) {
    if (!wErr || wErr.field !== field) return '';
    if (wErr.type === 'local') return t(wErr.key, wErr.vars || {});
    return getApiErrorMessage(wErr.err, t('withdrawals.toastError'), lang);
  }

  const amountError = resolveFieldError('amount');
  const recipientPhoneError = resolveFieldError('recipientPhone');
  const recipientNameError = resolveFieldError('recipientAccountName');

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <Badge tone="blue">{t('withdrawals.badge')}</Badge>
        <h1 className="mt-2.5 font-display text-3xl font-bold text-[var(--text-primary)]">
          {t('withdrawals.title')}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          {t('withdrawals.subtitle')}
        </p>
      </div>

      {/* KPIs */}
      <section
        className={`grid grid-cols-1 sm:grid-cols-2 ${showRules ? 'xl:grid-cols-4' : 'xl:grid-cols-3'} gap-4`}
      >
        <Card interactive className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              {t('withdrawals.kpiBalance')}
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
              {formatFCFA(availableBalance)}
            </p>
          </div>
          <div className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--gain-bg)] border border-[var(--gain-border)] text-[var(--gain)] flex items-center justify-center">
            <Wallet className="h-5 w-5" />
          </div>
        </Card>

        {showRules && (
          <Card interactive className="p-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                {t('withdrawals.kpiMaxWithdrawable')}
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold text-[var(--brand-primary)] tabular-nums">
                {formatFCFA(maxWithdrawable)}
              </p>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                {capActive
                  ? t('withdrawals.capRuleActive', {
                      min: formatFCFA(minAmountNum),
                      threshold: formatFCFA(capThreshold),
                    })
                  : t('withdrawals.capRuleFree', {
                      min: formatFCFA(minAmountNum),
                      threshold: formatFCFA(capThreshold),
                    })}
              </p>
            </div>
            <div className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--brand-primary-soft)] border border-[var(--gain-border)] text-[var(--brand-primary)] flex items-center justify-center">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </Card>
        )}

        <Card interactive className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              {t('withdrawals.kpiMin')}
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--brand-gold)] tabular-nums">
              {formatFCFA(minWithdrawal)}
            </p>
            {Number(feePercent) > 0 && (
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                {t('withdrawals.kpiFees', { fee: `${feePercent} %` })}
              </p>
            )}
          </div>
          <div className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--brand-gold-soft)] border border-[var(--brand-gold-border)] text-[var(--brand-gold)] flex items-center justify-center">
            <ArrowUpRight className="h-5 w-5" />
          </div>
        </Card>

        <Card interactive className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              {t('withdrawals.kpiQuota')}
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--brand-secondary)] tabular-nums">
              {usedToday} / {maxPerDay}
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
              {t('withdrawals.kpiRemaining', { count: remainingToday })}
            </p>
          </div>
          <div className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--brand-secondary-soft)] text-[var(--brand-secondary)] flex items-center justify-center">
            <Clock className="h-5 w-5" />
          </div>
        </Card>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Form or Service Paused Panel */}
        <Card className="lg:col-span-2 p-4 sm:p-6">
          {!withdrawalsEnabled ? (
            <div className="space-y-5">
              <div className="flex items-start gap-3 border-b border-[var(--border-subtle)] pb-4">
                <span className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--loss-bg)] border border-[var(--loss-border)] text-[var(--loss)] flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <Badge tone="loss">{t('withdrawals.notifPausedTitle')}</Badge>
                  <h2 className="mt-2 font-display text-xl font-bold text-[var(--text-primary)] leading-snug">
                    {t('withdrawals.pausedTitle')}
                  </h2>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--loss-border)] bg-[var(--loss-bg)] p-4 space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--loss)]">
                  {t('withdrawals.pausedReasonLabel')}
                </p>
                <p className="text-sm text-[var(--text-primary)] leading-relaxed break-words">
                  {pauseReason}
                </p>
              </div>

              {showCountdown && withdrawalsReenableAt ? (
                <div className="rounded-2xl border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] p-4 text-center space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--brand-gold)]">
                    {t('withdrawals.pausedCountdownLabel')}
                  </p>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tabular-nums">
                    {formatCountdownLong(pauseSecondsLeft, lang)}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {t('withdrawals.pausedReopenDate', {
                      date: formatDateTime(withdrawalsReenableAt, lang),
                    })}
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] p-4 text-xs text-[var(--text-primary)] leading-relaxed">
                  {showCountdown
                    ? t('withdrawals.pausedIndefinite')
                    : t('withdrawals.pausedNoCountdown')}
                </div>
              )}

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3.5 text-xs text-[var(--text-secondary)] flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[var(--gain)] shrink-0 mt-0.5" />
                <span>{t('withdrawals.pausedFormDisabled')}</span>
              </div>
            </div>
          ) : (
            <>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-4">
                {t('withdrawals.formTitle')}
              </h2>

              <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
                {justSubmitted && (
                  <div
                    role="status"
                    className="rounded-2xl border border-[var(--gain-border)] bg-[var(--gain-bg)] p-3.5 text-xs text-[var(--text-primary)] flex items-start justify-between gap-2.5"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <CheckCircle2 className="h-4.5 w-4.5 text-[var(--gain)] shrink-0 mt-0.5" />
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-bold text-[var(--gain)]">
                          {t('withdrawals.submittedBannerTitle')}
                        </p>
                        <p className="text-[var(--text-secondary)] leading-relaxed">
                          {t('withdrawals.submittedBannerDesc', {
                            amount: formatFCFA(justSubmitted.amount),
                          })}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setJustSubmitted(null)}
                      aria-label={t('common.closeNotice')}
                      className="h-6 w-6 shrink-0 rounded-lg flex items-center justify-center text-[var(--gain)] hover:bg-emerald-500/15 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {showRules && (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3 text-xs text-[var(--text-secondary)] flex items-start gap-2.5">
                    <Info className="h-4 w-4 text-[var(--brand-secondary)] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">
                      {capActive
                        ? t('withdrawals.capInfoActive', {
                            min: formatFCFA(minAmountNum),
                            max: formatFCFA(maxWithdrawable),
                          })
                        : t('withdrawals.capInfoFree', {
                            min: formatFCFA(minAmountNum),
                            threshold: formatFCFA(capThreshold),
                          })}
                    </span>
                  </div>
                )}
            <div>
              <span className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
                {t('withdrawals.operatorLabel')}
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
                    <span className="block text-xs font-bold leading-tight truncate">OM</span>
                    <span className="block text-[11px] text-[var(--text-muted)] truncate">
                      {t('common.orangeMoney')}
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
                    <span className="block text-xs font-bold leading-tight truncate">MoMo</span>
                    <span className="block text-[11px] text-[var(--text-muted)] truncate">
                      {t('common.mtnMomoFull')}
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

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="w-amount"
                  className="text-xs font-semibold text-[var(--text-primary)]"
                >
                  {t('withdrawals.amountLabel')}
                </label>
                <div className="flex items-center gap-1.5">
                  {[
                    { label: '25%', ratio: 0.25 },
                    { label: '50%', ratio: 0.5 },
                    { label: 'MAX', ratio: 1 },
                  ].map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => setQuickPercent(s.ratio)}
                      className="rounded-md border border-[var(--gain-border)] bg-[var(--gain-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--gain)] hover:brightness-95 cursor-pointer"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <Input
                id="w-amount"
                type="number"
                min={minAmountNum}
                step="any"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  clearFieldError('amount');
                }}
                placeholder={t('withdrawals.amountPlaceholder', { min: minAmountNum })}
                className="tabular-nums"
                error={amountError}
              />
              {feePreview > 0 && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3 py-2 text-[11px] flex items-center justify-between gap-2 tabular-nums">
                  <span className="text-[var(--text-secondary)]">
                    {t('withdrawals.feePreview', { fee: `${feePercentNum}%` })}{' '}
                    <strong className="text-[var(--text-primary)]">{formatFCFA(feePreview)}</strong>
                  </span>
                  <span className="text-[var(--gain)] font-bold">
                    {t('withdrawals.netPreview', { amount: formatFCFA(netPreview) })}
                  </span>
                </div>
              )}
            </div>

            <Input
              id="w-phone"
              label={t('withdrawals.phoneLabel')}
              type="tel"
              value={recipientPhone}
              onChange={(e) => {
                setRecipientPhone(e.target.value);
                clearFieldError('recipientPhone');
              }}
              placeholder="690 12 34 56"
              className="tabular-nums"
              error={recipientPhoneError}
            />

            <Input
              id="w-name"
              label={t('withdrawals.nameLabel')}
              type="text"
              value={recipientAccountName}
              onChange={(e) => {
                setRecipientAccountName(e.target.value);
                clearFieldError('recipientAccountName');
              }}
              placeholder={t('withdrawals.namePlaceholder')}
              error={recipientNameError}
            />

            <div className="rounded-xl border border-[var(--gain-border)] bg-[var(--gain-bg)] p-3 text-xs text-[var(--text-primary)] flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[var(--gain)] shrink-0 mt-0.5" />
              <span>{t('withdrawals.checkHint')}</span>
            </div>

            <Button
              type="submit"
              size="lg"
              loading={submitting}
              disabled={remainingToday <= 0}
              className="w-full"
            >
              {submitting ? t('withdrawals.submitting') : t('withdrawals.submit')}
            </Button>
          </form>
            </>
          )}
        </Card>

        {/* History */}
        <Card className="lg:col-span-3 p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4 mb-5">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              {t('withdrawals.historyTitle')}
            </h2>
            <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums whitespace-nowrap">
              {t('withdrawals.historyCount', { count: withdrawals.length })}
            </span>
          </div>

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-22 w-full" />
              <Skeleton className="h-22 w-full" />
            </div>
          ) : withdrawals.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title={t('withdrawals.emptyTitle')}
              description={t('withdrawals.emptyDesc')}
            />
          ) : (
            <div className="space-y-3">
              {withdrawals.map((w) => {
                const meta = WITHDRAWAL_STATUS_META[w.status] || WITHDRAWAL_STATUS_META.PENDING;

                return (
                  <div
                    key={w.id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5 sm:p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <OperatorLogo operator={w.operator} size="sm" />
                        <p className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                          {formatFCFA(w.amount)}
                        </p>
                      </div>
                      <Badge tone={meta.tone}>{t(meta.labelKey)}</Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[var(--text-secondary)]">
                      <span>
                        {w.operator === 'ORANGE_MONEY'
                          ? t('common.orangeMoney')
                          : t('common.mtnMomo')}
                      </span>
                      <span aria-hidden="true">•</span>
                      <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                        {w.recipientPhone}
                      </span>
                      <span className="break-words">({w.recipientAccountName})</span>
                    </div>

                    <div className="pt-2 border-t border-[var(--border-subtle)]/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-[11px] text-[var(--text-muted)]">
                      <span className="whitespace-nowrap">{formatDateTime(w.createdAt, lang)}</span>
                      {w.status === 'PENDING' && (
                        <span className="font-medium text-[var(--brand-gold)] leading-snug">
                          {t('withdrawals.pendingVerificationNote')}
                        </span>
                      )}
                      {w.status === 'APPROVED' && (
                        <span className="font-medium text-[var(--gain)] leading-snug">
                          {t('withdrawals.paidNote')}
                        </span>
                      )}
                    </div>

                    {w.status === 'REJECTED' && w.adminNote && (
                      <div className="rounded-xl border border-[var(--loss-border)] bg-[var(--loss-bg)] px-3.5 py-2.5 text-xs text-[var(--text-primary)]">
                        <strong className="text-[var(--loss)]">
                          {t('withdrawals.rejectReason')}
                        </strong>{' '}
                        {w.adminNote} {t('withdrawals.refundedNote')}
                      </div>
                    )}

                    {w.status === 'APPROVED' && (w.adminNote || w.proofImageUrl) && (
                      <div className="rounded-xl border border-[var(--gain-border)] bg-[var(--gain-bg)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] flex flex-wrap items-center justify-between gap-2">
                        <span>{w.adminNote || t('withdrawals.paidNote')}</span>
                        {w.proofImageUrl && (
                          <a
                            href={w.proofImageUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-[var(--brand-primary)] hover:underline"
                          >
                            {t('withdrawals.proofLink')}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
