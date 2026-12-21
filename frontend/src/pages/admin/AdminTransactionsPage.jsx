import { CheckCircle2, Download, Receipt, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import ConfirmModal from '../../components/ui/ConfirmModal.jsx';
import { EmptyState, Skeleton } from '../../components/ui/Feedback.jsx';
import { exportToCsv } from '../../utils/csv.js';
import { formatDateTime, formatFCFA, getApiErrorMessage } from '../../utils/format.js';

const TX_STATUS_TONES = {
  SUCCESS: 'gain',
  PENDING: 'gold',
  FAILED: 'loss',
  REJECTED: 'loss',
};

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [validatingId, setValidatingId] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const buildTxQuery = useCallback(() => {
    const params = new URLSearchParams({
      page: String(page),
      limit: '20',
    });
    if (typeFilter) params.set('type', typeFilter);
    if (statusFilter) params.set('status', statusFilter);
    if (search.trim()) params.set('search', search.trim());
    return params.toString();
  }, [page, typeFilter, statusFilter, search]);

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/transactions?${buildTxQuery()}`);
      setTransactions(data.data.transactions || []);
      setPagination(data.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Impossible de charger les transactions.'));
    } finally {
      setLoading(false);
    }
  }, [buildTxQuery]);

  useEffect(() => {
    let active = true;

    api
      .get(`/admin/transactions?${buildTxQuery()}`)
      .then(({ data }) => {
        if (!active) return;
        setTransactions(data.data.transactions || []);
        setPagination(data.data.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .catch((err) => {
        if (active) toast.error(getApiErrorMessage(err, 'Impossible de charger les transactions.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [buildTxQuery]);

  function handleManualValidate(tx) {
    setConfirmState({
      tone: 'success',
      title: 'Valider manuellement ce dépôt ?',
      description: 'Le dépôt sera marqué SUCCESS, le pack associé sera activé et le bonus parrainage éventuel crédité.',
      details: [
        { label: 'Client', value: tx.user?.username || '—' },
        { label: 'Montant', value: formatFCFA(tx.amount) },
        { label: 'Fournisseur', value: tx.provider || '—' },
        { label: 'Référence', value: tx.externalRef || tx.id },
      ],
      confirmLabel: 'Valider le dépôt',
      onConfirm: async () => {
        setConfirmLoading(true);
        setValidatingId(tx.id);
        try {
          await api.post(`/admin/transactions/${tx.id}/validate-deposit`, {
            note: 'Validation manuelle depuis la console admin',
          });
          toast.success('Dépôt validé, pack activé et bonus parrainage traité !');
          setConfirmState(null);
          await fetchTransactions();
        } catch (err) {
          toast.error(getApiErrorMessage(err, 'Impossible de valider ce dépôt.'));
        } finally {
          setValidatingId(null);
          setConfirmLoading(false);
        }
      },
    });
  }

  function handleExportCsv() {
    exportToCsv(
      `novainvest-transactions-${new Date().toISOString().slice(0, 10)}.csv`,
      ['ID', 'Date', 'Utilisateur', 'Type', 'Provider', 'Montant FCFA', 'Statut', 'Ref'],
      transactions.map((tx) => [
        tx.id,
        tx.createdAt,
        tx.user?.username,
        tx.type,
        tx.provider,
        tx.amount,
        tx.status,
        tx.externalRef || '',
      ]),
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <Badge tone="blue">Journal financier</Badge>
        <h1 className="mt-2.5 font-display text-3xl font-bold text-[var(--text-primary)]">
          Historique des Transactions
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Filtrez tous les flux financiers et validez manuellement les dépôts en attente.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Référence, @username, téléphone..."
            className="w-full min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-10 pr-4 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand-secondary)] focus:outline-none"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => {
            setPage(1);
            setTypeFilter(e.target.value);
          }}
          className="min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] focus:outline-none"
        >
          <option value="">Tous les types</option>
          <option value="DEPOSIT">DEPOSIT</option>
          <option value="TASK_REWARD">TASK_REWARD</option>
          <option value="REFERRAL_BONUS">REFERRAL_BONUS</option>
          <option value="WITHDRAWAL">WITHDRAWAL</option>
          <option value="ADMIN_ADJUSTMENT">ADMIN_ADJUSTMENT</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          className="min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] focus:outline-none"
        >
          <option value="">Tous les statuts</option>
          <option value="PENDING">PENDING</option>
          <option value="SUCCESS">SUCCESS</option>
          <option value="FAILED">FAILED</option>
          <option value="REJECTED">REJECTED</option>
        </select>

        <Button variant="secondary" size="sm" onClick={handleExportCsv}>
          <Download className="h-3.5 w-3.5 text-[var(--brand-secondary)]" />
          Export CSV
        </Button>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Receipt className="h-5 w-5" />}
              title="Aucune transaction"
              description="Aucune opération ne correspond aux filtres sélectionnés."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Utilisateur</th>
                  <th className="px-4 py-3">Type / Provider</th>
                  <th className="px-4 py-3">Montant</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                {transactions.map((tx) => {
                  const canValidateDeposit = tx.type === 'DEPOSIT' && tx.status === 'PENDING';
                  return (
                    <tr key={tx.id} className="hover:bg-[var(--bg-elevated)]/50 transition-colors">
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                        {formatDateTime(tx.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-[var(--text-primary)]">@{tx.user?.username}</p>
                        <p className="text-[11px] text-[var(--text-muted)] font-mono">
                          {tx.externalRef || tx.user?.phone}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-semibold text-[var(--text-primary)]">{tx.type}</p>
                        <p className="text-[11px] text-[var(--text-muted)]">{tx.provider}</p>
                      </td>
                      <td className="px-4 py-3 font-bold text-[var(--brand-gold)] tabular-nums whitespace-nowrap">
                        {formatFCFA(tx.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={TX_STATUS_TONES[tx.status] || 'neutral'}>{tx.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {canValidateDeposit ? (
                          <Button
                            size="sm"
                            variant="gain"
                            disabled={validatingId === tx.id}
                            onClick={() => handleManualValidate(tx)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Valider dépôt
                          </Button>
                        ) : (
                          <span className="text-xs text-[var(--text-muted)]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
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
            Page {pagination.page} / {pagination.totalPages} ({pagination.total})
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
