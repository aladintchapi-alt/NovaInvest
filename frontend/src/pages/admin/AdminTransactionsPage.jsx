import { CheckCircle2, Download, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import { exportToCsv } from '../../utils/csv.js';
import { formatDateTime, formatFCFA, getApiErrorMessage } from '../../utils/format.js';

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [validatingId, setValidatingId] = useState(null);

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

  async function handleManualValidate(tx) {
    if (
      !window.confirm(
        `Valider manuellement le dépôt de ${formatFCFA(tx.amount)} pour @${tx.user?.username} ?`,
      )
    ) {
      return;
    }

    setValidatingId(tx.id);
    try {
      await api.post(`/admin/transactions/${tx.id}/validate-deposit`, {
        note: 'Validation manuelle depuis la console admin',
      });
      toast.success('Dépôt validé, pack activé et bonus parrainage traité !');
      await fetchTransactions();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Impossible de valider ce dépôt.'));
    } finally {
      setValidatingId(null);
    }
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
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Historique des Transactions
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Filtrez tous les flux financiers et validez manuellement les dépôts en attente.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Référence, @username, téléphone..."
            className="w-full rounded-xl border border-white/10 bg-slate-900/80 pl-10 pr-4 py-2.5 text-xs text-white focus:border-amber-400/50 focus:outline-none"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => {
            setPage(1);
            setTypeFilter(e.target.value);
          }}
          className="rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2.5 text-xs text-slate-200 focus:outline-none"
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
          className="rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2.5 text-xs text-slate-200 focus:outline-none"
        >
          <option value="">Tous les statuts</option>
          <option value="PENDING">PENDING</option>
          <option value="SUCCESS">SUCCESS</option>
          <option value="FAILED">FAILED</option>
          <option value="REJECTED">REJECTED</option>
        </select>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#22262C] bg-[#16191D] px-3 py-2.5 text-xs font-medium text-[#C9A96A] hover:border-[#C9A96A]/40 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      {/* Table */}
      <div className="bank-surface overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-slate-800/50 animate-pulse" />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">Aucune transaction trouvée.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-900/60">
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Utilisateur</th>
                  <th className="px-4 py-3 font-medium">Type / Provider</th>
                  <th className="px-4 py-3 font-medium">Montant</th>
                  <th className="px-4 py-3 font-medium">Statut</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm">
                {transactions.map((tx) => {
                  const canValidateDeposit = tx.type === 'DEPOSIT' && tx.status === 'PENDING';
                  return (
                    <tr key={tx.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">
                        {formatDateTime(tx.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-white">@{tx.user?.username}</p>
                        <p className="text-[11px] text-slate-400 font-mono">
                          {tx.externalRef || tx.user?.phone}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium text-slate-200">{tx.type}</p>
                        <p className="text-[11px] text-slate-400">{tx.provider}</p>
                      </td>
                      <td className="px-4 py-3 font-bold text-amber-300 tabular-nums whitespace-nowrap">
                        {formatFCFA(tx.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                            tx.status === 'SUCCESS'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              : tx.status === 'PENDING'
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                          }`}
                        >
                          {tx.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {canValidateDeposit ? (
                          <button
                            type="button"
                            disabled={validatingId === tx.id}
                            onClick={() => handleManualValidate(tx)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Valider dépôt
                          </button>
                        ) : (
                          <span className="text-xs text-slate-600">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-xl border border-white/10 px-3.5 py-2 text-xs text-slate-300 disabled:opacity-40 cursor-pointer"
          >
            Précédent
          </button>
          <span className="text-xs text-slate-400 tabular-nums">
            Page {pagination.page} / {pagination.totalPages} ({pagination.total})
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-xl border border-white/10 px-3.5 py-2 text-xs text-slate-300 disabled:opacity-40 cursor-pointer"
          >
            Suivant
          </button>
        </div>
      )}
    </div>
  );
}
