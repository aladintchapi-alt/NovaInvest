import {
  Activity,
  ArrowRight,
  Banknote,
  Clock,
  Coins,
  Gift,
  Plus,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../../api/axios.js';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { EmptyState, Skeleton } from '../../components/ui/Feedback.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';
import { useTheme } from '../../hooks/useTheme.js';
import { DEMO_ADMIN_DASHBOARD } from '../../utils/demoData.js';
import { formatDateTime, formatFCFA, getApiErrorMessage } from '../../utils/format.js';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div
      className="rounded-xl border px-3.5 py-2.5 text-xs shadow-lg"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
        color: 'var(--text-primary)',
      }}
    >
      <p className="font-bold mb-1.5" style={{ color: 'var(--text-primary)' }}>
        {label}
      </p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="flex items-center justify-between gap-4 tabular-nums">
          <span className="font-medium" style={{ color: entry.color }}>
            {entry.name}
          </span>
          <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
            {entry.dataKey === 'activeCount' ? `${entry.value} actifs` : formatFCFA(entry.value)}
          </span>
        </p>
      ))}
    </div>
  );
}

export default function AdminDashboardPage() {
  const { isDemoMode } = useAuth();
  const { settings } = useSiteSettings();
  const { isDark } = useTheme();
  const isCustomAdmin = Boolean(settings?.customStyleAdmin);
  const [loading, setLoading] = useState(() => !isDemoMode);
  const [kpis, setKpis] = useState(() => (isDemoMode ? DEMO_ADMIN_DASHBOARD.kpis : null));
  const [series30d, setSeries30d] = useState(() =>
    isDemoMode ? DEMO_ADMIN_DASHBOARD.series30d : [],
  );
  const [packStats, setPackStats] = useState([]);
  const [pendingWithdrawals, setPendingWithdrawals] = useState(() =>
    isDemoMode ? DEMO_ADMIN_DASHBOARD.recentPendingWithdrawals : [],
  );
  const [pendingDeposits, setPendingDeposits] = useState([]);

  useEffect(() => {
    if (isDemoMode) return undefined;

    let active = true;

    api
      .get('/admin/dashboard')
      .then(({ data }) => {
        if (!active) return;
        setKpis(data.data.kpis);
        setSeries30d(data.data.series30d || []);
        setPackStats(data.data.packStats || []);
        setPendingWithdrawals(data.data.recentPendingWithdrawals || []);
        setPendingDeposits(data.data.recentPendingDeposits || []);
      })
      .catch((err) => {
        if (active) {
          toast.error(getApiErrorMessage(err, 'Impossible de charger le dashboard admin.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isDemoMode]);

  const chartData = useMemo(
    () =>
      series30d.map((item) => ({
        date: item.date.slice(5),
        deposits: Number(item.deposits || 0),
        withdrawals: Number(item.withdrawals || 0),
      })),
    [series30d],
  );

  const packChartData = useMemo(
    () =>
      packStats.map((p) => ({
        name: p.name.replace('Nova ', ''),
        volume: Number(p.volume || 0),
        activeCount: p.activeCount,
      })),
    [packStats],
  );

  const gridStroke = isDark ? '#1f2937' : '#e2e8f0';
  const axisStroke = isDark ? '#94a3b8' : '#64748b';
  const depositColor = isDark ? '#10b981' : '#059669';
  const withdrawalColor = isDark ? '#3b82f6' : '#2563eb';

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  const kpiCards = [
    {
      label: 'Utilisateurs inscrits',
      value: kpis?.totalUsers ?? 0,
      sub: `+${kpis?.newUsersToday ?? 0} aujourd’hui • ${kpis?.blockedUsers ?? 0} bloqué(s)`,
      icon: Users,
      customClass: 'admin-kpi-blue',
      tint: 'bg-[var(--brand-secondary-soft)] text-[var(--brand-secondary)]',
    },
    {
      label: 'Investisseurs actifs',
      value: kpis?.activeSubscribers ?? 0,
      sub: `${kpis?.activeSubscriptions ?? 0} actif(s) • ${kpis?.pendingSubscriptions ?? 0} en attente`,
      icon: UserCheck,
      customClass: 'admin-kpi-emerald',
      valueClass: 'text-[var(--gain)]',
      tint: 'bg-[var(--gain-bg)] border border-[var(--gain-border)] text-[var(--gain)]',
    },
    {
      label: 'Volume total investi',
      value: formatFCFA(kpis?.totalInvested),
      sub: `Flux net : ${formatFCFA(kpis?.netCashflow)}`,
      icon: TrendingUp,
      customClass: 'admin-kpi-amber',
      valueClass: 'text-[var(--brand-gold)]',
      tint: 'bg-[var(--brand-gold-soft)] border border-[var(--brand-gold-border)] text-[var(--brand-gold)]',
    },
    {
      label: 'Soldes en circulation',
      value: formatFCFA(kpis?.totalUserBalances),
      sub: 'Passif cumulé retirable',
      icon: Wallet,
      customClass: 'admin-kpi-indigo',
      tint: 'bg-indigo-500/12 text-indigo-600',
    },
    {
      label: 'Retraits en attente',
      value: formatFCFA(kpis?.pendingWithdrawalsAmount),
      sub: `${kpis?.pendingWithdrawalsCount ?? 0} demande(s) à traiter`,
      icon: Clock,
      customClass: 'admin-kpi-amber',
      borderClass: 'border-[var(--brand-gold-border)]',
      subClass: 'text-[var(--brand-gold)] font-semibold',
      tint: 'bg-[var(--brand-gold-soft)] border border-[var(--brand-gold-border)] text-[var(--brand-gold)]',
    },
    {
      label: 'Retraits payés',
      value: formatFCFA(kpis?.approvedWithdrawalsAmount),
      sub: `${kpis?.approvedWithdrawalsCount ?? 0} règlement(s) approuvés`,
      icon: Banknote,
      customClass: 'admin-kpi-emerald',
      valueClass: 'text-[var(--gain)]',
      tint: 'bg-[var(--gain-bg)] border border-[var(--gain-border)] text-[var(--gain)]',
    },
    {
      label: 'Gains tâches versés',
      value: formatFCFA(kpis?.totalTaskRewards),
      sub: 'Crédits clics quotidiens',
      icon: Activity,
      customClass: 'admin-kpi-sky',
      tint: 'bg-sky-500/12 text-sky-600',
    },
    {
      label: 'Bonus parrainage',
      value: formatFCFA(kpis?.totalReferralBonuses),
      sub: 'Primes d’introduction versées',
      icon: Gift,
      customClass: 'admin-kpi-violet',
      tint: 'bg-violet-500/12 text-violet-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div
        className={`flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 ${
          isCustomAdmin
            ? 'admin-header-custom rounded-2xl p-5 sm:p-6'
            : 'border-b border-[var(--border-subtle)] pb-6'
        }`}
      >
        <div>
          <Badge tone="blue">Supervision générale</Badge>
          <h1 className="mt-2.5 font-display text-3xl font-bold text-[var(--text-primary)]">
            Tableau de bord exécutif
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Trésorerie, engagements clients, souscriptions actives et opérations en attente.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link to="/admin/finance">
            <Button variant="gold" size="sm">
              Finances & Revenus
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
          <Link to="/admin/packs">
            <Button variant="blue" size="sm">
              <Plus className="h-4 w-4" />
              Créer / Gérer les packs
            </Button>
          </Link>
          <Link to="/admin/withdrawals">
            <Button size="sm" variant="secondary">
              File retraits ({kpis?.pendingWithdrawalsCount ?? 0})
            </Button>
          </Link>
        </div>
      </div>

      {/* 8 Executive KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map(
          ({ label, value, sub, icon: Icon, valueClass, subClass, borderClass, customClass, tint }) => (
            <Card
              key={label}
              interactive
              className={`p-5 flex items-start justify-between gap-3 ${
                isCustomAdmin ? customClass : ''
              } ${borderClass || ''}`}
            >
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">{label}</p>
              <p
                className={`mt-1.5 font-display text-2xl font-bold tabular-nums ${
                  valueClass || 'text-[var(--text-primary)]'
                }`}
              >
                {value}
              </p>
              <p className={`mt-1 text-[11px] tabular-nums ${subClass || 'text-[var(--text-muted)]'}`}>
                {sub}
              </p>
            </div>
            <div className={`h-10 w-10 shrink-0 rounded-xl flex items-center justify-center ${tint}`}>
              <Icon className="h-4.5 w-4.5" />
            </div>
            </Card>
          ),
        )}
      </section>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card className="xl:col-span-2 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4 mb-5">
            <div>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                Flux sur 30 jours
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">Dépôts validés vs retraits payés</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: depositColor }} />
                Dépôts
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: withdrawalColor }} />
                Retraits
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="novaDeposits" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={depositColor} stopOpacity={0.22} />
                    <stop offset="95%" stopColor={depositColor} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="novaWithdrawals" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={withdrawalColor} stopOpacity={0.22} />
                    <stop offset="95%" stopColor={withdrawalColor} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 4" stroke={gridStroke} />
                <XAxis
                  dataKey="date"
                  stroke={axisStroke}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis stroke={axisStroke} fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="deposits"
                  name="Dépôts"
                  stroke={depositColor}
                  strokeWidth={2.2}
                  fill="url(#novaDeposits)"
                />
                <Area
                  type="monotone"
                  dataKey="withdrawals"
                  name="Retraits"
                  stroke={withdrawalColor}
                  strokeWidth={2.2}
                  fill="url(#novaWithdrawals)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <div className="border-b border-[var(--border-subtle)] pb-4 mb-5">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Volume par pack
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">Répartition du capital engagé</p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={packChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 4" stroke={gridStroke} />
                <XAxis
                  dataKey="name"
                  stroke={axisStroke}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis stroke={axisStroke} fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar
                  dataKey="volume"
                  name="Volume"
                  fill={withdrawalColor}
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Action Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4 mb-4">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              5 derniers retraits en attente
            </h2>
            <Link
              to="/admin/withdrawals"
              className="text-xs font-semibold text-[var(--brand-secondary)] hover:underline inline-flex items-center gap-1"
            >
              Gérer
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {pendingWithdrawals.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title="File vide"
              description="Aucun retrait en attente de traitement."
            />
          ) : (
            <div className="space-y-3">
              {pendingWithdrawals.map((w) => (
                <Link
                  key={w.id}
                  to="/admin/withdrawals"
                  className="block rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5 hover:border-[var(--brand-secondary)]/50 hover:bg-[var(--bg-elevated)] transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--text-primary)]">
                      @{w.user?.username}
                    </span>
                    <Badge tone="gold" className="tabular-nums">
                      {formatFCFA(w.amount)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {w.operator === 'ORANGE_MONEY' ? 'Orange Money' : 'MTN MoMo'} •{' '}
                    <span className="tabular-nums font-medium">{w.recipientPhone}</span> (
                    {w.recipientAccountName})
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    {formatDateTime(w.createdAt)}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4 mb-4">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Dépôts en attente de confirmation
            </h2>
            <Link
              to="/admin/transactions"
              className="text-xs font-semibold text-[var(--brand-secondary)] hover:underline inline-flex items-center gap-1"
            >
              Transactions
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {pendingDeposits.length === 0 ? (
            <EmptyState
              icon={<Coins className="h-5 w-5" />}
              title="Aucun dépôt en attente"
              description="Tous les dépôts initiés ont été traités."
            />
          ) : (
            <div className="space-y-3">
              {pendingDeposits.map((tx) => (
                <Link
                  key={tx.id}
                  to="/admin/transactions"
                  className="block rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5 hover:border-[var(--brand-secondary)]/50 hover:bg-[var(--bg-elevated)] transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--text-primary)]">
                      @{tx.user?.username}
                    </span>
                    <Badge tone="blue" className="tabular-nums">
                      {formatFCFA(tx.amount)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)] font-mono">
                    {tx.provider} • {tx.externalRef || tx.id}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    {formatDateTime(tx.createdAt)}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
