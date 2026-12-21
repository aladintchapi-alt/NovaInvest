import { animate, AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Clock, Coins, Info, Package, Timer } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import api from '../../api/axios.js';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { EmptyState, Skeleton } from '../../components/ui/Feedback.jsx';
import PackIcon from '../../components/ui/PackIcon.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useLanguage } from '../../hooks/useLanguage.js';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';
import { DEMO_TASK_PACKS } from '../../utils/demoData.js';
import { formatFCFA, getApiErrorMessage } from '../../utils/format.js';
import { getPackCardClasses } from '../../utils/packTheme.js';

const FILTERS = [
  { id: 'ALL', labelKey: 'tasks.filterAll' },
  { id: 'READY', labelKey: 'tasks.filterReady' },
  { id: 'COOLDOWN', labelKey: 'tasks.filterCooldown' },
  { id: 'COMPLETED', labelKey: 'tasks.filterCompleted' },
];

function formatCountdown(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = String(Math.floor(s / 3600)).padStart(2, '0');
  const mins = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const secs = String(s % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

function AnimatedCounter({ value }) {
  const numericTarget = Number(value || 0);
  const [displayValue, setDisplayValue] = useState(numericTarget);

  useEffect(() => {
    const controls = animate(displayValue, numericTarget, {
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplayValue(latest),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numericTarget]);

  return <span className="tabular-nums">{formatFCFA(displayValue)}</span>;
}

function CoinBurstLayer({ bursts, onCompleteBurst }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      <AnimatePresence>
        {bursts.map((burst) => (
          <div key={burst.id}>
            <motion.div
              initial={{ x: burst.startX, y: burst.startY - 12, opacity: 1, scale: 0.9 }}
              animate={{ x: burst.startX, y: burst.startY - 72, opacity: 0, scale: 1.1 }}
              transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
              className="fixed -translate-x-1/2 rounded-full bg-amber-500 px-2.5 py-0.5 font-display text-xs font-bold text-white shadow-lg tabular-nums"
            >
              +{formatFCFA(burst.amount)}
            </motion.div>

            {burst.coins.map((coin, index) => (
              <motion.div
                key={coin.id}
                initial={{
                  x: burst.startX,
                  y: burst.startY,
                  scale: 0.5,
                  opacity: 1,
                }}
                animate={{
                  x: [burst.startX, burst.startX + coin.spreadX, burst.targetX],
                  y: [burst.startY, burst.startY + coin.spreadY, burst.targetY],
                  scale: [0.65, 1.1, 0.45],
                  opacity: [1, 1, 0],
                }}
                transition={{
                  duration: 0.85,
                  delay: coin.delay,
                  times: [0, 0.35, 1],
                  ease: [0.22, 1, 0.36, 1],
                }}
                onAnimationComplete={
                  index === burst.coins.length - 1
                    ? () => onCompleteBurst(burst.id)
                    : undefined
                }
                className="fixed -ml-3 -mt-3 h-6 w-6 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 border border-amber-100 shadow-md flex items-center justify-center text-[10px] font-bold text-amber-950"
              >
                F
              </motion.div>
            ))}
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export default function TasksPage() {
  const { user, isDemoMode, refreshUser, updateDemoBalance } = useAuth();
  const { settings } = useSiteSettings();
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const customClientStyle = Boolean(settings?.customStyleClient);

  const [packs, setPacks] = useState(() => (isDemoMode ? DEMO_TASK_PACKS : []));
  const [loading, setLoading] = useState(() => !isDemoMode);
  const [filter, setFilter] = useState('ALL');
  const [clickingId, setClickingId] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [optimisticBalance, setOptimisticBalance] = useState(null);
  const [bursts, setBursts] = useState([]);

  const balanceTargetRef = useRef(null);

  useEffect(() => {
    if (isDemoMode) return undefined;

    let active = true;
    api
      .get('/tasks/my-packs')
      .then(({ data }) => {
        if (active) setPacks(data.data.packs || []);
      })
      .catch((err) => {
        if (active) toast.error(getApiErrorMessage(err, t('tasks.toastLoadError')));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isDemoMode, t]);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const enrichedPacks = useMemo(() => {
    const byPackId = new Map();
    const sortedChrono = [...packs].sort(
      (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime(),
    );

    const indexBySubId = new Map();
    const countByPackId = new Map();

    for (const sub of sortedChrono) {
      const nextIndex = (byPackId.get(sub.pack.id) || 0) + 1;
      byPackId.set(sub.pack.id, nextIndex);
      indexBySubId.set(sub.subscriptionId, nextIndex);
      countByPackId.set(sub.pack.id, nextIndex);
    }

    return packs.map((item) => {
      const nextAtMs = item.nextClickAvailableAt
        ? new Date(item.nextClickAvailableAt).getTime()
        : 0;
      const liveSecondsRemaining =
        item.status === 'ACTIVE' && nextAtMs > nowMs
          ? Math.ceil((nextAtMs - nowMs) / 1000)
          : 0;

      const isCompleted =
        item.status === 'COMPLETED' || item.totalClicksCompleted >= item.maxTotalClicks;
      const isReady = !isCompleted && item.status === 'ACTIVE' && liveSecondsRemaining === 0;

      const totalSamePack = countByPackId.get(item.pack.id) || 1;
      const duplicateBadge = totalSamePack > 1 ? `#${indexBySubId.get(item.subscriptionId)}` : null;

      const currentDay = isCompleted
        ? item.pack.durationDays
        : Math.min(
            item.pack.durationDays,
            Math.floor(item.totalClicksCompleted / item.dailyClicksRequired) + 1,
          );

      return {
        ...item,
        liveSecondsRemaining,
        isCompleted,
        isReady,
        duplicateBadge,
        currentDay,
      };
    });
  }, [packs, nowMs]);

  const readyCount = enrichedPacks.filter((p) => p.isReady).length;

  const filteredPacks = useMemo(() => {
    if (filter === 'READY') return enrichedPacks.filter((p) => p.isReady);
    if (filter === 'COOLDOWN') return enrichedPacks.filter((p) => !p.isCompleted && !p.isReady);
    if (filter === 'COMPLETED') return enrichedPacks.filter((p) => p.isCompleted);
    return enrichedPacks;
  }, [enrichedPacks, filter]);

  function triggerCoinBurst(buttonEl, amount) {
    if (prefersReducedMotion) return;

    const btnRect = buttonEl?.getBoundingClientRect();
    const targetRect = balanceTargetRef.current?.getBoundingClientRect();

    const startX = btnRect ? btnRect.left + btnRect.width / 2 : window.innerWidth / 2;
    const startY = btnRect ? btnRect.top + btnRect.height / 2 : window.innerHeight / 2;
    const targetX = targetRect ? targetRect.left + targetRect.width / 2 : window.innerWidth - 80;
    const targetY = targetRect ? targetRect.top + targetRect.height / 2 : 36;

    const coins = Array.from({ length: 20 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 20 + (Math.random() * 0.3 - 0.15);
      const radius = 36 + Math.random() * 58;
      return {
        id: `${Date.now()}-${i}`,
        spreadX: Math.cos(angle) * radius,
        spreadY: Math.sin(angle) * radius - 22,
        delay: i * 0.015,
      };
    });

    const burstId = `${Date.now()}-${Math.random()}`;
    setBursts((prev) => [...prev, { id: burstId, startX, startY, targetX, targetY, amount, coins }]);
  }

  async function handleCollectClick(item, event) {
    if (clickingId || !item.isReady) return;
    const buttonEl = event.currentTarget;

    if (isDemoMode) {
      const reward = Number(item.nextClickReward || 41.67);
      const nextBalance = (Number(optimisticBalance ?? user?.balance ?? 0) + reward).toFixed(2);
      const nextUnlock = new Date(Date.now() + 4 * 3600 * 1000).toISOString();
      triggerCoinBurst(buttonEl, reward);
      setOptimisticBalance(nextBalance);
      updateDemoBalance(nextBalance);
      setPacks((prev) =>
        prev.map((p) =>
          p.subscriptionId === item.subscriptionId
            ? {
                ...p,
                totalClicksCompleted: p.totalClicksCompleted + 1,
                clicksToday: Math.min(p.dailyClicksRequired, p.clicksToday + 1),
                totalEarnedSoFar: (Number(p.totalEarnedSoFar) + reward).toFixed(2),
                nextClickAvailableAt: nextUnlock,
                canClick: false,
              }
            : p,
        ),
      );
      toast.success(t('tasks.toastDemoCredited', { amount: formatFCFA(reward) }));
      return;
    }

    setClickingId(item.subscriptionId);
    try {
      const { data } = await api.post(`/tasks/${item.subscriptionId}/click`);
      const { clickLog, subscription: updatedSub, wallet } = data.data;

      triggerCoinBurst(buttonEl, clickLog.amountEarned);
      setOptimisticBalance(wallet.balance);

      setPacks((prev) =>
        prev.map((p) => {
          if (p.subscriptionId !== item.subscriptionId) return p;
          const nextClicksCompleted = updatedSub.totalClicksCompleted;
          const nextProgress =
            updatedSub.maxTotalClicks > 0
              ? Number(((nextClicksCompleted / updatedSub.maxTotalClicks) * 100).toFixed(2))
              : 0;
          return {
            ...p,
            status: updatedSub.status,
            totalClicksCompleted: nextClicksCompleted,
            clicksToday: updatedSub.clicksToday,
            totalEarnedSoFar: updatedSub.totalEarnedSoFar,
            nextClickAvailableAt: updatedSub.nextClickAvailableAt,
            secondsRemaining: updatedSub.secondsRemaining,
            progressPercent: nextProgress,
            canClick: false,
          };
        }),
      );

      toast.success(t('tasks.toastCredited', { amount: formatFCFA(clickLog.amountEarned) }));
      refreshUser();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('tasks.toastClickError')));
      api
        .get('/tasks/my-packs')
        .then((res) => setPacks(res.data.data.packs || []))
        .catch(() => {});
    } finally {
      setClickingId(null);
    }
  }

  const displayedBalance = optimisticBalance ?? user?.balance ?? '0';

  return (
    <div className="space-y-6">
      <CoinBurstLayer
        bursts={bursts}
        onCompleteBurst={(id) => setBursts((prev) => prev.filter((b) => b.id !== id))}
      />

      {/* Sticky Header */}
      <div className="sticky top-[60px] lg:top-0 z-20 -mx-4 px-4 py-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-subtle)] shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                {t('tasks.title')}
              </h1>
              <Badge tone={readyCount > 0 ? 'gain' : 'neutral'}>
                {t('tasks.readyCount', { count: readyCount })}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {t('tasks.subtitle')}
            </p>
          </div>

          {/* Target Sticky Balance */}
          <div
            ref={balanceTargetRef}
            className="self-start sm:self-auto rounded-2xl border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] px-4 py-2.5 flex items-center gap-3 shadow-sm"
          >
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-sm">
              <Coins className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--brand-gold)]">
                {t('tasks.balanceLabel')}
              </p>
              <p className="font-display text-lg font-bold text-[var(--text-primary)]">
                <AnimatedCounter value={displayedBalance} />
              </p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`shrink-0 rounded-full px-4 min-h-[38px] text-xs font-semibold border transition-all cursor-pointer ${
                filter === f.id
                  ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)] shadow-sm'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t(f.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {/* Rules Bar */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex items-start gap-3 text-xs sm:text-sm text-[var(--text-secondary)]">
        <Info className="h-4 w-4 text-[var(--brand-secondary)] shrink-0 mt-0.5" />
        <p>{t('tasks.rules')}</p>
      </div>

      {/* Tasks List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Skeleton className="h-76 w-full" />
          <Skeleton className="h-76 w-full" />
        </div>
      ) : filteredPacks.length === 0 ? (
        <EmptyState
          icon={<Package className="h-5 w-5" />}
          title={packs.length === 0 ? t('tasks.emptyNoPacksTitle') : t('tasks.emptyFilterTitle')}
          description={
            packs.length === 0
              ? t('tasks.emptyNoPacksDesc')
              : t('tasks.emptyFilterDesc')
          }
          action={
            packs.length === 0 ? (
              <Link to="/packs">
                <Button>
                  <Package className="h-4 w-4" />
                  {t('tasks.viewOffers')}
                </Button>
              </Link>
            ) : null
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredPacks.map((item) => {
            const isClickingThis = clickingId === item.subscriptionId;
            const packTheme = getPackCardClasses(item.pack, customClientStyle);

            return (
              <Card
                key={item.subscriptionId}
                interactive
                className={`p-6 flex flex-col justify-between ${packTheme.card} ${
                  item.isReady && !customClientStyle ? 'border-[var(--brand-gold-border)]' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <PackIcon pack={item.pack} size="sm" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate font-display text-xl font-bold text-[var(--text-primary)]">
                            {item.pack.name}
                          </h2>
                          {item.duplicateBadge && (
                            <Badge tone="blue">{item.duplicateBadge}</Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                          {t('common.day', {
                            current: item.currentDay,
                            total: item.pack.durationDays,
                          })}{' '}
                          •{' '}
                          <span className="text-[var(--gain)] font-semibold">
                            {formatFCFA(item.dailyReward)} {t('common.perDay')}
                          </span>
                        </p>
                      </div>
                    </div>

                      {item.isCompleted ? (
                        <Badge tone="gold">{t('tasks.statusDone')}</Badge>
                      ) : item.isReady ? (
                        <Badge tone="gain">{t('tasks.statusReady')}</Badge>
                      ) : (
                        <Badge tone="neutral" className="tabular-nums">
                          <Clock className="h-3 w-3" />
                          {formatCountdown(item.liveSecondsRemaining)}
                        </Badge>
                      )}
                    </div>

                    {/* 6 Daily Segments */}
                    <div className="mt-5">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="font-medium text-[var(--text-secondary)]">
                          {t('tasks.dailyValidations')}
                        </span>
                        <span className="font-bold text-[var(--text-primary)] tabular-nums">
                          {item.clicksToday} / {item.dailyClicksRequired}
                        </span>
                      </div>
                      <div className="grid grid-cols-6 gap-2">
                        {Array.from({ length: item.dailyClicksRequired }, (_, idx) => {
                          const completed = idx < item.clicksToday;
                          const isNextReady = item.isReady && idx === item.clicksToday;
                          return (
                            <div
                              key={idx}
                              className={`h-2.5 rounded-full transition-all duration-300 ${
                                completed
                                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                                  : isNextReady
                                    ? 'bg-amber-400/50 border border-amber-500 animate-pulse'
                                    : 'bg-[var(--bg-elevated)] border border-[var(--border-subtle)]'
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>

                    {/* Global Progress */}
                    <div className="mt-5">
                      <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] tabular-nums mb-1.5">
                        <span>
                          {t('tasks.cycleProgress', {
                            done: item.totalClicksCompleted,
                            total: item.maxTotalClicks,
                          })}
                        </span>
                        <span className="text-[var(--text-primary)] font-bold">
                          {formatFCFA(item.totalEarnedSoFar)} / {formatFCFA(item.totalExpectedReturn)}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-blue-500 transition-all duration-300"
                          style={{ width: `${Math.min(100, item.progressPercent)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                {/* Action */}
                <div className="mt-6 pt-4 border-t border-[var(--border-subtle)]">
                  {item.isCompleted ? (
                    <div className="min-h-[48px] rounded-xl border border-[var(--gain-border)] bg-[var(--gain-bg)] px-4 flex items-center justify-center gap-2 text-xs font-bold text-[var(--gain)]">
                      <Check className="h-4 w-4" />
                      {t('tasks.completedBanner', { days: item.pack.durationDays })}
                    </div>
                  ) : item.isReady ? (
                    <Button
                      size="lg"
                      variant="gold"
                      loading={isClickingThis}
                      disabled={Boolean(clickingId)}
                      onClick={(e) => handleCollectClick(item, e)}
                      className="w-full"
                    >
                      <Coins className="h-4 w-4" />
                      {isClickingThis
                        ? t('tasks.collecting')
                        : t('tasks.collectBtn', { amount: formatFCFA(item.nextClickReward) })}
                    </Button>
                  ) : (
                    <Button size="lg" variant="secondary" disabled className="w-full tabular-nums">
                      <Timer className="h-4 w-4 text-[var(--brand-gold)]" />
                      {t('tasks.cooldownBtn', { time: formatCountdown(item.liveSecondsRemaining) })}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
