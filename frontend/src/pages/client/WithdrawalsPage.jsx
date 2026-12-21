import {
  ArrowUpRight,
  Clock,
  ExternalLink,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { EmptyState, Skeleton } from '../../components/ui/Feedback.jsx';
import Input from '../../components/ui/Input.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { DEMO_WITHDRAWALS } from '../../utils/demoData.js';
import {
  formatDateTime,
  formatFCFA,
  getApiErrorMessage,
  isValidCameroonPhone,
  normalizeCameroonPhone,
} from '../../utils/format.js';

const WITHDRAWAL_STATUS_META = {
  PENDING: { label: 'En attente', tone: 'gold' },
  APPROVED: { label: 'Payé', tone: 'gain' },
  REJECTED: { label: 'Rejeté', tone: 'loss' },
};

export default function WithdrawalsPage() {
  const { user, isDemoMode, refreshUser } = useAuth();

  const [loading, setLoading] = useState(() => !isDemoMode);
  const [minWithdrawal, setMinWithdrawal] = useState(() =>
    isDemoMode ? DEMO_WITHDRAWALS.minWithdrawal : '1000',
  );
  const [maxPerDay, setMaxPerDay] = useState(() =>
    isDemoMode ? DEMO_WITHDRAWALS.maxWithdrawalsPerDay : 2,
  );
  const [usedToday, setUsedToday] = useState(() =>
    isDemoMode ? DEMO_WITHDRAWALS.withdrawalsUsedToday : 0,
  );
  const [remainingToday, setRemainingToday] = useState(() =>
    isDemoMode ? DEMO_WITHDRAWALS.withdrawalsRemainingToday : 2,
  );
  const [feePercent, setFeePercent] = useState(() =>
    isDemoMode ? DEMO_WITHDRAWALS.withdrawalFeePercent : '0',
  );
  const [withdrawals, setWithdrawals] = useState(() =>
    isDemoMode ? DEMO_WITHDRAWALS.withdrawals : [],
  );

  const [operator, setOperator] = useState('ORANGE_MONEY');
  const [amount, setAmount] = useState('');
  const [recipientPhone, setRecipientPhone] = useState(() => user?.phone || '');
  const [recipientAccountName, setRecipientAccountName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const applyWithdrawalState = useCallback((d) => {
    setMinWithdrawal(d.minWithdrawal || '1000');
    setMaxPerDay(d.maxWithdrawalsPerDay ?? 2);
    setUsedToday(d.withdrawalsUsedToday ?? 0);
    setRemainingToday(d.withdrawalsRemainingToday ?? 2);
    setFeePercent(d.withdrawalFeePercent || '0');
    setWithdrawals(d.withdrawals || []);
  }, []);

  const fetchWithdrawals = useCallback(async () => {
    try {
      const { data } = await api.get('/withdrawals');
      applyWithdrawalState(data.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Impossible de charger les retraits.'));
    } finally {
      setLoading(false);
    }
  }, [applyWithdrawalState]);

  useEffect(() => {
    if (isDemoMode) return undefined;

    let active = true;
    api
      .get('/withdrawals')
      .then(({ data }) => {
        if (active) applyWithdrawalState(data.data);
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
  }, [applyWithdrawalState, isDemoMode]);

  const availableBalance = Number(user?.balance || 0);
  const minAmountNum = Number(minWithdrawal || 1000);

  function setQuickPercent(ratio) {
    if (availableBalance <= 0) {
      setAmount('0');
      return;
    }
    setAmount(String(Math.floor(availableBalance * ratio)));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (isDemoMode) {
      toast.error('Démarrez le backend pour enregistrer une demande réelle.');
      return;
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount < minAmountNum) {
      toast.error(`Montant minimum : ${formatFCFA(minAmountNum)}.`);
      return;
    }
    if (numericAmount > availableBalance) {
      toast.error('Solde insuffisant.');
      return;
    }
    if (remainingToday <= 0) {
      toast.error(`Quota journalier atteint (${maxPerDay} retraits max/jour).`);
      return;
    }
    if (!isValidCameroonPhone(recipientPhone)) {
      toast.error('Numéro bénéficiaire camerounais invalide.');
      return;
    }
    if (recipientAccountName.trim().length < 2) {
      toast.error('Renseignez le nom complet exact du titulaire du compte.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/withdrawals/request', {
        amount: numericAmount,
        operator,
        recipientPhone: normalizeCameroonPhone(recipientPhone),
        recipientAccountName: recipientAccountName.trim(),
      });

      const created = data.data.withdrawal;
      toast.success(
        created.whatsappNotified
          ? 'Demande enregistrée et notification WhatsApp transmise.'
          : 'Demande de retrait enregistrée.',
      );

      setAmount('');
      setRecipientAccountName('');
      await Promise.all([refreshUser(), fetchWithdrawals()]);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Échec de la demande de retrait.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <Badge tone="blue">Règlements Mobile Money</Badge>
        <h1 className="mt-2.5 font-display text-3xl font-bold text-[var(--text-primary)]">
          Retraits
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          Débit immédiat à la demande. En cas de rejet administratif, le montant est
          automatiquement recrédité.
        </p>
      </div>

      {/* KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card interactive className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-secondary)]">Solde retirable</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
              {formatFCFA(availableBalance)}
            </p>
          </div>
          <div className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--gain-bg)] border border-[var(--gain-border)] text-[var(--gain)] flex items-center justify-center">
            <Wallet className="h-5 w-5" />
          </div>
        </Card>

        <Card interactive className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-secondary)]">Seuil minimum</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--brand-gold)] tabular-nums">
              {formatFCFA(minWithdrawal)}
            </p>
            {Number(feePercent) > 0 && (
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">Frais : {feePercent} %</p>
            )}
          </div>
          <div className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--brand-gold-soft)] border border-[var(--brand-gold-border)] text-[var(--brand-gold)] flex items-center justify-center">
            <ArrowUpRight className="h-5 w-5" />
          </div>
        </Card>

        <Card interactive className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-secondary)]">Quota journalier</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--brand-secondary)] tabular-nums">
              {usedToday} / {maxPerDay}
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
              {remainingToday} demande(s) restante(s) aujourd’hui
            </p>
          </div>
          <div className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--brand-secondary-soft)] text-[var(--brand-secondary)] flex items-center justify-center">
            <Clock className="h-5 w-5" />
          </div>
        </Card>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Form */}
        <Card className="lg:col-span-2 p-6">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-4">
            Nouvelle demande
          </h2>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <span className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
                Opérateur
              </span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setOperator('ORANGE_MONEY')}
                  className={`min-h-[48px] rounded-xl border-2 px-3 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    operator === 'ORANGE_MONEY'
                      ? 'border-[#F97316] bg-orange-500/10 text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#F97316]/50'
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-[#F97316]" />
                  Orange Money
                </button>
                <button
                  type="button"
                  onClick={() => setOperator('MTN_MOMO')}
                  className={`min-h-[48px] rounded-xl border-2 px-3 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    operator === 'MTN_MOMO'
                      ? 'border-[#EAB308] bg-yellow-500/10 text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#EAB308]/50'
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-[#EAB308]" />
                  MTN MoMo
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="w-amount"
                  className="text-xs font-semibold text-[var(--text-primary)]"
                >
                  Montant (FCFA)
                </label>
                <div className="flex items-center gap-1.5">
                  {[
                    { label: '25%', ratio: 0.25 },
                    { label: '50%', ratio: 0.5 },
                    { label: 'MAX', ratio: 1 },
                  ].map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => setQuickPercent(s.ratio)}
                      className="rounded-md border border-[var(--gain-border)] bg-[var(--gain-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--gain)] hover:brightness-95 cursor-pointer"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <Input
                id="w-amount"
                type="number"
                min={minAmountNum}
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={`Min. ${minAmountNum} FCFA`}
                className="tabular-nums"
              />
            </div>

            <Input
              id="w-phone"
              label="Numéro bénéficiaire (Cameroun)"
              type="tel"
              value={recipientPhone}
              onChange={(e) => setRecipientPhone(e.target.value)}
              placeholder="690 12 34 56"
              className="tabular-nums"
            />

            <Input
              id="w-name"
              label="Nom complet exact du titulaire"
              type="text"
              value={recipientAccountName}
              onChange={(e) => setRecipientAccountName(e.target.value)}
              placeholder="ex: Jean Paul Kamga"
            />

            <div className="rounded-xl border border-[var(--gain-border)] bg-[var(--gain-bg)] p-3 text-xs text-[var(--text-primary)] flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[var(--gain)] shrink-0 mt-0.5" />
              <span>
                Vérifiez l’orthographe exacte du nom enregistré sur votre compte Mobile Money.
              </span>
            </div>

            <Button
              type="submit"
              size="lg"
              loading={submitting}
              disabled={remainingToday <= 0}
              className="w-full"
            >
              {submitting ? 'Transmission...' : 'Soumettre la demande'}
            </Button>
          </form>
        </Card>

        {/* History */}
        <Card className="lg:col-span-3 p-6">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4 mb-5">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Historique
            </h2>
            <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
              {withdrawals.length} demande(s)
            </span>
          </div>

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-22 w-full" />
              <Skeleton className="h-22 w-full" />
            </div>
          ) : withdrawals.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title="Aucune demande de retrait"
              description="Vos demandes apparaîtront ici avec leur statut de traitement."
            />
          ) : (
            <div className="space-y-3">
              {withdrawals.map((w) => {
                const meta = WITHDRAWAL_STATUS_META[w.status] || WITHDRAWAL_STATUS_META.PENDING;

                return (
                  <div
                    key={w.id}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-xl font-bold text-[var(--text-primary)] tabular-nums">
                          {formatFCFA(w.amount)}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          <span
                            className={`inline-block h-2 w-2 rounded-full mr-1.5 ${
                              w.operator === 'ORANGE_MONEY' ? 'bg-[#F97316]' : 'bg-[#EAB308]'
                            }`}
                          />
                          {w.operator === 'ORANGE_MONEY' ? 'Orange Money' : 'MTN MoMo'} •{' '}
                          <span className="tabular-nums font-medium">{w.recipientPhone}</span> (
                          {w.recipientAccountName})
                        </p>
                      </div>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                      <span>{formatDateTime(w.createdAt)}</span>
                      <span>WhatsApp : {w.whatsappNotified ? 'Notifié' : 'En attente'}</span>
                    </div>

                    {w.status === 'REJECTED' && w.adminNote && (
                      <div className="rounded-xl border border-[var(--loss-border)] bg-[var(--loss-bg)] px-3.5 py-2.5 text-xs text-[var(--text-primary)]">
                        <strong className="text-[var(--loss)]">Motif :</strong> {w.adminNote} (solde
                        recrédité)
                      </div>
                    )}

                    {w.status === 'APPROVED' && (w.adminNote || w.proofImageUrl) && (
                      <div className="rounded-xl border border-[var(--gain-border)] bg-[var(--gain-bg)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] flex flex-wrap items-center justify-between gap-2">
                        <span>{w.adminNote || 'Paiement exécuté'}</span>
                        {w.proofImageUrl && (
                          <a
                            href={w.proofImageUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-[var(--brand-primary)] hover:underline"
                          >
                            Preuve de paiement
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    )}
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
