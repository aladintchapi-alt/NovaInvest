import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Power,
  ShieldCheck,
  SlidersHorizontal,
  Unlock,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';
import {
  formatCountdownLong,
  formatDateTime,
  getApiErrorMessage,
} from '../../utils/format.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import ConfirmModal from '../ui/ConfirmModal.jsx';

const REASON_PRESETS = [
  {
    key: 'HIGH_DEMAND_SATURATION',
    label: 'Forte vague de retraits (saturation)',
    shortDesc: 'Motif recommandé par défaut',
    message:
      'En raison d’une forte vague de retraits, le système est momentanément saturé. Nos équipes régulent actuellement les opérations afin de rétablir un traitement rapide et sécurisé pour tous.',
  },
  {
    key: 'OPERATOR_MAINTENANCE',
    label: 'Maintenance opérateurs OM / MoMo',
    shortDesc: 'Perturbation passerelle externe',
    message:
      'Une maintenance technique est actuellement en cours chez nos partenaires Orange Money et MTN MoMo. Les demandes de retrait reprendront dès la stabilisation complète des passerelles.',
  },
  {
    key: 'SECURITY_AUDIT',
    label: 'Contrôle sécurité & conformité',
    shortDesc: 'Vérification temporaire des flux',
    message:
      'Par mesure de sécurité et de contrôle de conformité, les demandes de retrait sont temporairement suspendues afin de vérifier l’intégrité des opérations en cours.',
  },
  {
    key: 'LIQUIDITY_REBALANCING',
    label: 'Rééquilibrage de trésorerie',
    shortDesc: 'Rechargement comptes Mobile Money',
    message:
      'Nos équipes procèdent actuellement à un rééquilibrage des comptes de règlement Mobile Money pour assurer le paiement rapide de toutes vos demandes.',
  },
  {
    key: 'CUSTOM',
    label: 'Motif personnalisé',
    shortDesc: 'Rédiger votre propre message client',
    message: '',
  },
];

const QUICK_DURATIONS = [
  { label: '15 min', value: 15, unit: 'MINUTES' },
  { label: '30 min', value: 30, unit: 'MINUTES' },
  { label: '2 h', value: 2, unit: 'HOURS' },
  { label: '6 h', value: 6, unit: 'HOURS' },
  { label: '24 h', value: 24, unit: 'HOURS' },
  { label: '3 jours', value: 3, unit: 'DAYS' },
];

export default function WithdrawalServiceControl({ serviceStatus, onUpdated, compact = false }) {
  const { settings, refreshSettings, updateLocalSettings } = useSiteSettings();
  const effective = serviceStatus || settings;

  const isEnabled = effective?.withdrawalsEnabled !== false;
  const reenableAt = effective?.withdrawalsReenableAt || null;
  const currentReason = effective?.withdrawalsDisabledReason || '';
  const currentReasonKey = effective?.withdrawalsDisabledReasonKey || 'HIGH_DEMAND_SATURATION';
  const showCountdownSetting = effective?.withdrawalsShowCountdownToClient !== false;
  const showRulesSetting = Boolean(effective?.showWithdrawalRulesToClient);
  const allowFullGlobalSetting = Boolean(effective?.allowFullWithdrawalGlobal);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [modalMode, setModalMode] = useState(null); // 'disable' | 'enable' | null
  const [saving, setSaving] = useState(false);
  const [savingToggle, setSavingToggle] = useState('');
  const [confirmGlobalFull, setConfirmGlobalFull] = useState(null); // true | false | null

  const [reasonKey, setReasonKey] = useState('HIGH_DEMAND_SATURATION');
  const [reasonText, setReasonText] = useState(REASON_PRESETS[0].message);
  const [durationMode, setDurationMode] = useState('TIMED'); // 'TIMED' | 'INDEFINITE'
  const [durationValue, setDurationValue] = useState('2');
  const [durationUnit, setDurationUnit] = useState('HOURS');
  const [showCountdownToClient, setShowCountdownToClient] = useState(true);

  const secondsLeft =
    !isEnabled && reenableAt
      ? Math.max(0, Math.ceil((new Date(reenableAt).getTime() - nowMs) / 1000))
      : 0;

  useEffect(() => {
    if (isEnabled || !reenableAt) return undefined;
    let expiryTriggered = false;
    const tick = () => {
      const current = Date.now();
      setNowMs(current);
      if (!expiryTriggered && current >= new Date(reenableAt).getTime()) {
        expiryTriggered = true;
        refreshSettings().then((next) => {
          if (next) onUpdated?.(next);
        });
      }
    };
    const t0 = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(t0);
      window.clearInterval(id);
    };
  }, [isEnabled, reenableAt, refreshSettings, onUpdated]);

  useEffect(() => {
    if (modalMode !== 'disable') return undefined;
    const id = window.setInterval(() => setNowMs(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, [modalMode]);

  const previewReopenDate = useMemo(() => {
    if (durationMode !== 'TIMED') return null;
    const num = Number(durationValue);
    if (!Number.isFinite(num) || num < 1) return null;
    const unitMs =
      durationUnit === 'MINUTES' ? 60_000 : durationUnit === 'HOURS' ? 3_600_000 : 86_400_000;
    const cappedMs = Math.min(Math.round(num) * unitMs, 365 * 86_400_000);
    return new Date(nowMs + cappedMs);
  }, [durationMode, durationValue, durationUnit, nowMs]);

  function openDisableModal(e) {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    const presetKey =
      !isEnabled && currentReasonKey ? currentReasonKey : 'HIGH_DEMAND_SATURATION';
    const presetObj = REASON_PRESETS.find((p) => p.key === presetKey) || REASON_PRESETS[0];
    setReasonKey(presetKey);
    setReasonText(!isEnabled && currentReason ? currentReason : presetObj.message);
    setDurationMode(!isEnabled && !reenableAt ? 'INDEFINITE' : 'TIMED');
    setDurationValue('2');
    setDurationUnit('HOURS');
    setShowCountdownToClient(showCountdownSetting);
    setNowMs(Date.now());
    setModalMode('disable');
  }

  function handleSelectPreset(preset) {
    setReasonKey(preset.key);
    if (preset.key !== 'CUSTOM') {
      setReasonText(preset.message);
    } else if (REASON_PRESETS.some((p) => p.key !== 'CUSTOM' && p.message === reasonText)) {
      setReasonText('');
    }
  }

  async function handleConfirmDisable(e) {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    const cleanedReason = reasonText.trim();
    if (cleanedReason.length < 5) {
      toast.error('Veuillez saisir un motif clair d’au moins 5 caractères.');
      return;
    }
    if (durationMode === 'TIMED') {
      const val = Number(durationValue);
      if (!Number.isFinite(val) || val < 1) {
        toast.error('Indiquez une durée valide (minimum 1).');
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        enabled: false,
        reasonKey,
        reason: cleanedReason,
        durationMode,
        showCountdownToClient,
        ...(durationMode === 'TIMED'
          ? { durationValue: Math.round(Number(durationValue)), durationUnit }
          : {}),
      };
      const { data } = await api.put('/admin/withdrawals/service-status', payload);
      const updatedStatus = data.data.serviceStatus;
      updateLocalSettings(updatedStatus);
      onUpdated?.(updatedStatus);
      setModalMode(null);
      toast.success(
        durationMode === 'TIMED'
          ? 'Retraits suspendus avec réactivation automatique programmée.'
          : 'Retraits suspendus pour une durée indéterminée.',
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Impossible de modifier le statut des retraits.', 'fr'));
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleSetting(field, nextValue, successMsg) {
    setSavingToggle(field);
    try {
      const { data } = await api.put('/admin/withdrawals/service-status', {
        [field]: nextValue,
      });
      const updatedStatus = data.data.serviceStatus;
      updateLocalSettings(updatedStatus);
      onUpdated?.(updatedStatus);
      toast.success(successMsg);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Impossible de mettre à jour ce réglage.', 'fr'));
    } finally {
      setSavingToggle('');
    }
  }

  async function handleConfirmEnable(e) {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    setSaving(true);
    try {
      const { data } = await api.put('/admin/withdrawals/service-status', { enabled: true });
      const updatedStatus = data.data.serviceStatus;
      updateLocalSettings(updatedStatus);
      onUpdated?.(updatedStatus);
      setModalMode(null);
      toast.success('Service de retrait réactivé et investisseurs notifiés.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Impossible de réactiver les retraits.', 'fr'));
    } finally {
      setSaving(false);
    }
  }

  const wrapperClass = compact
    ? 'rounded-2xl border p-4 space-y-3 ' +
      (isEnabled
        ? 'border-[var(--gain-border)] bg-[var(--gain-bg)]'
        : 'border-[var(--loss-border)] bg-[var(--loss-bg)]')
    : 'p-5 sm:p-6 border ' +
      (isEnabled ? 'border-[var(--gain-border)]' : 'border-[var(--loss-border)]');

  const Inner = (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3.5">
        <div className="flex items-start gap-3.5 min-w-0">
          <span
            className={`h-11 w-11 shrink-0 rounded-2xl flex items-center justify-center border ${
              isEnabled
                ? 'bg-[var(--gain-bg)] border-[var(--gain-border)] text-[var(--gain)]'
                : 'bg-[var(--loss-bg)] border-[var(--loss-border)] text-[var(--loss)]'
            }`}
          >
            {isEnabled ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : (
              <AlertTriangle className="h-5 w-5" />
            )}
          </span>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)]">
                Service de retrait client
              </h3>
              <Badge tone={isEnabled ? 'gain' : 'loss'}>
                {isEnabled ? 'Actif' : 'Suspendu'}
              </Badge>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {isEnabled
                ? 'Les investisseurs peuvent soumettre des demandes dès 1 000 FCFA (plafond permanent de 80 % dès 1 250 FCFA même après 48 jours, jusqu’à 100 % sous 1 250 FCFA).'
                : reenableAt
                  ? `Réactivation automatique prévue le ${formatDateTime(reenableAt, 'fr')} (${formatCountdownLong(secondsLeft, 'fr')}).`
                  : 'Coupure pour une durée indéterminée — réactivation manuelle requise.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
          {isEnabled ? (
            <Button
              size="sm"
              variant="danger"
              onClick={openDisableModal}
              className="w-full sm:w-auto whitespace-nowrap"
            >
              <Power className="h-3.5 w-3.5" />
              Désactiver les retraits
            </Button>
          ) : (
            <>
              <Button
                size="sm"
                variant="secondary"
                onClick={openDisableModal}
                className="w-full sm:w-auto whitespace-nowrap"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Modifier motif / délai
              </Button>
              <Button
                size="sm"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setModalMode('enable');
                }}
                className="w-full sm:w-auto whitespace-nowrap"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Réactiver les retraits
              </Button>
            </>
          )}
        </div>
      </div>

      {!isEnabled && currentReason && (
        <div className="rounded-xl border border-[var(--loss-border)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-primary)] leading-relaxed flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <Clock className="h-4 w-4 text-[var(--loss)] shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-1.5">
              <div>
                <span className="font-bold text-[var(--loss)]">Motif affiché aux clients : </span>
                <span>{currentReason}</span>
              </div>
              {reenableAt && (
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={showCountdownSetting ? 'blue' : 'neutral'} size="xs">
                    {showCountdownSetting ? (
                      <Eye className="h-3 w-3" />
                    ) : (
                      <EyeOff className="h-3 w-3" />
                    )}
                    {showCountdownSetting
                      ? 'Décompte visible clients'
                      : 'Décompte masqué aux clients'}
                  </Badge>
                </div>
              )}
            </div>
          </div>
          {reenableAt && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              loading={savingToggle === 'showCountdownToClient'}
              onClick={() =>
                handleToggleSetting(
                  'showCountdownToClient',
                  !showCountdownSetting,
                  !showCountdownSetting
                    ? 'Compte à rebours désormais visible côté client.'
                    : 'Compte à rebours masqué côté client (réactivation auto maintenue).',
                )
              }
            >
              {showCountdownSetting ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  Masquer décompte
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  Afficher décompte
                </>
              )}
            </Button>
          )}
        </div>
      )}

      <div className={`grid grid-cols-1 ${compact ? 'lg:grid-cols-2' : 'md:grid-cols-2'} gap-3 pt-1`}>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Règles de retrait côté client
              </span>
              <Badge tone={showRulesSetting ? 'blue' : 'neutral'} size="xs">
                {showRulesSetting ? 'Visibles' : 'Masquées'}
              </Badge>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Affiche ou masque le plafond de 80 % et le seuil de 1 250 FCFA dans l’espace client.
            </p>
          </div>
          <div className="pt-2.5 border-t border-[var(--border-subtle)]/70 flex items-center justify-end">
            <Button
              type="button"
              size="sm"
              variant={showRulesSetting ? 'blue' : 'secondary'}
              loading={savingToggle === 'showWithdrawalRulesToClient'}
              onClick={() =>
                handleToggleSetting(
                  'showWithdrawalRulesToClient',
                  !showRulesSetting,
                  !showRulesSetting
                    ? 'Règles de retrait désormais visibles côté client.'
                    : 'Règles de retrait masquées côté client.',
                )
              }
              className="w-full sm:w-auto whitespace-nowrap"
            >
              {showRulesSetting ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  Masquer
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  Afficher
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Retrait complet (100 %) global
              </span>
              <Badge tone={allowFullGlobalSetting ? 'gold' : 'neutral'} size="xs">
                {allowFullGlobalSetting ? 'Autorisé 100 %' : 'Plafonné à 80 %'}
              </Badge>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Par défaut, même après les 48 jours de contrat, le retrait maximum demeure à 80 % (dès
              1 250 FCFA). Activez uniquement pour autoriser 100 %.
            </p>
          </div>
          <div className="pt-2.5 border-t border-[var(--border-subtle)]/70 flex items-center justify-end">
            <Button
              type="button"
              size="sm"
              variant={allowFullGlobalSetting ? 'gold' : 'secondary'}
              loading={savingToggle === 'allowFullWithdrawalGlobal'}
              onClick={() => setConfirmGlobalFull(!allowFullGlobalSetting)}
              className="w-full sm:w-auto whitespace-nowrap"
            >
              <Unlock className="h-3.5 w-3.5" />
              {allowFullGlobalSetting ? 'Restreindre' : 'Autoriser'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  const modalNode = (
    <AnimatePresence>
      {modalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) {
              setModalMode(null);
            }
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 px-6 py-5 border-b border-[var(--border-subtle)]">
              <div>
                <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {modalMode === 'enable'
                    ? 'Confirmer la réactivation des retraits'
                    : 'Suspendre le service de retrait'}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {modalMode === 'enable'
                    ? 'Les investisseurs seront immédiatement notifiés de la réouverture.'
                    : 'Choisissez le motif affiché aux clients et le délai de réouverture.'}
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalMode(null)}
                className="h-9 w-9 rounded-xl border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Fermer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalMode === 'enable' ? (
              <div className="p-6 space-y-5">
                <div className="rounded-2xl border border-[var(--gain-border)] bg-[var(--gain-bg)] p-4 flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-[var(--gain)] shrink-0 mt-0.5" />
                  <div className="text-xs text-[var(--text-primary)] leading-relaxed space-y-1">
                    <p className="font-bold">Réouverture immédiate du service</p>
                    <p className="text-[var(--text-secondary)]">
                      L’onglet Retraits redeviendra immédiatement opérationnel pour tous les
                      investisseurs et une notification de retour à la normale leur sera affichée.
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2.5">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={saving}
                    onClick={() => setModalMode(null)}
                  >
                    Annuler
                  </Button>
                  <Button type="button" loading={saving} onClick={handleConfirmEnable}>
                    <ShieldCheck className="h-4 w-4" />
                    Confirmer la réactivation
                  </Button>
                </div>
              </div>
            ) : (
              <div className="p-6 space-y-5">
                  {/* Preset Reasons */}
                  <div className="space-y-2.5">
                    <label className="block text-xs font-bold text-[var(--text-primary)]">
                      1. Motif de la coupure (sélection rapide)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {REASON_PRESETS.map((preset) => {
                        const active = reasonKey === preset.key;
                        return (
                          <button
                            key={preset.key}
                            type="button"
                            onClick={() => handleSelectPreset(preset)}
                            className={`rounded-xl border-2 p-3 text-left transition-all cursor-pointer ${
                              active
                                ? 'border-[var(--loss)] bg-[var(--loss-bg)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <p className="text-xs font-bold text-[var(--text-primary)]">
                              {preset.label}
                            </p>
                            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                              {preset.shortDesc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Customizable Message */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="w-pause-reason"
                      className="block text-xs font-bold text-[var(--text-primary)]"
                    >
                      2. Message affiché aux investisseurs (personnalisable)
                    </label>
                    <textarea
                      id="w-pause-reason"
                      rows={3}
                      value={reasonText}
                      onChange={(e) => setReasonText(e.target.value)}
                      placeholder="Expliquez clairement la situation aux utilisateurs..."
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand-primary)] focus:outline-none leading-relaxed"
                    />
                  </div>

                  {/* Duration Config */}
                  <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4">
                    <span className="block text-xs font-bold text-[var(--text-primary)]">
                      3. Durée d’indisponibilité
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDurationMode('TIMED')}
                        className={`rounded-xl border-2 py-2 px-3 text-xs font-bold transition-all cursor-pointer ${
                          durationMode === 'TIMED'
                            ? 'border-[var(--brand-secondary)] bg-[var(--brand-secondary-soft)] text-[var(--brand-secondary)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                        }`}
                      >
                        Délai précis (réactivation auto)
                      </button>
                      <button
                        type="button"
                        onClick={() => setDurationMode('INDEFINITE')}
                        className={`rounded-xl border-2 py-2 px-3 text-xs font-bold transition-all cursor-pointer ${
                          durationMode === 'INDEFINITE'
                            ? 'border-[var(--brand-gold)] bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                        }`}
                      >
                        Durée indéterminée
                      </button>
                    </div>

                    {durationMode === 'TIMED' ? (
                      <div className="space-y-3">
                        <div className="flex flex-wrap gap-1.5">
                          {QUICK_DURATIONS.map((qd) => (
                            <button
                              key={qd.label}
                              type="button"
                              onClick={() => {
                                setDurationValue(String(qd.value));
                                setDurationUnit(qd.unit);
                              }}
                              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] cursor-pointer"
                            >
                              {qd.label}
                            </button>
                          ))}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor="w-dur-val"
                              className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1"
                            >
                              Durée
                            </label>
                            <input
                              id="w-dur-val"
                              type="number"
                              min="1"
                              max="10000"
                              value={durationValue}
                              onChange={(e) => setDurationValue(e.target.value)}
                              className="w-full min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm font-bold text-[var(--text-primary)] tabular-nums focus:border-[var(--brand-primary)] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="w-dur-unit"
                              className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1"
                            >
                              Unité
                            </label>
                            <select
                              id="w-dur-unit"
                              value={durationUnit}
                              onChange={(e) => setDurationUnit(e.target.value)}
                              className="w-full min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none cursor-pointer"
                            >
                              <option value="MINUTES">Minute(s)</option>
                              <option value="HOURS">Heure(s)</option>
                              <option value="DAYS">Jour(s)</option>
                            </select>
                          </div>
                        </div>

                        {previewReopenDate && (
                          <p className="text-[11px] font-semibold text-[var(--brand-secondary)]">
                            Réactivation automatique prévue le :{' '}
                            {formatDateTime(previewReopenDate.toISOString(), 'fr')}
                          </p>
                        )}

                        <label className="flex items-start gap-2.5 pt-2 border-t border-[var(--border-subtle)] cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={showCountdownToClient}
                            onChange={(e) => setShowCountdownToClient(e.target.checked)}
                            className="mt-0.5 h-4 w-4 accent-[var(--brand-secondary)] cursor-pointer"
                          />
                          <span className="text-xs text-[var(--text-primary)] leading-snug">
                            <strong>Afficher le compte à rebours aux clients investisseurs</strong>
                            <span className="block text-[11px] text-[var(--text-secondary)]">
                              Si décoché, les clients ne voient pas le décompte ni la date, mais
                              la réactivation automatique reste active côté serveur.
                            </span>
                          </span>
                        </label>
                      </div>
                    ) : (
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Le service restera coupé jusqu’à ce que vous cliquiez manuellement sur{' '}
                        <strong>« Réactiver les retraits »</strong>.
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--border-subtle)]">
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={saving}
                      onClick={() => setModalMode(null)}
                    >
                      Annuler
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      loading={saving}
                      onClick={handleConfirmDisable}
                    >
                      <Power className="h-4 w-4" />
                      Confirmer la suspension
                    </Button>
                  </div>
                </div>
              )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  const confirmModalNode = (
    <ConfirmModal
      open={confirmGlobalFull !== null}
      tone={confirmGlobalFull ? 'warning' : 'info'}
      title={
        confirmGlobalFull
          ? 'Autoriser le retrait complet (100 %) pour tous ?'
          : 'Rétablir la restriction globale de retrait ?'
      }
      description={
        confirmGlobalFull
          ? 'Tous les investisseurs pourront vider 100 % de leur solde (minimum 1 000 FCFA). Par défaut, même après les 48 jours de contrat, le retrait maximum reste plafonné à 80 %.'
          : 'Même après les 48 jours de contrat, les comptes sans autorisation individuelle resteront plafonnés à 80 % (dès 1 250 FCFA) et ne pourront pas vider complètement leur solde.'
      }
      confirmLabel={confirmGlobalFull ? 'Autoriser pour tous' : 'Rétablir la restriction'}
      loading={savingToggle === 'allowFullWithdrawalGlobal'}
      onCancel={() => setConfirmGlobalFull(null)}
      onConfirm={async () => {
        const nextVal = Boolean(confirmGlobalFull);
        await handleToggleSetting(
          'allowFullWithdrawalGlobal',
          nextVal,
          nextVal
            ? 'Retrait complet (100 %) autorisé globalement.'
            : 'Restriction globale de retrait rétablie.',
        );
        setConfirmGlobalFull(null);
      }}
    />
  );

  return (
    <>
      {compact ? <div className={wrapperClass}>{Inner}</div> : <Card className={wrapperClass}>{Inner}</Card>}
      {typeof document !== 'undefined' ? createPortal(modalNode, document.body) : null}
      {typeof document !== 'undefined' ? createPortal(confirmModalNode, document.body) : null}
    </>
  );
}
