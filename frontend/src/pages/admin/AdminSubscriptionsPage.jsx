import { CheckCircle2, RotateCcw, Search, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import { EmptyState, Skeleton } from '../../components/ui/Feedback.jsx';
import { formatDateTime, formatFCFA, getApiErrorMessage } from '../../utils/format.js';

const STATUS_TABS = [
  { id: '', label: 'Toutes' },
  { id: 'ACTIVE', label: 'Actives' },
  { id: 'PENDING_PAYMENT', label: 'En attente paiement' },
  { id: 'COMPLETED', label: 'Terminées' },
  { id: 'CANCELLED', label: 'Annulées' },
];

const STATUS_TONES = {
  ACTIVE: 'gain',
  PENDING_PAYMENT: 'accent',
  COMPLETED: 'neutral',
  CANCELLED: 'loss',
};

export default function AdminSubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const buildQuery = useCallback(() => {
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (statusFilter) params.set('status', statusFilter);
    if (search.trim()) params.set('search', search.trim());
    return params.toString();
  }, [page, statusFilter, search]);

  const reload = useCallback(async () => {
    try {
      const { data } = await api.get(`/admin/subscriptions?${buildQuery()}`);
      setSubscriptions(data.data.subscriptions || []);
      setPagination(data.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Impossible de charger les souscriptions.'));
    } finally {
      setLoading(false);
    }
  }, [buildQuery]);

  useEffect(() => {
    let active = true;
    api
      .get(`/admin/subscriptions?${buildQuery()}`)
      .then(({ data }) => {
        if (!active) return;
        setSubscriptions(data.data.subscriptions || []);
        setPagination(data.data.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .catch((err) => {
        if (active) toast.error(getApiErrorMessage(err, 'Impossible de charger les souscriptions.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [buildQuery]);

  async function handleActivate(sub) {
    if (!window.confirm(`Activer manuellement ${sub.pack?.name} pour @${sub.user?.username} ?`)) {
      return;
    }
    setBusyId(sub.id);
    try {
      await api.post(`/admin/subscriptions/${sub.id}/activate`);
      toast.success('Souscription activée.');
      await reload();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Activation impossible.'));
    } finally {
      setBusyId(null);
    }
  }

  async function handleResetCooldown(sub) {
    setBusyId(sub.id);
    try {
      await api.patch(`/admin/subscriptions/${sub.id}/reset-cooldown`);
      toast.success('Délai 4h réinitialisé pour cette souscription.');
      await reload();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Action impossible.'));
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancel(sub) {
    if (!window.confirm(`Annuler la souscription ${sub.pack?.name} de @${sub.user?.username} ?`)) {
      return;
    }
    setBusyId(sub.id);
    try {
      await api.patch(`/admin/subscriptions/${sub.id}/cancel`);
      toast.success('Souscription annulée.');
      await reload();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Annulation impossible.'));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#22262C] pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#C9A96A]">Supervision contrats</p>
          <h1 className="mt-2 font-display text-3xl font-normal text-[#F5F5F4]">
            Souscriptions clients
          </h1>
          <p className="mt-1 text-sm text-[#8A8F98]">
            Suivez l’avancement de chaque contrat, activez les dépôts en attente ou gérez le support.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5C616A]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="@username, téléphone ou pack..."
            className="w-full min-h-[42px] rounded-[8px] border border-[#22262C] bg-[#111316] pl-10 pr-4 text-xs text-[#F5F5F4] focus:border-[#C9A96A] focus:outline-none"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {STATUS_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setStatusFilter(t.id);
              setPage(1);
            }}
            className={`shrink-0 rounded-[8px] px-3.5 min-h-[38px] text-xs font-medium border transition-colors cursor-pointer ${
              statusFilter === t.id
                ? 'bg-[#C9A96A] text-[#0A0B0D] border-[#C9A96A]'
                : 'bg-[#111316] text-[#8A8F98] border-[#22262C] hover:text-[#F5F5F4]'
            }`}
          >
            {t.label}
          </button>
        ))}
        <span className="ml-auto text-xs text-[#8A8F98] tabular-nums">
          Total : {pagination.total}
        </span>
      </div>

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : subscriptions.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Aucune souscription"
              description="Aucune souscription ne correspond aux filtres sélectionnés."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#22262C] bg-[#16191D] text-[11px] uppercase tracking-wider text-[#8A8F98]">
                  <th className="px-4 py-3 font-medium">Client</th>
                  <th className="px-4 py-3 font-medium">Pack & Montant</th>
                  <th className="px-4 py-3 font-medium">Avancement</th>
                  <th className="px-4 py-3 font-medium">Dates</th>
                  <th className="px-4 py-3 font-medium">Statut</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#22262C] text-sm">
                {subscriptions.map((s) => (
                  <tr key={s.id} className="hover:bg-[#16191D]/60">
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#F5F5F4]">@{s.user?.username}</p>
                      <p className="text-xs text-[#8A8F98] tabular-nums">{s.user?.phone}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#F5F5F4]">{s.pack?.name}</p>
                      <p className="text-xs text-[#C9A96A] tabular-nums">
                        {formatFCFA(s.investedAmount)} ({formatFCFA(s.dailyReward)}/j)
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs tabular-nums">
                      <p className="text-[#F5F5F4]">
                        {s.totalClicksCompleted} / {s.maxTotalClicks} clics
                      </p>
                      <p className="text-[#2FBF8F]">
                        {formatFCFA(s.totalEarnedSoFar)} / {formatFCFA(s.totalExpectedReturn)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#8A8F98] whitespace-nowrap">
                      <p>Créée : {formatDateTime(s.createdAt)}</p>
                      {s.endDate && <p>Fin : {formatDateTime(s.endDate)}</p>}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={STATUS_TONES[s.status] || 'neutral'}>{s.status}</Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {s.status === 'PENDING_PAYMENT' && (
                          <button
                            type="button"
                            disabled={busyId === s.id}
                            onClick={() => handleActivate(s)}
                            title="Activer manuellement"
                            className="rounded-[8px] border border-[#2FBF8F]/40 bg-[#2FBF8F]/10 p-2 text-[#2FBF8F] hover:bg-[#2FBF8F]/20 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {s.status === 'ACTIVE' && (
                          <button
                            type="button"
                            disabled={busyId === s.id}
                            onClick={() => handleResetCooldown(s)}
                            title="Réinitialiser cooldown 4h"
                            className="rounded-[8px] border border-[#C9A96A]/40 bg-[#C9A96A]/10 p-2 text-[#C9A96A] hover:bg-[#C9A96A]/20 cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {(s.status === 'ACTIVE' || s.status === 'PENDING_PAYMENT') && (
                          <button
                            type="button"
                            disabled={busyId === s.id}
                            onClick={() => handleCancel(s)}
                            title="Annuler la souscription"
                            className="rounded-[8px] border border-[#D9534F]/40 bg-[#D9534F]/10 p-2 text-[#D9534F] hover:bg-[#D9534F]/20 cursor-pointer"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-[8px] border border-[#22262C] px-3.5 py-2 text-xs text-[#8A8F98] disabled:opacity-40 cursor-pointer"
          >
            Précédent
          </button>
          <span className="text-xs text-[#8A8F98] tabular-nums">
            Page {pagination.page} / {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-[8px] border border-[#22262C] px-3.5 py-2 text-xs text-[#8A8F98] disabled:opacity-40 cursor-pointer"
          >
            Suivant
          </button>
        </div>
      )}
    </div>
  );
}
