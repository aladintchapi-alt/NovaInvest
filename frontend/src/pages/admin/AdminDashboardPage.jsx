import { ArrowRight } from 'lucide-react';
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
import { DEMO_ADMIN_DASHBOARD } from '../../utils/demoData.js';
import { formatDateTime, formatFCFA, getApiErrorMessage } from '../../utils/format.js';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-[8px] border border-[#22262C] bg-[#0A0B0D] px-3.5 py-2.5 text-xs">
      <p className="font-medium text-[#F5F5F4] mb-1.5">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="flex items-center justify-between gap-4 tabular-nums">
          <span style={{ color: entry.color }}>{entry.name}</span>
          <span className="font-medium text-[#F5F5F4]">
            {entry.dataKey === 'activeCount' ? `${entry.value} actifs` : formatFCFA(entry.value)}
          </span>
        </p>
      ))}
    </div>
  );
}

export default function AdminDashboardPage() {
  const { isDemoMode } = useAuth();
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

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#22262C] pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#C9A96A]">
            Supervision générale
          </p>
          <h1 className="mt-2 font-display text-3xl font-normal text-[#F5F5F4]">
            Tableau de bord exécutif
          </h1>
          <p className="mt-1.5 text-sm text-[#8A8F98]">
            Trésorerie, engagements clients, souscriptions actives et opérations en attente.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link to="/admin/packs">
            <Button size="sm">Créer / Gérer les packs</Button>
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
        <Card className="p-5">
          <p className="text-xs text-[#8A8F98]">Utilisateurs inscrits</p>
          <p className="mt-1.5 font-display text-2xl text-[#F5F5F4] tabular-nums">
            {kpis?.totalUsers ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-[#5C616A] tabular-nums">
            +{kpis?.newUsersToday ?? 0} aujourd’hui • {kpis?.blockedUsers ?? 0} bloqué(s)
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-[#8A8F98]">Investisseurs actifs</p>
          <p className="mt-1.5 font-display text-2xl text-[#2FBF8F] tabular-nums">
            {kpis?.activeSubscribers ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-[#5C616A] tabular-nums">
            {kpis?.activeSubscriptions ?? 0} contrat(s) actifs • {kpis?.pendingSubscriptions ?? 0}{' '}
            en attente
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-[#8A8F98]">Volume total investi</p>
          <p className="mt-1.5 font-display text-2xl text-[#C9A96A] tabular-nums">
            {formatFCFA(kpis?.totalInvested)}
          </p>
          <p className="mt-1 text-[11px] text-[#5C616A] tabular-nums">
            Flux net : {formatFCFA(kpis?.netCashflow)}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-[#8A8F98]">Soldes clients en circulation</p>
          <p className="mt-1.5 font-display text-2xl text-[#F5F5F4] tabular-nums">
            {formatFCFA(kpis?.totalUserBalances)}
          </p>
          <p className="mt-1 text-[11px] text-[#5C616A]">Passif cumulé retirable</p>
        </Card>

        <Card className="p-5 border-[#C9A96A]/35">
          <p className="text-xs text-[#8A8F98]">Retraits en attente</p>
          <p className="mt-1.5 font-display text-2xl text-[#F5F5F4] tabular-nums">
            {formatFCFA(kpis?.pendingWithdrawalsAmount)}
          </p>
          <p className="mt-1 text-[11px] text-[#C9A96A] tabular-nums">
            {kpis?.pendingWithdrawalsCount ?? 0} demande(s) à traiter
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-[#8A8F98]">Retraits payés</p>
          <p className="mt-1.5 font-display text-2xl text-[#2FBF8F] tabular-nums">
            {formatFCFA(kpis?.approvedWithdrawalsAmount)}
          </p>
          <p className="mt-1 text-[11px] text-[#5C616A] tabular-nums">
            {kpis?.approvedWithdrawalsCount ?? 0} règlement(s) approuvés
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-[#8A8F98]">Gains tâches versés</p>
          <p className="mt-1.5 font-display text-2xl text-[#F5F5F4] tabular-nums">
            {formatFCFA(kpis?.totalTaskRewards)}
          </p>
          <p className="mt-1 text-[11px] text-[#5C616A]">Crédits clics quotidiens</p>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-[#8A8F98]">Bonus parrainage</p>
          <p className="mt-1.5 font-display text-2xl text-[#F5F5F4] tabular-nums">
            {formatFCFA(kpis?.totalReferralBonuses)}
          </p>
          <p className="mt-1 text-[11px] text-[#5C616A]">Primes d’introduction versées</p>
        </Card>
      </section>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card className="xl:col-span-2 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#22262C] pb-4 mb-5">
            <div>
              <h2 className="font-display text-xl font-normal text-[#F5F5F4]">
                Flux sur 30 jours
              </h2>
              <p className="text-xs text-[#8A8F98]">Dépôts validés vs retraits payés</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#8A8F98]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#2FBF8F]" />
                Dépôts
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#C9A96A]" />
                Retraits
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="bankDeposits" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2FBF8F" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#2FBF8F" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="bankWithdrawals" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C9A96A" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#C9A96A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="2 4" stroke="#22262C" />
                <XAxis
                  dataKey="date"
                  stroke="#5C616A"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis stroke="#5C616A" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="deposits"
                  name="Dépôts"
                  stroke="#2FBF8F"
                  strokeWidth={1.75}
                  fill="url(#bankDeposits)"
                />
                <Area
                  type="monotone"
                  dataKey="withdrawals"
                  name="Retraits"
                  stroke="#C9A96A"
                  strokeWidth={1.75}
                  fill="url(#bankWithdrawals)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <div className="border-b border-[#22262C] pb-4 mb-5">
            <h2 className="font-display text-xl font-normal text-[#F5F5F4]">
              Volume par pack
            </h2>
            <p className="text-xs text-[#8A8F98]">Répartition du capital engagé</p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={packChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="2 4" stroke="#22262C" />
                <XAxis
                  dataKey="name"
                  stroke="#5C616A"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis stroke="#5C616A" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="volume" name="Volume" fill="#C9A96A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Action Queues: Pending Withdrawals & Pending Deposits */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-[#22262C] pb-4 mb-4">
              <h2 className="font-display text-xl font-normal text-[#F5F5F4]">
                5 derniers retraits en attente
              </h2>
              <Link
                to="/admin/withdrawals"
                className="text-xs font-medium text-[#C9A96A] hover:text-[#D8BA7E] inline-flex items-center gap-1"
              >
                Gérer
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {pendingWithdrawals.length === 0 ? (
              <EmptyState title="File vide" description="Aucun retrait en attente de traitement." />
            ) : (
              <div className="space-y-3">
                {pendingWithdrawals.map((w) => (
                  <Link
                    key={w.id}
                    to="/admin/withdrawals"
                    className="block rounded-[10px] border border-[#22262C] bg-[#16191D] p-3.5 hover:border-[#30353D] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-[#F5F5F4]">
                        @{w.user?.username}
                      </span>
                      <span className="font-medium text-sm text-[#C9A96A] tabular-nums">
                        {formatFCFA(w.amount)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#8A8F98]">
                      {w.operator === 'ORANGE_MONEY' ? 'Orange Money' : 'MTN MoMo'} •{' '}
                      <span className="tabular-nums">{w.recipientPhone}</span> (
                      {w.recipientAccountName})
                    </p>
                    <p className="mt-1 text-[11px] text-[#5C616A]">
                      {formatDateTime(w.createdAt)}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </Card>

        <Card className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-[#22262C] pb-4 mb-4">
              <h2 className="font-display text-xl font-normal text-[#F5F5F4]">
                Dépôts en attente de confirmation
              </h2>
              <Link
                to="/admin/transactions"
                className="text-xs font-medium text-[#C9A96A] hover:text-[#D8BA7E] inline-flex items-center gap-1"
              >
                Transactions
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {pendingDeposits.length === 0 ? (
              <EmptyState
                title="Aucun dépôt en attente"
                description="Tous les dépôts initiés ont été traités."
              />
            ) : (
              <div className="space-y-3">
                {pendingDeposits.map((tx) => (
                  <Link
                    key={tx.id}
                    to="/admin/transactions"
                    className="block rounded-[10px] border border-[#22262C] bg-[#16191D] p-3.5 hover:border-[#30353D] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-[#F5F5F4]">
                        @{tx.user?.username}
                      </span>
                      <Badge tone="accent" className="tabular-nums">
                        {formatFCFA(tx.amount)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#8A8F98] font-mono">
                      {tx.provider} • {tx.externalRef || tx.id}
                    </p>
                    <p className="mt-1 text-[11px] text-[#5C616A]">
                      {formatDateTime(tx.createdAt)}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
