import { ExternalLink, ShieldCheck } from 'lucide-react';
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
  PENDING: { label: 'En attente', tone: 'accent' },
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
    <div className="space-y-8">
      <div className="border-b border-[#22262C] pb-6">
        <p className="text-xs uppercase tracking-[0.14em] text-[#C9A96A]">
          Règlements Mobile Money
        </p>
        <h1 className="mt-2 font-display text-3xl font-normal text-[#F5F5F4]">Retraits</h1>
        <p className="mt-1.5 text-sm text-[#8A8F98]">
          Débit immédiat à la demande. En cas de rejet administratif, le montant est recrédité.
        </p>
      </div>

      {/* KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <p className="text-xs text-[#8A8F98]">Solde retirable</p>
          <p className="mt-1.5 font-display text-2xl text-[#F5F5F4] tabular-nums">
            {formatFCFA(availableBalance)}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-[#8A8F98]">Seuil minimum</p>
          <p className="mt-1.5 font-display text-2xl text-[#C9A96A] tabular-nums">
            {formatFCFA(minWithdrawal)}
          </p>
          {Number(feePercent) > 0 && (
            <p className="mt-1 text-[11px] text-[#8A8F98]">Frais : {feePercent} %</p>
          )}
        </Card>

        <Card className="p-5">
          <p className="text-xs text-[#8A8F98]">Quota journalier</p>
          <p className="mt-1.5 font-display text-2xl text-[#2FBF8F] tabular-nums">
            {usedToday} / {maxPerDay}
          </p>
          <p className="mt-1 text-[11px] text-[#5C616A]">
            {remainingToday} demande(s) restante(s) aujourd’hui
          </p>
        </Card>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Form */}
        <Card className="lg:col-span-2 p-6">
          <h2 className="font-display text-xl font-normal text-[#F5F5F4] border-b border-[#22262C] pb-4">
            Nouvelle demande
          </h2>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <span className="block text-xs font-medium text-[#8A8F98] mb-2">Opérateur</span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setOperator('ORANGE_MONEY')}
                  className={`min-h-[44px] rounded-[8px] border px-3 text-xs font-medium transition-colors cursor-pointer ${
                    operator === 'ORANGE_MONEY'
                      ? 'border-[#C9A96A] bg-[#16191D] text-[#F5F5F4]'
                      : 'border-[#22262C] bg-[#0A0B0D] text-[#8A8F98] hover:border-[#30353D]'
                  }`}
                >
                  Orange Money
                </button>
                <button
                  type="button"
                  onClick={() => setOperator('MTN_MOMO')}
                  className={`min-h-[44px] rounded-[8px] border px-3 text-xs font-medium transition-colors cursor-pointer ${
                    operator === 'MTN_MOMO'
                      ? 'border-[#C9A96A] bg-[#16191D] text-[#F5F5F4]'
                      : 'border-[#22262C] bg-[#0A0B0D] text-[#8A8F98] hover:border-[#30353D]'
                  }`}
                >
                  MTN MoMo
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="w-amount" className="text-xs font-medium text-[#8A8F98]">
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
                      className="rounded-[6px] border border-[#22262C] bg-[#16191D] px-2 py-0.5 text-[10px] font-medium text-[#C9A96A] hover:border-[#C9A96A]/50 cursor-pointer"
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

            <div className="rounded-[8px] border border-[#22262C] bg-[#16191D] p-3 text-[11px] text-[#8A8F98] flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-[#2FBF8F] shrink-0 mt-0.5" />
              <span>
                Vérifiez l’orthographe du nom enregistré sur le compte Mobile Money avant envoi.
              </span>
            </div>

            <Button
              type="submit"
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
          <div className="flex items-center justify-between border-b border-[#22262C] pb-4 mb-5">
            <h2 className="font-display text-xl font-normal text-[#F5F5F4]">Historique</h2>
            <span className="text-xs text-[#8A8F98] tabular-nums">
              {withdrawals.length} demande(s)
            </span>
          </div>

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : withdrawals.length === 0 ? (
            <EmptyState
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
                    className="rounded-[10px] border border-[#22262C] bg-[#16191D] p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-lg text-[#F5F5F4] tabular-nums">
                          {formatFCFA(w.amount)}
                        </p>
                        <p className="text-xs text-[#8A8F98]">
                          {w.operator === 'ORANGE_MONEY' ? 'Orange Money' : 'MTN MoMo'} •{' '}
                          <span className="tabular-nums">{w.recipientPhone}</span> (
                          {w.recipientAccountName})
                        </p>
                      </div>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C616A]">
                      <span>{formatDateTime(w.createdAt)}</span>
                      <span>WhatsApp : {w.whatsappNotified ? 'Notifié' : 'En attente'}</span>
                    </div>

                    {w.status === 'REJECTED' && w.adminNote && (
                      <div className="rounded-[8px] border border-[#D9534F]/30 bg-[#D9534F]/10 px-3 py-2 text-xs text-[#F5F5F4]">
                        <strong className="text-[#D9534F]">Motif :</strong> {w.adminNote} (solde
                        recrédité)
                      </div>
                    )}

                    {w.status === 'APPROVED' && (w.adminNote || w.proofImageUrl) && (
                      <div className="rounded-[8px] border border-[#2FBF8F]/30 bg-[#2FBF8F]/10 px-3 py-2 text-xs text-[#F5F5F4] flex flex-wrap items-center justify-between gap-2">
                        <span>{w.adminNote || 'Paiement exécuté'}</span>
                        {w.proofImageUrl && (
                          <a
                            href={w.proofImageUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#C9A96A] hover:underline"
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
