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
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import WithdrawalServiceControl from '../../components/admin/WithdrawalServiceControl.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import ConfirmModal from '../../components/ui/ConfirmModal.jsx';
import { EmptyState, Skeleton } from '../../components/ui/Feedback.jsx';
import Input from '../../components/ui/Input.jsx';
import OperatorLogo from '../../components/ui/OperatorLogo.jsx';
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
  const [serviceStatus, setServiceStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const [approveTarget, setApproveTarget] = useState(null);
  const [approveNote, setApproveNote] = useState('');
  const [proofFile, setProofFile] = useState(null);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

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
      if (data.data.serviceStatus) setServiceStatus(data.data.serviceStatus);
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
        if (data.data.serviceStatus) setServiceStatus(data.data.serviceStatus);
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

  function handleResendWhatsApp(withdrawalId) {
    const w = withdrawals.find((item) => item.id === withdrawalId);
    setConfirmState({
      tone: 'info',
      title: 'Renvoyer l’alerte WhatsApp ?',
      description: 'Le récapitulatif de ce retrait sera retransmis à tous les numéros WhatsApp administrateurs configurés.',
      details: w
        ? [
            { label: 'Client', value: w.user?.username || '—' },
            { label: 'Montant', value: formatFCFA(w.amount) },
            { label: 'Bénéficiaire', value: `${w.recipientAccountName} (${w.recipientPhone})` },
          ]
        : [{ label: 'ID Demande', value: withdrawalId }],
      confirmLabel: 'Envoyer l’alerte',
      onConfirm: async () => {
        setConfirmLoading(true);
        setProcessingId(withdrawalId);
        try {
          const { data } = await api.post(`/admin/withdrawals/${withdrawalId}/resend-whatsapp`);
          const d = data.data;
          if (d.whatsappNotified) {
            toast.success(`Alerte WhatsApp envoyée (${d.notifiedCount}/${d.totalAdmins} admins).`);
          } else {
            toast.error('Envoi WhatsApp non abouti (vérifiez les identifiants Green-API).');
          }
          setConfirmState(null);
          await fetchWithdrawals();
        } catch (err) {
          toast.error(getApiErrorMessage(err, 'Erreur lors du renvoi WhatsApp.'));
        } finally {
          setProcessingId(null);
          setConfirmLoading(false);
        }
      },
    });
  }

  function handleExportCsv() {
    exportToCsv(
      `novainvest-retraits-${statusTab.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'ID',
        'Utilisateur',
        'Montant FCFA',
        'Operateur',
        'Numero Beneficiaire',
        'Nom Compte',
        'Statut',
        'Date',
        'Note',
      ],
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
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div>
          <Badge tone="blue">Règlements manuels</Badge>
          <h1 className="mt-2.5 font-display text-3xl font-bold text-[var(--text-primary)]">
            Gestion des Retraits
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Vérifiez les bénéficiaires Mobile Money, payez manuellement et joignez la preuve.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Rechercher @user, téléphone, nom..."
              className="w-full min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-10 pr-4 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand-secondary)] focus:outline-none"
            />
          </div>
          <Button variant="secondary" size="sm" onClick={handleExportCsv}>
            <Download className="h-3.5 w-3.5 text-[var(--brand-secondary)]" />
            CSV
          </Button>
        </div>
      </div>

      {/* Dedicated Withdrawal Service Control Module */}
      <WithdrawalServiceControl
        serviceStatus={serviceStatus}
        onUpdated={(next) => {
          if (next) setServiceStatus(next);
        }}
      />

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
            className={`shrink-0 rounded-full px-4 min-h-[38px] text-xs font-semibold border transition-all cursor-pointer ${
              statusTab === t.id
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

      {/* Withdrawals Cards */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      ) : withdrawals.length === 0 ? (
        <EmptyState
          icon={<Wallet className="h-5 w-5" />}
          title="Aucune demande"
          description="Aucune demande de retrait dans cet onglet."
        />
      ) : (
        <div className="space-y-4">
          {withdrawals.map((w) => (
            <Card key={w.id} className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <OperatorLogo operator={w.operator} size="sm" />
                    <span className="font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                      {formatFCFA(w.amount)}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                        w.operator === 'ORANGE_MONEY'
                          ? 'bg-orange-500/10 text-orange-600 border-orange-500/25'
                          : 'bg-yellow-500/10 text-yellow-700 border-yellow-500/30'
                      }`}
                    >
                      {w.operator === 'ORANGE_MONEY' ? 'OM • Orange Money' : 'MoMo • MTN'}
                    </span>
                    <Badge tone={w.whatsappNotified ? 'gain' : 'gold'}>
                      <MessageCircle className="h-3 w-3" />
                      WhatsApp : {w.whatsappNotified ? 'Envoyé' : 'Non notifié'}
                    </Badge>
                  </div>

                  <p className="text-xs text-[var(--text-secondary)]">
                    Compte :{' '}
                    <strong className="text-[var(--text-primary)]">@{w.user?.username}</strong> (
                    {w.user?.phone}) • Solde restant :{' '}
                    <strong className="text-[var(--gain)] tabular-nums">
                      {formatFCFA(w.user?.balance)}
                    </strong>
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    ID : <span className="font-mono">{w.id}</span> • {formatDateTime(w.createdAt)}
                  </p>
                </div>

                {/* Manual Payout Target Box */}
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 flex items-center justify-between gap-4 min-w-[260px]">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Bénéficiaire exact
                    </p>
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      {w.recipientAccountName}
                    </p>
                    <p className="text-sm font-mono font-bold text-[var(--gain)] tabular-nums">
                      {w.recipientPhone}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleCopyPhone(w.recipientPhone)}
                  >
                    <Copy className="h-3.5 w-3.5 text-[var(--brand-secondary)]" />
                    Copier
                  </Button>
                </div>
              </div>

              {(w.adminNote || w.proofImageUrl) && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-4 py-2.5 text-xs text-[var(--text-secondary)] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong className="text-[var(--text-primary)]">Note admin :</strong>{' '}
                    {w.adminNote || '—'}
                  </span>
                  {w.proofImageUrl && (
                    <a
                      href={w.proofImageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-[var(--brand-primary)] hover:underline"
                    >
                      Voir preuve Cloudinary
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
                {w.status === 'PENDING' && (
                  <>
                    <Button
                      size="sm"
                      variant="gain"
                      disabled={processingId === w.id}
                      onClick={() => {
                        setApproveTarget(w);
                        setApproveNote('');
                        setProofFile(null);
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approuver (Payé)
                    </Button>

                    <Button
                      size="sm"
                      variant="danger"
                      disabled={processingId === w.id}
                      onClick={() => {
                        setRejectTarget(w);
                        setRejectReason('');
                      }}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Rejeter (Rembourser)
                    </Button>
                  </>
                )}

                <Button
                  size="sm"
                  variant="secondary"
                  disabled={processingId === w.id}
                  onClick={() => handleResendWhatsApp(w.id)}
                >
                  <Send className="h-3.5 w-3.5 text-[var(--brand-gold)]" />
                  Renvoyer WhatsApp
                </Button>
              </div>
            </Card>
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

      {/* Approve Modal */}
      <AnimatePresence>
        {approveTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="w-full max-w-md"
            >
              <Card className="p-6 relative shadow-2xl">
                <button
                  type="button"
                  onClick={() => setApproveTarget(null)}
                  aria-label="Fermer"
                  className="absolute right-4 top-4 rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
                <Badge tone="gain">Approbation</Badge>
                <h3 className="mt-2 font-display text-xl font-bold text-[var(--text-primary)]">
                  Approuver ({formatFCFA(approveTarget.amount)})
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Bénéficiaire : {approveTarget.recipientAccountName} (
                  {approveTarget.recipientPhone})
                </p>

                <form onSubmit={handleApproveSubmit} className="mt-4 space-y-4">
                  <Input
                    id="appr-note"
                    label="Note admin (optionnel)"
                    type="text"
                    value={approveNote}
                    onChange={(e) => setApproveNote(e.target.value)}
                    placeholder="ex: Payé par OM ID #..."
                  />
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                      <ImagePlus className="h-3.5 w-3.5 text-[var(--gain)]" />
                      Capture preuve (Cloudinary, optionnel)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                      className="block w-full text-xs text-[var(--text-secondary)] file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--brand-primary)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white cursor-pointer"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="gain"
                    loading={Boolean(processingId)}
                    className="w-full"
                  >
                    Confirmer le paiement
                  </Button>
                </form>
              </Card>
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="w-full max-w-md"
            >
              <Card className="p-6 relative shadow-2xl">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  aria-label="Fermer"
                  className="absolute right-4 top-4 rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
                <Badge tone="loss">Rejet & Remboursement</Badge>
                <h3 className="mt-2 font-display text-xl font-bold text-[var(--text-primary)]">
                  Rejeter ({formatFCFA(rejectTarget.amount)})
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Le montant sera automatiquement recrédité sur le solde de @
                  {rejectTarget.user?.username}.
                </p>

                <form onSubmit={handleRejectSubmit} className="mt-4 space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="rej-reason"
                      className="block text-xs font-semibold text-[var(--text-primary)]"
                    >
                      Motif obligatoire du rejet
                    </label>
                    <textarea
                      id="rej-reason"
                      rows={3}
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="ex: Le nom du compte ne correspond pas au numéro Mobile Money."
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--loss)] focus:outline-none"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="danger"
                    loading={Boolean(processingId)}
                    className="w-full"
                  >
                    Confirmer le rejet & rembourser
                  </Button>
                </form>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
