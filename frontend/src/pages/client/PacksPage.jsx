import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  ShieldCheck,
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
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#22262C] pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#C9A96A]">
            Contrats à terme • 48 jours
          </p>
          <h1 className="mt-2 font-display text-3xl font-normal text-[#F5F5F4]">
            Offres d’investissement
          </h1>
          <p className="mt-1.5 text-sm text-[#8A8F98]">
            Souscrivez à un ou plusieurs contrats simultanément selon votre capacité d’engagement.
          </p>
        </div>

        <Badge tone="neutral">Agrégateur : {aggregator}</Badge>
      </div>

      {/* Referral Rule Notice (zero percentages) */}
      <Card elevated className="p-4 flex items-start gap-3 text-xs sm:text-sm text-[#8A8F98]">
        <Info className="h-4 w-4 text-[#C9A96A] shrink-0 mt-0.5" />
        <p>
          <strong className="text-[#F5F5F4] font-medium">Parrainage :</strong> la prime associée au
          contrat (de 500 FCFA à 7 000 FCFA) est créditée au parrain uniquement lorsque le filleul
          s’inscrit et règle sa première souscription.
        </p>
      </Card>

      {/* Packs Grid — Strictly NO Percentages */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <Skeleton key={idx} className="h-80 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {packs.map((pack, index) => {
            const netProfit = Number(pack.totalExpectedReturn) - Number(pack.price);

            return (
              <motion.article
                key={pack.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
              >
                <Card className="p-6 h-full flex flex-col justify-between hover:border-[#30353D] transition-colors">
                  <div>
                    <div className="flex items-center justify-between gap-3 border-b border-[#22262C] pb-4">
                      <div className="flex items-center gap-3">
                        {pack.imageUrl && (
                          <img
                            src={pack.imageUrl}
                            alt={pack.name}
                            loading="lazy"
                            className="h-9 w-9 rounded-[8px] object-cover border border-[#22262C]"
                          />
                        )}
                        <h2 className="font-display text-xl font-normal text-[#F5F5F4]">
                          {pack.name}
                        </h2>
                      </div>
                      <span className="text-xs text-[#8A8F98] tabular-nums">
                        {pack.durationDays} jours
                      </span>
                    </div>

                    <div className="mt-5">
                      <p className="text-xs text-[#8A8F98]">Capital engagé</p>
                      <p className="mt-1 font-display text-3xl text-[#F5F5F4] tabular-nums">
                        {formatFCFA(pack.price)}
                      </p>
                      <p className="mt-1 text-xs text-[#2FBF8F] tabular-nums">
                        +{formatFCFA(netProfit)} de gain net à terme
                      </p>
                    </div>

                    <dl className="mt-6 space-y-3 border-t border-[#22262C] pt-4 text-sm">
                      <div className="flex items-center justify-between">
                        <dt className="text-[#8A8F98]">Gain journalier</dt>
                        <dd className="font-medium text-[#2FBF8F] tabular-nums">
                          {formatFCFA(pack.dailyReward)} / j
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-[#8A8F98]">Retour total ({pack.durationDays}j)</dt>
                        <dd className="font-medium text-[#F5F5F4] tabular-nums">
                          {formatFCFA(pack.totalExpectedReturn)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-[#8A8F98]">Validations</dt>
                        <dd className="text-[#F5F5F4] tabular-nums">
                          {pack.dailyClicksRequired} / jour (intervalle {pack.clickCooldownHours}h)
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-[#8A8F98]">Prime parrainage</dt>
                        <dd className="text-[#C9A96A] tabular-nums">
                          {formatFCFA(pack.referralBonus)}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <Button onClick={() => openSubscribeModal(pack)} className="mt-6 w-full">
                    Souscrire à {pack.name}
                  </Button>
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-md"
            >
              <Card className="p-6 relative">
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Fermer"
                  className="absolute right-4 top-4 rounded-[8px] p-1.5 text-[#8A8F98] hover:bg-[#16191D] hover:text-[#F5F5F4] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>

                <p className="text-xs uppercase tracking-wider text-[#C9A96A]">Règlement Mobile Money</p>
                <h3 className="mt-1 font-display text-xl font-normal text-[#F5F5F4]">
                  {selectedPack.name}
                </h3>
                <p className="mt-1 text-sm text-[#8A8F98] tabular-nums">
                  Montant à régler :{' '}
                  <strong className="text-[#F5F5F4]">{formatFCFA(selectedPack.price)}</strong>
                </p>

                {!pendingCheckout ? (
                  <form onSubmit={handleInitiatePayment} className="mt-6 space-y-4">
                    <div>
                      <span className="block text-xs font-medium text-[#8A8F98] mb-2">
                        Opérateur
                      </span>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setOperator('ORANGE_MONEY')}
                          className={`min-h-[56px] rounded-[8px] border p-3 text-left transition-colors cursor-pointer ${
                            operator === 'ORANGE_MONEY'
                              ? 'border-[#C9A96A] bg-[#16191D] text-[#F5F5F4]'
                              : 'border-[#22262C] bg-[#0A0B0D] text-[#8A8F98] hover:border-[#30353D]'
                          }`}
                        >
                          <span className="block text-xs font-semibold">Orange Money</span>
                          <span className="block text-[11px] text-[#8A8F98]">USSD #150#</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setOperator('MTN_MOMO')}
                          className={`min-h-[56px] rounded-[8px] border p-3 text-left transition-colors cursor-pointer ${
                            operator === 'MTN_MOMO'
                              ? 'border-[#C9A96A] bg-[#16191D] text-[#F5F5F4]'
                              : 'border-[#22262C] bg-[#0A0B0D] text-[#8A8F98] hover:border-[#30353D]'
                          }`}
                        >
                          <span className="block text-xs font-semibold">MTN MoMo</span>
                          <span className="block text-[11px] text-[#8A8F98]">USSD *126#</span>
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

                    <div className="rounded-[8px] border border-[#22262C] bg-[#16191D] p-3 text-xs text-[#8A8F98] flex items-start gap-2.5">
                      <ShieldCheck className="h-4 w-4 text-[#2FBF8F] shrink-0 mt-0.5" />
                      <span>
                        Contrat de {selectedPack.durationDays} jours • Gain journalier :{' '}
                        <strong className="text-[#F5F5F4]">
                          {formatFCFA(selectedPack.dailyReward)}
                        </strong>
                        .
                      </span>
                    </div>

                    <Button type="submit" loading={submitting} className="w-full">
                      {submitting ? 'Initialisation...' : 'Initier le paiement'}
                    </Button>
                  </form>
                ) : (
                  <div className="mt-6 space-y-4">
                    {pendingCheckout.status === 'PENDING_PAYMENT' && (
                      <>
                        <div className="rounded-[8px] border border-[#22262C] bg-[#16191D] p-5 text-center">
                          <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#C9A96A]" />
                          <p className="mt-3 text-sm font-medium text-[#F5F5F4]">
                            En attente de confirmation USSD
                          </p>
                          <p className="mt-1 text-xs text-[#8A8F98]">
                            {pendingCheckout.operator === 'ORANGE_MONEY'
                              ? 'Confirmez la requête sur votre téléphone (#150#).'
                              : 'Confirmez la requête sur votre téléphone (*126#).'}
                          </p>
                          <p className="mt-2 text-[11px] font-mono text-[#5C616A]">
                            Réf : {pendingCheckout.externalRef}
                          </p>
                        </div>

                        {pendingCheckout.provider === 'SANDBOX' && (
                          <div className="rounded-[8px] border border-[#C9A96A]/35 bg-[#16191D] p-4 space-y-3">
                            <p className="text-xs font-medium text-[#C9A96A]">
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
                      <div className="rounded-[8px] border border-[#2FBF8F]/35 bg-[#16191D] p-5 text-center space-y-3">
                        <CheckCircle2 className="mx-auto h-8 w-8 text-[#2FBF8F]" />
                        <h4 className="font-display text-lg text-[#F5F5F4]">Contrat activé</h4>
                        <p className="text-xs text-[#8A8F98]">
                          Vos 6 validations quotidiennes sont immédiatement disponibles.
                        </p>
                        <Button
                          className="w-full"
                          onClick={() => {
                            closeModal();
                            navigate('/tasks');
                          }}
                        >
                          Accéder aux tâches
                        </Button>
                      </div>
                    )}

                    {pendingCheckout.status === 'CANCELLED' && (
                      <div className="rounded-[8px] border border-[#D9534F]/35 bg-[#16191D] p-5 text-center space-y-3">
                        <XCircle className="mx-auto h-8 w-8 text-[#D9534F]" />
                        <h4 className="font-display text-lg text-[#F5F5F4]">Paiement annulé</h4>
                        <p className="text-xs text-[#8A8F98]">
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

                    <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#5C616A]">
                      <Clock className="h-3 w-3" />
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
