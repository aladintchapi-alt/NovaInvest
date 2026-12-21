import { animate, AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Clock, Info, Package, Timer } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import api from '../../api/axios.js';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { EmptyState, Skeleton } from '../../components/ui/Feedback.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { DEMO_TASK_PACKS } from '../../utils/demoData.js';
import { formatFCFA, getApiErrorMessage } from '../../utils/format.js';

const FILTERS = [
  { id: 'ALL', label: 'Tous' },
  { id: 'READY', label: 'Prêts à collecter' },
  { id: 'COOLDOWN', label: 'En recharge' },
  { id: 'COMPLETED', label: 'Terminés' },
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
              initial={{ x: burst.startX, y: burst.startY - 12, opacity: 1 }}
              animate={{ x: burst.startX, y: burst.startY - 64, opacity: 0 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="fixed -translate-x-1/2 font-sans text-sm font-semibold text-[#C9A96A] tabular-nums"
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
                  scale: [0.6, 1, 0.45],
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
                className="fixed -ml-2.5 -mt-2.5 h-5 w-5 rounded-full bg-[#C9A96A] border border-[#F5F5F4]/40 flex items-center justify-center text-[9px] font-semibold text-[#0A0B0D]"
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
  const prefersReducedMotion = useReducedMotion();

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
        if (active) toast.error(getApiErrorMessage(err, 'Impossible de charger vos tâches.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isDemoMode]);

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

    const coins = Array.from({ length: 18 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 18 + (Math.random() * 0.3 - 0.15);
      const radius = 32 + Math.random() * 54;
      return {
        id: `${Date.now()}-${i}`,
        spreadX: Math.cos(angle) * radius,
        spreadY: Math.sin(angle) * radius - 20,
        delay: i * 0.016,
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
      toast.success(`+[Démo] ${formatFCFA(reward)} crédités`);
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

      toast.success(`+${formatFCFA(clickLog.amountEarned)} crédités`);
      refreshUser();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Validation impossible.'));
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
      <div className="sticky top-[56px] lg:top-0 z-20 -mx-4 px-4 py-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 bg-[#0A0B0D]/95 border-b border-[#22262C]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-display text-2xl sm:text-3xl font-normal text-[#F5F5F4]">
                Centre de validations
              </h1>
              <Badge tone={readyCount > 0 ? 'gain' : 'neutral'}>
                {readyCount} prête(s)
              </Badge>
            </div>
            <p className="mt-1 text-xs text-[#8A8F98]">
              6 validations par période de 24h • Intervalle de 4h entre deux validations
            </p>
          </div>

          {/* Target Sticky Balance */}
          <div
            ref={balanceTargetRef}
            className="self-start sm:self-auto rounded-[8px] border border-[#22262C] bg-[#111316] px-4 py-2.5"
          >
            <p className="text-[10px] uppercase tracking-wider text-[#8A8F98]">
              Solde disponible
            </p>
            <p className="mt-0.5 font-display text-lg text-[#C9A96A]">
              <AnimatedCounter value={displayedBalance} />
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`shrink-0 rounded-[8px] px-3.5 min-h-[36px] text-xs font-medium border transition-colors cursor-pointer ${
                filter === f.id
                  ? 'bg-[#C9A96A] text-[#0A0B0D] border-[#C9A96A]'
                  : 'bg-[#111316] text-[#8A8F98] border-[#22262C] hover:text-[#F5F5F4]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Rules Bar */}
      <Card elevated className="p-4 flex items-start gap-3 text-xs text-[#8A8F98]">
        <Info className="h-4 w-4 text-[#C9A96A] shrink-0 mt-0.5" />
        <p>
          Chaque validation verse exactement un sixième du gain journalier, avec ajustement au
          centime près lors de la sixième validation du cycle.
        </p>
      </Card>

      {/* Tasks List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      ) : filteredPacks.length === 0 ? (
        <EmptyState
          title={packs.length === 0 ? 'Aucun contrat actif' : 'Aucune tâche pour ce filtre'}
          description={
            packs.length === 0
              ? 'Souscrivez à une offre pour démarrer vos validations quotidiennes.'
              : 'Sélectionnez un autre filtre ci-dessus.'
          }
          action={
            packs.length === 0 ? (
              <Link to="/packs">
                <Button>
                  <Package className="h-4 w-4" />
                  Consulter les offres
                </Button>
              </Link>
            ) : null
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredPacks.map((item) => {
            const isClickingThis = clickingId === item.subscriptionId;

            return (
              <Card
                key={item.subscriptionId}
                className={`p-6 flex flex-col justify-between ${
                  item.isReady ? 'border-[#C9A96A]/45' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 border-b border-[#22262C] pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-display text-xl font-normal text-[#F5F5F4]">
                          {item.pack.name}
                        </h2>
                        {item.duplicateBadge && (
                          <Badge tone="accent">{item.duplicateBadge}</Badge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#8A8F98] tabular-nums">
                        Jour {item.currentDay}/{item.pack.durationDays} •{' '}
                        {formatFCFA(item.dailyReward)}/jour
                      </p>
                    </div>

                    {item.isCompleted ? (
                      <Badge tone="accent">Terminé</Badge>
                    ) : item.isReady ? (
                      <Badge tone="gain">Prêt</Badge>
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
                      <span className="text-[#8A8F98]">Validations du jour</span>
                      <span className="font-medium text-[#F5F5F4] tabular-nums">
                        {item.clicksToday} / {item.dailyClicksRequired}
                      </span>
                    </div>
                    <div className="grid grid-cols-6 gap-1.5">
                      {Array.from({ length: item.dailyClicksRequired }, (_, idx) => {
                        const completed = idx < item.clicksToday;
                        const isNextReady = item.isReady && idx === item.clicksToday;
                        return (
                          <div
                            key={idx}
                            className={`h-2 rounded-[3px] transition-colors ${
                              completed
                                ? 'bg-[#2FBF8F]'
                                : isNextReady
                                  ? 'bg-[#C9A96A]/45 border border-[#C9A96A]'
                                  : 'bg-[#16191D] border border-[#22262C]'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Global Progress */}
                  <div className="mt-5">
                    <div className="flex items-center justify-between text-xs text-[#8A8F98] tabular-nums mb-1.5">
                      <span>
                        Progression : {item.totalClicksCompleted}/{item.maxTotalClicks} clics
                      </span>
                      <span className="text-[#F5F5F4] font-medium">
                        {formatFCFA(item.totalEarnedSoFar)} / {formatFCFA(item.totalExpectedReturn)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#16191D]">
                      <div
                        className="h-full bg-[#C9A96A] transition-all duration-300"
                        style={{ width: `${Math.min(100, item.progressPercent)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Action */}
                <div className="mt-6 pt-4 border-t border-[#22262C]">
                  {item.isCompleted ? (
                    <div className="min-h-[44px] rounded-[8px] border border-[#22262C] bg-[#16191D] px-4 flex items-center justify-center gap-2 text-xs font-medium text-[#C9A96A]">
                      <Check className="h-4 w-4" />
                      Cycle de {item.pack.durationDays} jours achevé
                    </div>
                  ) : item.isReady ? (
                    <Button
                      size="lg"
                      loading={isClickingThis}
                      disabled={Boolean(clickingId)}
                      onClick={(e) => handleCollectClick(item, e)}
                      className="w-full"
                    >
                      {isClickingThis
                        ? 'Validation...'
                        : `Collecter +${formatFCFA(item.nextClickReward)}`}
                    </Button>
                  ) : (
                    <Button size="lg" variant="secondary" disabled className="w-full tabular-nums">
                      <Timer className="h-4 w-4 text-[#C9A96A]" />
                      Disponible dans {formatCountdown(item.liveSecondsRemaining)}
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
