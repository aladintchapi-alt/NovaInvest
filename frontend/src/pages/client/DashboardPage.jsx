import { animate, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Megaphone,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import api from '../../api/axios.js';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { EmptyState, Skeleton } from '../../components/ui/Feedback.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { DEMO_SETTINGS, DEMO_TASK_PACKS, DEMO_TRANSACTIONS } from '../../utils/demoData.js';
import { formatDateTime, formatFCFA, getApiErrorMessage } from '../../utils/format.js';

function AnimatedBalance({ value }) {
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

const TX_TYPE_LABELS = {
  DEPOSIT: 'Souscription contrat',
  TASK_REWARD: 'Validation quotidienne',
  REFERRAL_BONUS: 'Prime de parrainage',
  WITHDRAWAL: 'Retrait Mobile Money',
  ADMIN_ADJUSTMENT: 'Ajustement administratif',
};

const TX_STATUS_META = {
  SUCCESS: { label: 'Validé', tone: 'gain' },
  PENDING: { label: 'En attente', tone: 'accent' },
  FAILED: { label: 'Échoué', tone: 'loss' },
  REJECTED: { label: 'Rejeté', tone: 'loss' },
};

export default function DashboardPage() {
  const { user, isAdmin, isDemoMode, refreshUser } = useAuth();
  const [loading, setLoading] = useState(() => !isDemoMode);
  const [settings, setSettings] = useState(() => (isDemoMode ? DEMO_SETTINGS : null));
  const [taskPacks, setTaskPacks] = useState(() => (isDemoMode ? DEMO_TASK_PACKS : []));
  const [todayEarned, setTodayEarned] = useState(() => (isDemoMode ? '125.00' : '0'));
  const [transactions, setTransactions] = useState(() => (isDemoMode ? DEMO_TRANSACTIONS : []));

  useEffect(() => {
    if (isDemoMode) return undefined;

    let active = true;

    async function fetchDashboard() {
      try {
        const [settingsRes, tasksRes, txRes] = await Promise.all([
          api.get('/settings/public'),
          api.get('/tasks/my-packs'),
          api.get('/transactions?limit=8'),
          refreshUser(),
        ]);

        if (!active) return;
        setSettings(settingsRes.data.data.settings);
        setTaskPacks(tasksRes.data.data.packs || []);
        setTodayEarned(txRes.data.data.todayEarned || '0');
        setTransactions(txRes.data.data.transactions || []);
      } catch (err) {
        if (active) {
          toast.error(getApiErrorMessage(err, 'Impossible de charger le tableau de bord.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchDashboard();
    return () => {
      active = false;
    };
  }, [isDemoMode, refreshUser]);

  const activePacks = taskPacks.filter((p) => p.status === 'ACTIVE');
  const readyTasks = activePacks.filter((p) => p.canClick);

  if (settings?.maintenanceMode && !isAdmin) {
    return (
      <Card className="p-8 text-center max-w-xl mx-auto my-8 border-[#C9A96A]/40">
        <AlertTriangle className="mx-auto h-7 w-7 text-[#C9A96A]" />
        <h1 className="mt-4 font-display text-2xl font-normal text-[#F5F5F4]">
          Maintenance en cours
        </h1>
        <p className="mt-2 text-sm text-[#8A8F98]">
          {settings.announcementBanner ||
            'Une intervention de maintenance est en cours. Les services seront rétablis prochainement.'}
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      {/* Announcement Banner */}
      {settings?.announcementBanner && (
        <div className="rounded-[12px] border border-[#C9A96A]/35 bg-[#111316] px-4 py-3 flex items-start gap-3 text-sm text-[#F5F5F4]">
          <Megaphone className="h-4 w-4 text-[#C9A96A] shrink-0 mt-1" />
          <p className="text-[#8A8F98]">{settings.announcementBanner}</p>
        </div>
      )}

      {/* Primary Portfolio Header */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        <Card className="p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-[#8A8F98]">
                Portefeuille principal • {settings?.siteName || 'NovaInvest'}
              </p>
              <h1 className="mt-2 font-display text-4xl sm:text-5xl font-normal text-[#F5F5F4]">
                <AnimatedBalance value={user?.balance} />
              </h1>
              <p className="mt-2 text-xs text-[#8A8F98]">
                Total retiré à ce jour :{' '}
                <span className="text-[#F5F5F4] tabular-nums">
                  {formatFCFA(user?.totalWithdrawn)}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link to="/packs">
                <Button>
                  Investir
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/withdrawals">
                <Button variant="secondary">
                  Retirer
                  <ArrowUpRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>

          {/* Sober 3-Column Metrics Strip */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 border-t border-[#22262C] pt-6 gap-6">
            <div>
              <p className="text-xs text-[#8A8F98]">Gains du jour</p>
              <p className="mt-1 font-display text-2xl text-[#2FBF8F] tabular-nums">
                {formatFCFA(todayEarned)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8A8F98]">Total cumulé</p>
              <p className="mt-1 font-display text-2xl text-[#F5F5F4] tabular-nums">
                {formatFCFA(user?.totalEarned)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#8A8F98]">Contrats actifs</p>
              <div className="mt-1 flex items-baseline gap-3">
                <span className="font-display text-2xl text-[#F5F5F4] tabular-nums">
                  {activePacks.length}
                </span>
                {readyTasks.length > 0 && (
                  <Link
                    to="/tasks"
                    className="text-xs font-medium text-[#C9A96A] hover:text-[#D8BA7E]"
                  >
                    {readyTasks.length} validation(s) disponible(s)
                  </Link>
                )}
              </div>
            </div>
          </div>
        </Card>
      </motion.section>

      {/* Two-Column Detail: Active Contracts & Recent Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between border-b border-[#22262C] pb-4 mb-5">
            <h2 className="font-display text-xl font-normal text-[#F5F5F4]">Contrats en cours</h2>
            <Link to="/tasks" className="text-xs font-medium text-[#C9A96A] hover:text-[#D8BA7E]">
              Ouvrir les tâches
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : activePacks.length === 0 ? (
            <EmptyState
              title="Aucun contrat actif"
              description="Souscrivez à un pack pour activer vos validations quotidiennes."
              action={
                <Link to="/packs">
                  <Button size="sm">Consulter les offres</Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {activePacks.slice(0, 4).map((item) => (
                <Link
                  key={item.subscriptionId}
                  to="/tasks"
                  className="block rounded-[10px] border border-[#22262C] bg-[#16191D] p-4 hover:border-[#30353D] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[#F5F5F4]">{item.pack.name}</span>
                    <Badge tone={item.canClick ? 'gain' : 'neutral'}>
                      {item.canClick
                        ? `Prêt (+${formatFCFA(item.nextClickReward)})`
                        : 'En attente'}
                    </Badge>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs text-[#8A8F98] tabular-nums">
                    <span>
                      Validations du jour : {item.clicksToday}/{item.dailyClicksRequired}
                    </span>
                    <span>
                      {formatFCFA(item.totalEarnedSoFar)} / {formatFCFA(item.totalExpectedReturn)}
                    </span>
                  </div>

                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#22262C]">
                    <div
                      className="h-full bg-[#C9A96A]"
                      style={{ width: `${Math.min(100, item.progressPercent)}%` }}
                    />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between border-b border-[#22262C] pb-4 mb-5">
            <h2 className="font-display text-xl font-normal text-[#F5F5F4]">
              Mouvements récents
            </h2>
            <span className="text-xs text-[#8A8F98]">Journal compte</span>
          </div>

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : transactions.length === 0 ? (
            <EmptyState
              title="Aucun mouvement"
              description="Vos dépôts, validations quotidiennes et retraits apparaîtront ici."
            />
          ) : (
            <div className="divide-y divide-[#22262C]">
              {transactions.map((tx) => {
                const label = TX_TYPE_LABELS[tx.type] || tx.type;
                const statusMeta = TX_STATUS_META[tx.status] || {
                  label: tx.status,
                  tone: 'neutral',
                };
                const isNegative =
                  tx.type === 'WITHDRAWAL' ||
                  tx.type === 'DEPOSIT' ||
                  (tx.type === 'ADMIN_ADJUSTMENT' && tx.metadata?.direction === 'DEBIT');

                return (
                  <div
                    key={tx.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-8 w-8 shrink-0 rounded-[8px] border border-[#22262C] bg-[#16191D] flex items-center justify-center text-[#8A8F98]">
                        {isNegative ? (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDownLeft className="h-3.5 w-3.5 text-[#2FBF8F]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm text-[#F5F5F4]">{label}</p>
                        <p className="text-[11px] text-[#8A8F98]">{formatDateTime(tx.createdAt)}</p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className={`text-sm font-medium tabular-nums ${
                          isNegative ? 'text-[#F5F5F4]' : 'text-[#2FBF8F]'
                        }`}
                      >
                        {isNegative ? '-' : '+'}
                        {formatFCFA(tx.amount)}
                      </p>
                      <Badge tone={statusMeta.tone} className="mt-1">
                        {statusMeta.label}
                      </Badge>
                    </div>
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
