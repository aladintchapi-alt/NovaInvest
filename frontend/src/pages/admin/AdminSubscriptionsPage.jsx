import { CheckCircle2, Layers, RotateCcw, Search, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import ConfirmModal from '../../components/ui/ConfirmModal.jsx';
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
  PENDING_PAYMENT: 'gold',
  COMPLETED: 'blue',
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
  const [confirmState, setConfirmState] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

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

  function handleActivate(sub) {
    setConfirmState({
      tone: 'success',
      title: 'Activer manuellement ce contrat ?',
      description: 'Le pack deviendra actif immédiatement et le bonus parrainage éventuel sera traité.',
      details: [
        { label: 'Client', value: sub.user?.username || '—' },
        { label: 'Pack', value: sub.pack?.name || '—' },
        { label: 'Montant', value: formatFCFA(sub.investedAmount) },
      ],
      confirmLabel: 'Activer le contrat',
      onConfirm: async () => {
        setConfirmLoading(true);
        setBusyId(sub.id);
        try {
          await api.post(`/admin/subscriptions/${sub.id}/activate`);
          toast.success('Souscription activée.');
          setConfirmState(null);
          await reload();
        } catch (err) {
          toast.error(getApiErrorMessage(err, 'Activation impossible.'));
        } finally {
          setBusyId(null);
          setConfirmLoading(false);
        }
      },
    });
  }

  function handleResetCooldown(sub) {
    setConfirmState({
      tone: 'warning',
      title: 'Réinitialiser le délai de 4h ?',
      description: 'Le client pourra effectuer sa prochaine validation immédiatement sur ce contrat.',
      details: [
        { label: 'Client', value: sub.user?.username || '—' },
        { label: 'Pack', value: sub.pack?.name || '—' },
        { label: 'Progression', value: `${sub.totalClicksCompleted} / ${sub.maxTotalClicks} clics` },
      ],
      confirmLabel: 'Réinitialiser le délai',
      onConfirm: async () => {
        setConfirmLoading(true);
        setBusyId(sub.id);
        try {
          await api.patch(`/admin/subscriptions/${sub.id}/reset-cooldown`);
          toast.success('Délai 4h réinitialisé pour cette souscription.');
          setConfirmState(null);
          await reload();
        } catch (err) {
          toast.error(getApiErrorMessage(err, 'Action impossible.'));
        } finally {
          setBusyId(null);
          setConfirmLoading(false);
        }
      },
    });
  }

  function handleCancel(sub) {
    setConfirmState({
      tone: 'danger',
      title: 'Annuler cette souscription ?',
      description: 'Le contrat passera au statut CANCELLED et ne générera plus de validations.',
      details: [
        { label: 'Client', value: sub.user?.username || '—' },
        { label: 'Pack', value: sub.pack?.name || '—' },
        { label: 'Montant investi', value: formatFCFA(sub.investedAmount) },
      ],
      confirmLabel: 'Confirmer l’annulation',
      onConfirm: async () => {
        setConfirmLoading(true);
        setBusyId(sub.id);
        try {
          await api.patch(`/admin/subscriptions/${sub.id}/cancel`);
          toast.success('Souscription annulée.');
          setConfirmState(null);
          await reload();
        } catch (err) {
          toast.error(getApiErrorMessage(err, 'Annulation impossible.'));
        } finally {
          setBusyId(null);
          setConfirmLoading(false);
        }
      },
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div>
          <Badge tone="blue">Supervision contrats</Badge>
          <h1 className="mt-2.5 font-display text-3xl font-bold text-[var(--text-primary)]">
            Souscriptions clients
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Suivez l’avancement de chaque contrat, activez les dépôts en attente ou gérez le support.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="@username, téléphone ou pack..."
            className="w-full min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-10 pr-4 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand-secondary)] focus:outline-none"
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
            className={`shrink-0 rounded-full px-4 min-h-[38px] text-xs font-semibold border transition-all cursor-pointer ${
              statusFilter === t.id
                ? 'bg-[var(--brand-secondary)] text-white border-[var(--brand-secondary)] shadow-sm'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
        <span className="ml-auto text-xs font-semibold text-[var(--text-muted)] tabular-nums">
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
              icon={<Layers className="h-5 w-5" />}
              title="Aucune souscription"
              description="Aucune souscription ne correspond aux filtres sélectionnés."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Pack & Montant</th>
                  <th className="px-4 py-3">Avancement</th>
                  <th className="px-4 py-3">Dates</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                {subscriptions.map((s) => (
                  <tr key={s.id} className="hover:bg-[var(--bg-elevated)]/50 transition-colors">
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-[var(--text-primary)]">@{s.user?.username}</p>
                      <p className="text-xs text-[var(--text-muted)] tabular-nums">{s.user?.phone}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[var(--text-primary)]">{s.pack?.name}</p>
                      <p className="text-xs font-semibold text-[var(--brand-gold)] tabular-nums">
                        {formatFCFA(s.investedAmount)} ({formatFCFA(s.dailyReward)}/j)
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs tabular-nums">
                      <p className="font-semibold text-[var(--text-primary)]">
                        {s.totalClicksCompleted} / {s.maxTotalClicks} clics
                      </p>
                      <p className="font-semibold text-[var(--gain)]">
                        {formatFCFA(s.totalEarnedSoFar)} / {formatFCFA(s.totalExpectedReturn)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)] whitespace-nowrap">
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
                            className="rounded-lg border border-[var(--gain-border)] bg-[var(--gain-bg)] p-2 text-[var(--gain)] hover:brightness-95 cursor-pointer"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                        )}
                        {s.status === 'ACTIVE' && (
                          <button
                            type="button"
                            disabled={busyId === s.id}
                            onClick={() => handleResetCooldown(s)}
                            title="Réinitialiser cooldown 4h"
                            className="rounded-lg border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] p-2 text-[var(--brand-gold)] hover:brightness-95 cursor-pointer"
                          >
                            <RotateCcw className="h-4 w-4" />
                          </button>
                        )}
                        {(s.status === 'ACTIVE' || s.status === 'PENDING_PAYMENT') && (
                          <button
                            type="button"
                            disabled={busyId === s.id}
                            onClick={() => handleCancel(s)}
                            title="Annuler la souscription"
                            className="rounded-lg border border-[var(--loss-border)] bg-[var(--loss-bg)] p-2 text-[var(--loss)] hover:brightness-95 cursor-pointer"
                          >
                            <XCircle className="h-4 w-4" />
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
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
          >
            Précédent
          </button>
          <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
            Page {pagination.page} / {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
          >
            Suivant
          </button>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmState)}
        tone={confirmState?.tone}
        title={confirmState?.title}
        description={confirmState?.description}
        details={confirmState?.details}
        confirmLabel={confirmState?.confirmLabel}
        loading={confirmLoading}
        onConfirm={() => confirmState?.onConfirm?.()}
        onCancel={() => {
          if (!confirmLoading) setConfirmState(null);
        }}
      />
    </div>
  );
}
