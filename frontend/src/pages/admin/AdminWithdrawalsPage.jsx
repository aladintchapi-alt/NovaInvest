import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  ImagePlus,
  MessageCircle,
  Search,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import { exportToCsv } from '../../utils/csv.js';
import { formatDateTime, formatFCFA, getApiErrorMessage } from '../../utils/format.js';

const TABS = [
  { id: 'PENDING', label: 'En attente' },
  { id: 'APPROVED', label: 'Approuvés' },
  { id: 'REJECTED', label: 'Rejetés' },
];

export default function AdminWithdrawalsPage() {
  const [statusTab, setStatusTab] = useState('PENDING');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);

  // Action modals
  const [approveTarget, setApproveTarget] = useState(null);
  const [approveNote, setApproveNote] = useState('');
  const [proofFile, setProofFile] = useState(null);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processingId, setProcessingId] = useState(null);

  const buildQueryParams = useCallback(() => {
    const params = new URLSearchParams({
      status: statusTab,
      page: String(page),
      limit: '15',
    });
    if (search.trim()) params.set('search', search.trim());
    return params.toString();
  }, [statusTab, page, search]);

  const fetchWithdrawals = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/withdrawals?${buildQueryParams()}`);
      setWithdrawals(data.data.withdrawals || []);
      setPagination(data.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Impossible de charger les retraits.'));
    } finally {
      setLoading(false);
    }
  }, [buildQueryParams]);

  useEffect(() => {
    let active = true;

    api
      .get(`/admin/withdrawals?${buildQueryParams()}`)
      .then(({ data }) => {
        if (!active) return;
        setWithdrawals(data.data.withdrawals || []);
        setPagination(data.data.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .catch((err) => {
        if (active) toast.error(getApiErrorMessage(err, 'Impossible de charger les retraits.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [buildQueryParams]);

  async function handleCopyPhone(phone) {
    try {
      await navigator.clipboard.writeText(phone);
      toast.success(`Numéro ${phone} copié !`);
    } catch {
      toast.error('Copie impossible.');
    }
  }

  async function handleApproveSubmit(e) {
    e.preventDefault();
    if (!approveTarget) return;

    setProcessingId(approveTarget.id);
    try {
      const fd = new FormData();
      if (approveNote.trim()) fd.append('adminNote', approveNote.trim());
      if (proofFile) fd.append('proof', proofFile);

      await api.patch(`/admin/withdrawals/${approveTarget.id}/approve`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Retrait approuvé et marqué comme payé.');
      setApproveTarget(null);
      setApproveNote('');
      setProofFile(null);
      await fetchWithdrawals();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Erreur lors de l'approbation."));
    } finally {
      setProcessingId(null);
    }
  }

  async function handleRejectSubmit(e) {
    e.preventDefault();
    if (!rejectTarget) return;
    if (rejectReason.trim().length < 3) {
      toast.error('Un motif de rejet (min 3 caractères) est obligatoire.');
      return;
    }

    setProcessingId(rejectTarget.id);
    try {
      await api.patch(`/admin/withdrawals/${rejectTarget.id}/reject`, {
        adminNote: rejectReason.trim(),
      });
      toast.success('Retrait rejeté et solde recrédité automatiquement.');
      setRejectTarget(null);
      setRejectReason('');
      await fetchWithdrawals();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Erreur lors du rejet.'));
    } finally {
      setProcessingId(null);
    }
  }

  async function handleResendWhatsApp(withdrawalId) {
    setProcessingId(withdrawalId);
    try {
      const { data } = await api.post(`/admin/withdrawals/${withdrawalId}/resend-whatsapp`);
      const d = data.data;
      if (d.whatsappNotified) {
        toast.success(`Alerte WhatsApp envoyée (${d.notifiedCount}/${d.totalAdmins} admins).`);
      } else {
        toast.error('Envoi WhatsApp non abouti (vérifiez les identifiants Green-API).');
      }
      await fetchWithdrawals();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Erreur lors du renvoi WhatsApp.'));
    } finally {
      setProcessingId(null);
    }
  }

  function handleExportCsv() {
    exportToCsv(
      `novainvest-retraits-${statusTab.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`,
      ['ID', 'Utilisateur', 'Montant FCFA', 'Operateur', 'Numero Beneficiaire', 'Nom Compte', 'Statut', 'Date', 'Note'],
      withdrawals.map((w) => [
        w.id,
        w.user?.username,
        w.amount,
        w.operator,
        w.recipientPhone,
        w.recipientAccountName,
        w.status,
        w.createdAt,
        w.adminNote || '',
      ]),
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Gestion des Retraits
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Vérifiez les bénéficiaires Mobile Money, payez manuellement et joignez la preuve.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Rechercher @user, téléphone, nom..."
              className="w-full rounded-xl border border-white/10 bg-slate-900/80 pl-10 pr-4 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#22262C] bg-[#16191D] px-3 py-2.5 text-xs font-medium text-[#C9A96A] hover:border-[#C9A96A]/40 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setStatusTab(t.id);
              setPage(1);
            }}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              statusTab === t.id
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'bg-slate-900/80 text-slate-400 border border-white/10 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
        <span className="ml-auto text-xs text-slate-400 tabular-nums">
          Total : {pagination.total}
        </span>
      </div>

      {/* Withdrawals Cards */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 rounded-3xl bg-slate-900/70 animate-pulse" />
          ))}
        </div>
      ) : withdrawals.length === 0 ? (
        <div className="bank-surface p-8 text-center text-sm text-[#8A8F98]">
          Aucune demande dans cet onglet.
        </div>
      ) : (
        <div className="space-y-4">
          {withdrawals.map((w) => (
            <article key={w.id} className="bank-surface p-5 sm:p-6 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-display text-xl font-bold text-amber-300 tabular-nums">
                      {formatFCFA(w.amount)}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        w.operator === 'ORANGE_MONEY'
                          ? 'bg-orange-500/15 text-orange-300 border border-orange-500/30'
                          : 'bg-yellow-400/15 text-yellow-300 border border-yellow-400/30'
                      }`}
                    >
                      {w.operator === 'ORANGE_MONEY' ? 'Orange Money' : 'MTN MoMo'}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-300">
                      <MessageCircle
                        className={`h-3 w-3 ${
                          w.whatsappNotified ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      />
                      WhatsApp : {w.whatsappNotified ? 'Envoyé' : 'Non notifié'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400">
                    Compte : <strong className="text-white">@{w.user?.username}</strong> (
                    {w.user?.phone}) • Solde restant :{' '}
                    <strong className="text-emerald-300 tabular-nums">
                      {formatFCFA(w.user?.balance)}
                    </strong>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    ID : <span className="font-mono">{w.id}</span> • {formatDateTime(w.createdAt)}
                  </p>
                </div>

                {/* Manual Payout Target Box */}
                <div className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 flex items-center justify-between gap-4 min-w-[260px]">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-400">
                      Bénéficiaire exact
                    </p>
                    <p className="text-sm font-bold text-white">{w.recipientAccountName}</p>
                    <p className="text-sm font-mono text-emerald-300 tabular-nums">
                      {w.recipientPhone}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyPhone(w.recipientPhone)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-slate-800 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copier
                  </button>
                </div>
              </div>

              {(w.adminNote || w.proofImageUrl) && (
                <div className="rounded-xl border border-white/10 bg-slate-900/60 px-4 py-2.5 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong>Note admin :</strong> {w.adminNote || '—'}
                  </span>
                  {w.proofImageUrl && (
                    <a
                      href={w.proofImageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-emerald-400 hover:underline"
                    >
                      Voir preuve Cloudinary
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/10">
                {w.status === 'PENDING' && (
                  <>
                    <button
                      type="button"
                      disabled={processingId === w.id}
                      onClick={() => {
                        setApproveTarget(w);
                        setApproveNote('');
                        setProofFile(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approuver (Payé)
                    </button>

                    <button
                      type="button"
                      disabled={processingId === w.id}
                      onClick={() => {
                        setRejectTarget(w);
                        setRejectReason('');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Rejeter (Rembourser)
                    </button>
                  </>
                )}

                <button
                  type="button"
                  disabled={processingId === w.id}
                  onClick={() => handleResendWhatsApp(w.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-amber-400/40 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5 text-amber-400" />
                  Renvoyer WhatsApp
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Pagination */}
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
            Page {pagination.page} / {pagination.totalPages}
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

      {/* Approve Modal */}
      <AnimatePresence>
        {approveTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="w-full max-w-md bank-surface p-6 relative"
            >
              <button
                type="button"
                onClick={() => setApproveTarget(null)}
                className="absolute right-4 top-4 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
              <h3 className="font-display text-lg font-bold text-white">
                Approuver le retrait ({formatFCFA(approveTarget.amount)})
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Bénéficiaire : {approveTarget.recipientAccountName} ({approveTarget.recipientPhone})
              </p>

              <form onSubmit={handleApproveSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    Note admin (optionnel)
                  </label>
                  <input
                    type="text"
                    value={approveNote}
                    onChange={(e) => setApproveNote(e.target.value)}
                    placeholder="ex: Payé par OM ID #..."
                    className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1 flex items-center gap-1.5">
                    <ImagePlus className="h-3.5 w-3.5 text-emerald-400" />
                    Capture preuve de paiement (Cloudinary, optionnel)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                    className="block w-full text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-500 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-950 cursor-pointer"
                  />
                </div>
                <button
                  type="submit"
                  disabled={Boolean(processingId)}
                  className="w-full rounded-xl bg-emerald-500 py-3 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                >
                  {processingId ? 'Validation...' : 'Confirmer le paiement'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reject Modal */}
      <AnimatePresence>
        {rejectTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="w-full max-w-md bank-surface p-6 relative"
            >
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="absolute right-4 top-4 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
              <h3 className="font-display text-lg font-bold text-white">
                Rejeter et rembourser ({formatFCFA(rejectTarget.amount)})
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Le montant sera automatiquement recrédité sur le solde de @{rejectTarget.user?.username}.
              </p>

              <form onSubmit={handleRejectSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    Motif obligatoire du rejet
                  </label>
                  <textarea
                    rows={3}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="ex: Le nom du compte ne correspond pas au numéro Mobile Money."
                    className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={Boolean(processingId)}
                  className="w-full rounded-xl bg-rose-500 py-3 text-xs font-bold text-white hover:bg-rose-400 cursor-pointer"
                >
                  {processingId ? 'Traitement...' : 'Confirmer le rejet & rembourser'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
