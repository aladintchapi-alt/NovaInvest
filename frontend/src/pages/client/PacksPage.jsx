import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Gift,
  Info,
  Loader2,
  ShieldCheck,
  Smartphone,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios.js';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import Input from '../../components/ui/Input.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import {
  formatFCFA,
  getApiErrorMessage,
  isValidCameroonPhone,
  normalizeCameroonPhone,
} from '../../utils/format.js';
import { REFERENCE_PACKS } from '../../utils/packs.js';

export default function PacksPage() {
  const { user, isDemoMode, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [packs, setPacks] = useState(() => (isDemoMode ? REFERENCE_PACKS : []));
  const [usingFallback, setUsingFallback] = useState(isDemoMode);
  const [aggregator, setAggregator] = useState('SANDBOX');
  const [loading, setLoading] = useState(() => !isDemoMode);

  const [selectedPack, setSelectedPack] = useState(null);
  const [operator, setOperator] = useState('ORANGE_MONEY');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [pendingCheckout, setPendingCheckout] = useState(null);
  const [simulating, setSimulating] = useState(false);
  const pollIntervalRef = useRef(null);

  useEffect(() => {
    if (isDemoMode) return undefined;

    let active = true;

    async function loadData() {
      try {
        const [packsRes, settingsRes] = await Promise.all([
          api.get('/packs'),
          api.get('/settings/public'),
        ]);
        if (!active) return;

        const apiPacks = packsRes.data.data.packs || [];
        if (apiPacks.length > 0) {
          setPacks(apiPacks);
          setUsingFallback(false);
        } else {
          setPacks(REFERENCE_PACKS);
          setUsingFallback(true);
        }
        setAggregator(settingsRes.data.data.settings?.paymentAggregator || 'SANDBOX');
      } catch (err) {
        if (!active) return;
        setPacks(REFERENCE_PACKS);
        setUsingFallback(true);
        toast.error(
          getApiErrorMessage(err, 'Catalogue hors ligne : affichage des offres de référence.'),
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [isDemoMode]);

  const stopPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

  function openSubscribeModal(pack) {
    if (usingFallback || isDemoMode) {
      toast.error('Serveur backend requis pour initier un paiement Mobile Money.');
      return;
    }
    setSelectedPack(pack);
    setPhone(user?.phone || '');
    setOperator('ORANGE_MONEY');
    setPendingCheckout(null);
    stopPolling();
  }

  function closeModal() {
    stopPolling();
    setSelectedPack(null);
    setPendingCheckout(null);
  }

  const startPollingStatus = useCallback(
    (subscriptionId) => {
      stopPolling();
      pollIntervalRef.current = setInterval(async () => {
        try {
          const { data } = await api.get(`/subscriptions/${subscriptionId}`);
          const sub = data.data.subscription;

          if (sub.status === 'ACTIVE') {
            stopPolling();
            setPendingCheckout((prev) => (prev ? { ...prev, status: 'ACTIVE' } : prev));
            await refreshUser();
            toast.success('Paiement confirmé. Votre contrat est actif.');
          } else if (sub.status === 'CANCELLED') {
            stopPolling();
            setPendingCheckout((prev) => (prev ? { ...prev, status: 'CANCELLED' } : prev));
            toast.error('Le paiement a échoué ou a été annulé.');
          }
        } catch {
          // Keep polling quietly
        }
      }, 3000);
    },
    [refreshUser, stopPolling],
  );

  async function handleInitiatePayment(e) {
    e.preventDefault();
    if (!selectedPack) return;

    if (!isValidCameroonPhone(phone)) {
      toast.error('Numéro Mobile Money camerounais invalide.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/subscriptions/initiate', {
        packId: selectedPack.id,
        operator,
        phone: normalizeCameroonPhone(phone),
      });

      const { subscription, transaction, payment } = data.data;
      setPendingCheckout({
        subscriptionId: subscription.id,
        externalRef: transaction.externalRef,
        amount: transaction.amount,
        provider: payment?.provider || aggregator,
        operator,
        status: subscription.status,
      });

      startPollingStatus(subscription.id);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Erreur lors de l'initiation du paiement."));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSimulateSandbox(simulatedStatus) {
    if (!pendingCheckout) return;
    setSimulating(true);
    try {
      await api.post('/payments/webhook', {
        aggregator: 'SANDBOX',
        externalRef: pendingCheckout.externalRef,
        status: simulatedStatus,
        amount: Number(pendingCheckout.amount),
      });

      if (simulatedStatus === 'SUCCESS') {
        stopPolling();
        setPendingCheckout((prev) => (prev ? { ...prev, status: 'ACTIVE' } : prev));
        await refreshUser();
        toast.success('Paiement SANDBOX confirmé.');
      } else {
        stopPolling();
        setPendingCheckout((prev) => (prev ? { ...prev, status: 'CANCELLED' } : prev));
        toast.error('Paiement SANDBOX annulé.');
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Échec de la simulation.'));
    } finally {
      setSimulating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div>
          <Badge tone="blue">Contrats à terme • 48 jours</Badge>
          <h1 className="mt-2.5 font-display text-3xl font-bold text-[var(--text-primary)]">
            Offres & Packs d’investissement
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Activez un ou plusieurs packs simultanément (doublons autorisés) via Mobile Money.
          </p>
        </div>

        <Badge tone={aggregator === 'SANDBOX' ? 'gold' : 'gain'}>
          <Smartphone className="h-3.5 w-3.5" />
          Passerelle : {aggregator}
        </Badge>
      </div>

      {/* Referral Rule Callout */}
      <div className="rounded-2xl border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] p-4 flex items-start gap-3 text-sm">
        <span className="h-8 w-8 shrink-0 rounded-xl bg-amber-500/15 text-[var(--brand-gold)] flex items-center justify-center">
          <Info className="h-4 w-4" />
        </span>
        <p className="text-[var(--text-secondary)] leading-relaxed">
          <strong className="text-[var(--text-primary)] font-semibold">Parrainage :</strong> la
          prime associée au pack (de 500 FCFA à 7 000 FCFA) est versée au parrain uniquement lorsque
          le filleul s’inscrit et valide son premier contrat.
        </p>
      </div>

      {/* Packs Grid — Strictly FCFA figures and durations only */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <Skeleton key={idx} className="h-92 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {packs.map((pack, index) => {
            const netProfit = Number(pack.totalExpectedReturn) - Number(pack.price);
            const accent = pack.badgeColor || '#059669';

            return (
              <motion.article
                key={pack.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
              >
                <Card interactive className="h-full overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="h-1.5 w-full" style={{ backgroundColor: accent }} />
                    <div className="p-6">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {pack.imageUrl ? (
                            <img
                              src={pack.imageUrl}
                              alt={pack.name}
                              loading="lazy"
                              className="h-11 w-11 shrink-0 rounded-xl object-cover border border-[var(--border-subtle)]"
                            />
                          ) : (
                            <div
                              className="h-11 w-11 shrink-0 rounded-xl flex items-center justify-center text-white font-display font-bold text-base shadow-sm"
                              style={{ backgroundColor: accent }}
                            >
                              {pack.name.replace(/^Nova\s+/i, '').charAt(0)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <h2 className="truncate font-display text-xl font-bold text-[var(--text-primary)]">
                              {pack.name}
                            </h2>
                            <p className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] tabular-nums">
                              <CalendarClock className="h-3 w-3" />
                              {pack.durationDays} jours
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-4">
                        <p className="text-xs font-medium text-[var(--text-secondary)]">
                          Capital engagé
                        </p>
                        <p className="mt-0.5 font-display text-3xl font-bold text-[var(--text-primary)] tabular-nums">
                          {formatFCFA(pack.price)}
                        </p>
                        <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[var(--gain)] tabular-nums">
                          +{formatFCFA(netProfit)} de gain net sur le cycle
                        </p>
                      </div>

                      <dl className="mt-5 space-y-3 text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-[var(--text-secondary)]">Gain journalier</dt>
                          <dd className="font-bold text-[var(--gain)] tabular-nums">
                            {formatFCFA(pack.dailyReward)} / jour
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-[var(--text-secondary)]">
                            Total à terme ({pack.durationDays}j)
                          </dt>
                          <dd className="font-bold text-[var(--text-primary)] tabular-nums">
                            {formatFCFA(pack.totalExpectedReturn)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-[var(--text-secondary)]">Validations</dt>
                          <dd className="font-medium text-[var(--text-primary)] tabular-nums">
                            {pack.dailyClicksRequired} / jour (délai {pack.clickCooldownHours}h)
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                          <dt className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                            <Gift className="h-3.5 w-3.5 text-[var(--brand-gold)]" />
                            Prime parrainage
                          </dt>
                          <dd className="font-bold text-[var(--brand-gold)] tabular-nums">
                            {formatFCFA(pack.referralBonus)}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  <div className="px-6 pb-6">
                    <Button onClick={() => openSubscribeModal(pack)} className="w-full" size="lg">
                      Souscrire à {pack.name}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Mobile Money Payment Modal */}
      <AnimatePresence>
        {selectedPack && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-md"
            >
              <Card className="p-6 relative shadow-2xl">
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Fermer"
                  className="absolute right-4 top-4 rounded-xl p-2 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>

                <Badge tone="blue">Règlement Mobile Money</Badge>
                <h3 className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
                  {selectedPack.name}
                </h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)] tabular-nums">
                  Montant à régler :{' '}
                  <strong className="text-[var(--text-primary)] font-bold">
                    {formatFCFA(selectedPack.price)}
                  </strong>
                </p>

                {!pendingCheckout ? (
                  <form onSubmit={handleInitiatePayment} className="mt-6 space-y-4">
                    <div>
                      <span className="block text-xs font-semibold text-[var(--text-primary)] mb-2">
                        Choisissez votre opérateur
                      </span>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setOperator('ORANGE_MONEY')}
                          className={`min-h-[64px] rounded-2xl border-2 p-3 text-left transition-all cursor-pointer ${
                            operator === 'ORANGE_MONEY'
                              ? 'border-[#F97316] bg-orange-500/10 text-[var(--text-primary)] shadow-sm'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#F97316]/50'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="h-3 w-3 rounded-full bg-[#F97316]" />
                            <span className="text-xs font-bold">Orange Money</span>
                          </div>
                          <span className="mt-1 block text-[11px] text-[var(--text-muted)]">
                            Validation #150#
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setOperator('MTN_MOMO')}
                          className={`min-h-[64px] rounded-2xl border-2 p-3 text-left transition-all cursor-pointer ${
                            operator === 'MTN_MOMO'
                              ? 'border-[#EAB308] bg-yellow-500/10 text-[var(--text-primary)] shadow-sm'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#EAB308]/50'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="h-3 w-3 rounded-full bg-[#EAB308]" />
                            <span className="text-xs font-bold">MTN MoMo</span>
                          </div>
                          <span className="mt-1 block text-[11px] text-[var(--text-muted)]">
                            Validation *126#
                          </span>
                        </button>
                      </div>
                    </div>

                    <Input
                      id="pay-phone"
                      label="Numéro payeur (Cameroun)"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="677112233"
                      className="tabular-nums"
                    />

                    <div className="rounded-xl border border-[var(--gain-border)] bg-[var(--gain-bg)] p-3 text-xs text-[var(--text-primary)] flex items-start gap-2.5">
                      <ShieldCheck className="h-4 w-4 text-[var(--gain)] shrink-0 mt-0.5" />
                      <span>
                        Contrat de {selectedPack.durationDays} jours • Gain journalier :{' '}
                        <strong className="font-bold">
                          {formatFCFA(selectedPack.dailyReward)}
                        </strong>
                        .
                      </span>
                    </div>

                    <Button type="submit" loading={submitting} size="lg" className="w-full">
                      {submitting ? 'Initialisation...' : 'Initier le paiement'}
                    </Button>
                  </form>
                ) : (
                  <div className="mt-6 space-y-4">
                    {pendingCheckout.status === 'PENDING_PAYMENT' && (
                      <>
                        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 text-center">
                          <Loader2 className="mx-auto h-7 w-7 animate-spin text-[var(--brand-primary)]" />
                          <p className="mt-3 text-sm font-bold text-[var(--text-primary)]">
                            En attente de confirmation USSD
                          </p>
                          <p className="mt-1 text-xs text-[var(--text-secondary)]">
                            {pendingCheckout.operator === 'ORANGE_MONEY'
                              ? 'Confirmez la requête sur votre téléphone (#150#).'
                              : 'Confirmez la requête sur votre téléphone (*126#).'}
                          </p>
                          <p className="mt-2 text-[11px] font-mono text-[var(--text-muted)]">
                            Réf : {pendingCheckout.externalRef}
                          </p>
                        </div>

                        {pendingCheckout.provider === 'SANDBOX' && (
                          <div className="rounded-2xl border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] p-4 space-y-3">
                            <p className="text-xs font-bold text-[var(--brand-gold)]">
                              Mode SANDBOX — Simulation webhook
                            </p>
                            <div className="grid grid-cols-2 gap-2.5">
                              <Button
                                size="sm"
                                variant="gain"
                                disabled={simulating}
                                onClick={() => handleSimulateSandbox('SUCCESS')}
                              >
                                Simuler succès
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                disabled={simulating}
                                onClick={() => handleSimulateSandbox('FAILED')}
                              >
                                Simuler échec
                              </Button>
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    {pendingCheckout.status === 'ACTIVE' && (
                      <div className="rounded-2xl border border-[var(--gain-border)] bg-[var(--gain-bg)] p-5 text-center space-y-3">
                        <CheckCircle2 className="mx-auto h-9 w-9 text-[var(--gain)]" />
                        <h4 className="font-display text-xl font-bold text-[var(--text-primary)]">
                          Contrat activé !
                        </h4>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Vos 6 validations quotidiennes sont immédiatement disponibles.
                        </p>
                        <Button
                          className="w-full"
                          onClick={() => {
                            closeModal();
                            navigate('/tasks');
                          }}
                        >
                          Accéder à mes tâches
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </div>
                    )}

                    {pendingCheckout.status === 'CANCELLED' && (
                      <div className="rounded-2xl border border-[var(--loss-border)] bg-[var(--loss-bg)] p-5 text-center space-y-3">
                        <XCircle className="mx-auto h-9 w-9 text-[var(--loss)]" />
                        <h4 className="font-display text-xl font-bold text-[var(--text-primary)]">
                          Paiement annulé
                        </h4>
                        <p className="text-xs text-[var(--text-secondary)]">
                          La transaction n’a pas abouti. Aucun contrat n’a été activé.
                        </p>
                        <Button
                          variant="secondary"
                          className="w-full"
                          onClick={() => setPendingCheckout(null)}
                        >
                          Réessayer
                        </Button>
                      </div>
                    )}

                    <div className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Vérification automatique toutes les 3 secondes</span>
                    </div>
                  </div>
                )}
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
