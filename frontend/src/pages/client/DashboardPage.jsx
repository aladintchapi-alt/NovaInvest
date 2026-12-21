import { animate, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  Layers,
  Megaphone,
  Package,
  TrendingUp,
  Wallet,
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
  DEPOSIT: 'Souscription pack',
  TASK_REWARD: 'Gain validation',
  REFERRAL_BONUS: 'Prime parrainage',
  WITHDRAWAL: 'Retrait Mobile Money',
  ADMIN_ADJUSTMENT: 'Ajustement compte',
};

const TX_STATUS_META = {
  SUCCESS: { label: 'Validé', tone: 'gain' },
  PENDING: { label: 'En attente', tone: 'gold' },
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
      <Card className="p-8 text-center max-w-xl mx-auto my-8 border-[var(--brand-gold-border)]">
        <div className="mx-auto h-12 w-12 rounded-2xl bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] flex items-center justify-center">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-[var(--text-primary)]">
          Maintenance en cours
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {settings.announcementBanner ||
            'Une intervention de maintenance est en cours. Les services seront rétablis prochainement.'}
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Announcement Banner */}
      {settings?.announcementBanner && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] px-4 py-3 flex items-start gap-3 text-sm"
        >
          <span className="h-7 w-7 shrink-0 rounded-lg bg-amber-500/15 text-[var(--brand-gold)] flex items-center justify-center">
            <Megaphone className="h-4 w-4" />
          </span>
          <p className="text-[var(--text-primary)] font-medium leading-relaxed pt-0.5">
            {settings.announcementBanner}
          </p>
        </motion.div>
      )}

      {/* Hero Wallet Card */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="wallet-hero-card p-6 sm:p-8 relative overflow-hidden"
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="pointer-events-none absolute left-1/3 -bottom-16 h-48 w-48 rounded-full bg-blue-500/20 blur-3xl" />

        <div className="relative flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold text-emerald-200">
              <Wallet className="h-3.5 w-3.5" />
              Portefeuille {settings?.siteName || 'NovaInvest'}
            </p>
            <h1 className="mt-4 font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
              <AnimatedBalance value={user?.balance} />
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Bonjour <strong className="text-white font-semibold">@{user?.username}</strong> •
              Total déjà retiré :{' '}
              <span className="font-semibold text-emerald-300 tabular-nums">
                {formatFCFA(user?.totalWithdrawn)}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link to="/packs">
              <Button size="lg">
                Investir
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/withdrawals">
              <Button
                size="lg"
                className="!bg-white !text-slate-900 hover:!bg-slate-100 !border-transparent shadow-md"
              >
                Retirer
                <ArrowUpRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </motion.section>

      {/* Vibrant 3-KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
        >
          <Card interactive className="p-5 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[var(--text-secondary)]">Gains du jour</p>
              <p className="mt-1.5 font-display text-2xl font-bold text-[var(--gain)] tabular-nums">
                {formatFCFA(todayEarned)}
              </p>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">Validations enregistrées</p>
            </div>
            <div className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--gain-bg)] border border-[var(--gain-border)] text-[var(--gain)] flex items-center justify-center">
              <TrendingUp className="h-5 w-5" />
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
        >
          <Card interactive className="p-5 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[var(--text-secondary)]">Total cumulé</p>
              <p className="mt-1.5 font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                {formatFCFA(user?.totalEarned)}
              </p>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">Gains & parrainages</p>
            </div>
            <div className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--brand-gold-soft)] border border-[var(--brand-gold-border)] text-[var(--brand-gold)] flex items-center justify-center">
              <Coins className="h-5 w-5" />
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.15 }}
        >
          <Card interactive className="p-5 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[var(--text-secondary)]">Contrats actifs</p>
              <div className="mt-1.5 flex items-center gap-2.5">
                <span className="font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                  {activePacks.length}
                </span>
                {readyTasks.length > 0 && (
                  <Link to="/tasks">
                    <Badge tone="gain">{readyTasks.length} prêt(s)</Badge>
                  </Link>
                )}
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                {readyTasks.length > 0
                  ? 'Cliquez pour collecter vos gains'
                  : 'Suivi multi-packs simultané'}
              </p>
            </div>
            <div className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--brand-secondary-soft)] border border-blue-200/70 text-[var(--brand-secondary)] flex items-center justify-center">
              <Layers className="h-5 w-5" />
            </div>
          </Card>
        </motion.div>
      </section>

      {/* Friendly Onboarding Quick Start (when no active pack) */}
      {!loading && activePacks.length === 0 && (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Card className="p-6 border-[var(--gain-border)] bg-gradient-to-br from-[var(--bg-surface)] to-[var(--brand-primary-soft)]">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <Badge tone="gain">Démarrage rapide</Badge>
                <h2 className="mt-2 font-display text-xl font-bold text-[var(--text-primary)]">
                  Activez votre premier revenu quotidien en 3 étapes
                </h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Simple, transparent et accessible dès 3 000 FCFA via Orange Money ou MTN MoMo.
                </p>
              </div>
              <Link to="/packs" className="shrink-0">
                <Button>
                  Choisir mon premier pack
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                {
                  step: '1',
                  title: 'Choisissez un pack',
                  desc: 'Du Starter (3 000 F) au Diamond (30 000 F).',
                  icon: Package,
                },
                {
                  step: '2',
                  title: 'Validez 6 tâches / jour',
                  desc: 'Un clic toutes les 4h pour créditer vos gains.',
                  icon: CheckCircle2,
                },
                {
                  step: '3',
                  title: 'Retirez dès 1 000 FCFA',
                  desc: 'Virement rapide vers Orange Money ou MTN MoMo.',
                  icon: Wallet,
                },
              ].map(({ step, title, desc, icon: Icon }) => (
                <div
                  key={step}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex items-start gap-3"
                >
                  <div className="h-8 w-8 shrink-0 rounded-lg bg-[var(--brand-primary)] text-white font-display font-bold text-sm flex items-center justify-center">
                    {step}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                      <Icon className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                      {title}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </motion.section>
      )}

      {/* Active Contracts & Recent Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4 mb-5">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Contrats en cours
            </h2>
            <Link
              to="/tasks"
              className="text-xs font-semibold text-[var(--brand-primary)] hover:underline inline-flex items-center gap-1"
            >
              Ouvrir les tâches
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-22 w-full" />
              <Skeleton className="h-22 w-full" />
            </div>
          ) : activePacks.length === 0 ? (
            <EmptyState
              icon={<Package className="h-5 w-5" />}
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
                  className="block rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 hover:border-[var(--brand-primary)]/50 hover:bg-[var(--bg-elevated)] transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.pack.badgeColor || '#059669' }}
                      />
                      <span className="truncate text-sm font-bold text-[var(--text-primary)]">
                        {item.pack.name}
                      </span>
                    </div>
                    <Badge tone={item.canClick ? 'gain' : 'neutral'}>
                      {item.canClick
                        ? `Collecter +${formatFCFA(item.nextClickReward)}`
                        : 'En recharge'}
                    </Badge>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs text-[var(--text-secondary)] tabular-nums">
                    <span>
                      Aujourd’hui : {item.clicksToday}/{item.dailyClicksRequired}
                    </span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {formatFCFA(item.totalEarnedSoFar)} / {formatFCFA(item.totalExpectedReturn)}
                    </span>
                  </div>

                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
                      style={{ width: `${Math.min(100, item.progressPercent)}%` }}
                    />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4 mb-5">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Mouvements récents
            </h2>
            <span className="text-xs font-medium text-[var(--text-muted)]">Journal compte</span>
          </div>

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : transactions.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title="Aucun mouvement"
              description="Vos souscriptions, validations quotidiennes et retraits apparaîtront ici."
            />
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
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
                      <div
                        className={`h-9 w-9 shrink-0 rounded-xl border flex items-center justify-center ${
                          isNegative
                            ? 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                            : 'bg-[var(--gain-bg)] border-[var(--gain-border)] text-[var(--gain)]'
                        }`}
                      >
                        {isNegative ? (
                          <ArrowUpRight className="h-4 w-4" />
                        ) : (
                          <ArrowDownLeft className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                          {label}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {formatDateTime(tx.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className={`text-sm font-bold tabular-nums ${
                          isNegative ? 'text-[var(--text-primary)]' : 'text-[var(--gain)]'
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
