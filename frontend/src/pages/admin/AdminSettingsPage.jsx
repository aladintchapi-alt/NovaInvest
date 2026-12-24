import {
  AlertTriangle,
  Check,
  CreditCard,
  ImagePlus,
  MessageCircle,
  Palette,
  Plus,
  Save,
  Send,
  ShieldAlert,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import WithdrawalServiceControl from '../../components/admin/WithdrawalServiceControl.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import ConfirmModal from '../../components/ui/ConfirmModal.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import Input from '../../components/ui/Input.jsx';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';
import {
  formatFCFA,
  getApiErrorMessage,
  isValidCameroonPhone,
  normalizeCameroonPhone,
} from '../../utils/format.js';

const DEFAULT_WHATSAPP_NUMBERS = ['237656232129', '237698663317', '237690145472'];

export default function AdminSettingsPage() {
  const { updateLocalSettings } = useSiteSettings();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingWa, setTestingWa] = useState(false);

  const [siteName, setSiteName] = useState('NovaInvest');
  const [announcementBanner, setAnnouncementBanner] = useState('');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [customStyleClient, setCustomStyleClient] = useState(false);
  const [customStyleAdmin, setCustomStyleAdmin] = useState(false);
  const [defaultSimulatorPackSlug, setDefaultSimulatorPackSlug] = useState('nova-starter');
  const [availablePacks, setAvailablePacks] = useState([]);
  const [minWithdrawal, setMinWithdrawal] = useState('1000');
  const [maxWithdrawalsPerDay, setMaxWithdrawalsPerDay] = useState('2');
  const [withdrawalFeePercent, setWithdrawalFeePercent] = useState('0');
  const [paymentAggregator, setPaymentAggregator] = useState('SANDBOX');
  const [whatsappNumbers, setWhatsappNumbers] = useState(DEFAULT_WHATSAPP_NUMBERS);
  const [newWaNumber, setNewWaNumber] = useState('');

  const [logoFile, setLogoFile] = useState(null);
  const [logoUrlInput, setLogoUrlInput] = useState('');
  const [removeLogo, setRemoveLogo] = useState(false);
  const [logoPreview, setLogoPreview] = useState(null);
  const [integrations, setIntegrations] = useState(null);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.all([
      api.get('/admin/settings'),
      api.get('/admin/packs').catch(() => null),
    ])
      .then(([settingsRes, packsRes]) => {
        if (!active) return;
        const s = settingsRes.data.data.settings;
        setIntegrations(settingsRes.data.data.integrations || null);
        updateLocalSettings(s);
        setSiteName(s.siteName || 'NovaInvest');
        setAnnouncementBanner(s.announcementBanner || '');
        setMaintenanceMode(Boolean(s.maintenanceMode));
        setCustomStyleClient(Boolean(s.customStyleClient));
        setCustomStyleAdmin(Boolean(s.customStyleAdmin));
        setDefaultSimulatorPackSlug(s.defaultSimulatorPackSlug || 'nova-starter');
        setMinWithdrawal(String(s.minWithdrawal ?? '1000'));
        setMaxWithdrawalsPerDay(String(s.maxWithdrawalsPerDay ?? '2'));
        setWithdrawalFeePercent(String(s.withdrawalFeePercent ?? '0'));
        setPaymentAggregator(s.paymentAggregator || 'SANDBOX');
        setLogoPreview(s.logoUrl || null);
        setLogoUrlInput(s.logoUrl || '');
        setRemoveLogo(false);
        if (Array.isArray(s.whatsappAdminNumbers) && s.whatsappAdminNumbers.length > 0) {
          setWhatsappNumbers(s.whatsappAdminNumbers);
        }

        const fetchedPacks = packsRes?.data?.data?.packs;
        if (Array.isArray(fetchedPacks) && fetchedPacks.length > 0) {
          const activePacks = fetchedPacks.filter((p) => p.isActive);
          const list = (activePacks.length > 0 ? activePacks : fetchedPacks).sort(
            (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0),
          );
          setAvailablePacks(list);
        }
      })
      .catch((err) => {
        if (active) {
          toast.error(getApiErrorMessage(err, 'Impossible de charger les paramètres.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [updateLocalSettings]);

  useEffect(() => {
    return () => {
      if (logoPreview && logoPreview.startsWith('blob:')) {
        URL.revokeObjectURL(logoPreview);
      }
    };
  }, [logoPreview]);

  function handleAddWaNumber() {
    if (!isValidCameroonPhone(newWaNumber)) {
      toast.error('Numéro WhatsApp camerounais invalide (ex: 656232129).');
      return;
    }
    const normalized = normalizeCameroonPhone(newWaNumber);
    if (whatsappNumbers.includes(normalized)) {
      toast.error('Ce numéro est déjà dans la liste.');
      return;
    }
    setWhatsappNumbers((prev) => [...prev, normalized]);
    setNewWaNumber('');
  }

  function handleRemoveWaNumber(num) {
    if (whatsappNumbers.length <= 1) {
      toast.error('Au moins un numéro WhatsApp admin doit être conservé.');
      return;
    }
    setWhatsappNumbers((prev) => prev.filter((item) => item !== num));
  }

  function handleRemoveLogo() {
    setLogoFile(null);
    setLogoUrlInput('');
    setLogoPreview(null);
    setRemoveLogo(true);
  }

  function handleSave(e) {
    e.preventDefault();
    if (siteName.trim().length < 2) {
      toast.error('Le nom de la plateforme doit contenir au moins 2 caractères.');
      return;
    }
    setConfirmSaveOpen(true);
  }

  async function executeSaveSettings() {
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('siteName', siteName.trim());
      fd.append('announcementBanner', announcementBanner);
      fd.append('maintenanceMode', String(maintenanceMode));
      fd.append('customStyleClient', String(customStyleClient));
      fd.append('customStyleAdmin', String(customStyleAdmin));
      fd.append('defaultSimulatorPackSlug', defaultSimulatorPackSlug);
      fd.append('minWithdrawal', minWithdrawal);
      fd.append('maxWithdrawalsPerDay', maxWithdrawalsPerDay);
      fd.append('withdrawalFeePercent', withdrawalFeePercent);
      fd.append('paymentAggregator', paymentAggregator);
      fd.append('whatsappAdminNumbers', JSON.stringify(whatsappNumbers));

      if (removeLogo) {
        fd.append('removeLogo', 'true');
      } else if (logoFile) {
        fd.append('logo', logoFile);
      } else if (logoUrlInput.trim()) {
        fd.append('logoUrl', logoUrlInput.trim());
      }

      const { data } = await api.put('/admin/settings', fd);
      const saved = data.data.settings;
      setSiteName(saved.siteName || 'NovaInvest');
      setAnnouncementBanner(saved.announcementBanner || '');
      setMaintenanceMode(Boolean(saved.maintenanceMode));
      setCustomStyleClient(Boolean(saved.customStyleClient));
      setCustomStyleAdmin(Boolean(saved.customStyleAdmin));
      setDefaultSimulatorPackSlug(saved.defaultSimulatorPackSlug || 'nova-starter');
      setMinWithdrawal(String(saved.minWithdrawal ?? '1000'));
      setMaxWithdrawalsPerDay(String(saved.maxWithdrawalsPerDay ?? '2'));
      setWithdrawalFeePercent(String(saved.withdrawalFeePercent ?? '0'));
      setPaymentAggregator(saved.paymentAggregator || 'SANDBOX');
      setLogoPreview(saved.logoUrl || null);
      setLogoUrlInput(saved.logoUrl || '');
      setLogoFile(null);
      setRemoveLogo(false);

      // Apply immediately across Client, Public, Auth, and Admin views
      updateLocalSettings(saved);
      setConfirmSaveOpen(false);
      toast.success('Paramètres globaux enregistrés et appliqués en direct.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Impossible de sauvegarder les paramètres.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleTestWhatsApp() {
    setTestingWa(true);
    try {
      const { data } = await api.post('/admin/settings/test-whatsapp', {
        numbers: whatsappNumbers,
      });
      const d = data.data;
      if (!d.configured) {
        toast.error(
          'Green API non configuré dans /backend/.env (GREEN_API_ID_INSTANCE / GREEN_API_TOKEN).',
        );
      } else if (d.sentCount > 0) {
        toast.success(`Message test envoyé à ${d.sentCount}/${d.totalAdmins} numéro(s) WhatsApp !`);
      } else {
        toast.error('Aucun message test n’a pu être délivré.');
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Échec du test WhatsApp.'));
    } finally {
      setTestingWa(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  const cloudinaryReady = Boolean(integrations?.cloudinaryConfigured);

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div>
          <Badge tone="blue">Configuration</Badge>
          <h1 className="mt-2.5 font-display text-3xl font-bold text-[var(--text-primary)]">
            Paramètres Globaux
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Identité, retraits, notifications WhatsApp Green API et agrégateur Mobile Money.
          </p>
        </div>

        <Button type="submit" loading={saving} size="lg">
          <Save className="h-4 w-4" />
          {saving ? 'Enregistrement...' : 'Enregistrer tout'}
        </Button>
      </div>

      {/* Identity & Maintenance */}
      <Card className="p-6 space-y-4">
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)] flex items-center gap-2.5">
          <span className="h-8 w-8 rounded-lg bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] flex items-center justify-center">
            <ShieldAlert className="h-4.5 w-4.5" />
          </span>
          Identité & Maintenance
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            id="st-name"
            label="Nom de la plateforme"
            type="text"
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            hint="Appliqué instantanément partout"
          />

          <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3">
            <div>
              <p className="text-sm font-bold text-[var(--text-primary)]">Mode Maintenance</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Bloque les opérations clients (hors admins)
              </p>
            </div>
            <input
              type="checkbox"
              checked={maintenanceMode}
              onChange={(e) => setMaintenanceMode(e.target.checked)}
              className="h-5 w-5 accent-amber-500 cursor-pointer"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="st-banner"
            className="block text-xs font-semibold text-[var(--text-primary)]"
          >
            Bannière d’annonce (refermable côté client)
          </label>
          <textarea
            id="st-banner"
            rows={2}
            value={announcementBanner}
            onChange={(e) => setAnnouncementBanner(e.target.value)}
            placeholder="Message d'information affiché aux utilisateurs..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand-primary)] focus:outline-none"
          />
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            {logoPreview ? (
              <img
                src={logoPreview}
                alt="Logo plateforme"
                className="h-14 w-14 rounded-xl object-cover border border-[var(--border-subtle)] bg-[var(--bg-surface)] shrink-0"
              />
            ) : (
              <div className="h-14 w-14 rounded-xl border border-dashed border-[var(--border-strong)] flex items-center justify-center text-[var(--text-muted)] shrink-0">
                <ImagePlus className="h-5 w-5" />
              </div>
            )}
            <div className="flex-1 min-w-0 space-y-2 w-full">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-[var(--text-primary)]">
                  Logo du site (Cloudinary)
                </label>
                {(logoPreview || logoUrlInput) && (
                  <button
                    type="button"
                    onClick={handleRemoveLogo}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--loss)] hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Retirer le logo
                  </button>
                )}
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setLogoFile(file);
                  setRemoveLogo(false);
                  setLogoPreview(URL.createObjectURL(file));
                }}
                className="block w-full text-xs text-[var(--text-secondary)] file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--brand-secondary)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white cursor-pointer"
              />
            </div>
          </div>

          {!cloudinaryReady && (
            <div className="rounded-xl border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] p-3 text-xs text-[var(--brand-gold)] flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Cloudinary n’est pas encore configuré dans <code>/backend/.env</code>. L’upload de
                fichier nécessite vos clés Cloudinary, ou vous pouvez coller une URL d’image
                publique ci-dessous.
              </span>
            </div>
          )}

          <Input
            id="st-logo-url"
            label="Ou URL directe du logo (optionnel)"
            type="url"
            value={logoUrlInput}
            onChange={(e) => {
              const val = e.target.value;
              setLogoUrlInput(val);
              setLogoFile(null);
              setRemoveLogo(false);
              setLogoPreview(val.trim() || null);
            }}
            placeholder="https://exemple.com/logo.png"
          />
        </div>
      </Card>

      {/* Appearance & Customization Mode */}
      <Card className="p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-lg bg-indigo-500/12 text-indigo-600 flex items-center justify-center">
              <Palette className="h-4.5 w-4.5" />
            </span>
            Apparence & Mode de Personnalisation
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Activez le mode personnalisé (cartes de packs colorées par palier et ambiances
            visuelles enrichies) sur l’espace de votre choix. Le style Standard reste celui par
            défaut.
          </p>
        </div>

        {/* 4 Quick Presets */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              id: 'standard',
              label: 'Standard',
              desc: 'Style épuré par défaut',
              client: false,
              admin: false,
            },
            {
              id: 'admin',
              label: 'Admin uniquement',
              desc: 'Console claire & colorée',
              client: false,
              admin: true,
            },
            {
              id: 'client',
              label: 'Client uniquement',
              desc: 'Packs colorés & fond doux',
              client: true,
              admin: false,
            },
            {
              id: 'both',
              label: 'Client & Admin',
              desc: 'Personnalisé partout',
              client: true,
              admin: true,
            },
          ].map((preset) => {
            const active =
              customStyleClient === preset.client && customStyleAdmin === preset.admin;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setCustomStyleClient(preset.client);
                  setCustomStyleAdmin(preset.admin);
                }}
                className={`relative rounded-2xl border-2 p-3.5 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--brand-secondary)] bg-[var(--brand-secondary-soft)] shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                }`}
              >
                {active && (
                  <span className="absolute right-2.5 top-2.5 h-5 w-5 rounded-full bg-[var(--brand-secondary)] text-white flex items-center justify-center">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                )}
                <p className="text-xs font-bold text-[var(--text-primary)] pr-6">{preset.label}</p>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{preset.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Independent Toggles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 cursor-pointer">
            <div>
              <p className="text-sm font-bold text-[var(--text-primary)]">
                Espace Client & Cartes Packs colorées
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Dégradés harmonisés par palier sur les cartes Starter à Diamond et fond perlé.
              </p>
            </div>
            <input
              type="checkbox"
              checked={customStyleClient}
              onChange={(e) => setCustomStyleClient(e.target.checked)}
              className="h-5 w-5 accent-emerald-600 cursor-pointer shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 cursor-pointer">
            <div>
              <p className="text-sm font-bold text-[var(--text-primary)]">
                Console Admin enrichie
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Sidebar claire colorée, KPIs vibrants et cartes de packs teintées.
              </p>
            </div>
            <input
              type="checkbox"
              checked={customStyleAdmin}
              onChange={(e) => setCustomStyleAdmin(e.target.checked)}
              className="h-5 w-5 accent-blue-600 cursor-pointer shrink-0"
            />
          </label>
        </div>

        {/* Default Simulator Pack on Landing Page */}
        <div className="pt-5 border-t border-[var(--border-subtle)] space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                <span className="h-7 w-7 rounded-lg bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] flex items-center justify-center">
                  <TrendingUp className="h-4 w-4" />
                </span>
                Simulateur de la page d’accueil — Pack par défaut
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Sélectionnez le pack présélectionné par défaut dans le simulateur sur la page
                d’accueil publique.
              </p>
            </div>

            {availablePacks.length > 0 && (
              <div className="sm:w-60">
                <label htmlFor="st-sim-pack" className="sr-only">
                  Pack par défaut du simulateur
                </label>
                <select
                  id="st-sim-pack"
                  value={defaultSimulatorPackSlug}
                  onChange={(e) => setDefaultSimulatorPackSlug(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none cursor-pointer"
                >
                  {availablePacks.map((pack) => (
                    <option key={pack.id || pack.slug} value={pack.slug}>
                      {pack.name} — {formatFCFA(pack.price)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {availablePacks.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {availablePacks.map((pack) => {
                const selected = defaultSimulatorPackSlug === pack.slug;
                return (
                  <button
                    key={pack.id || pack.slug}
                    type="button"
                    onClick={() => setDefaultSimulatorPackSlug(pack.slug)}
                    className={`relative rounded-xl border-2 p-3 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] shadow-xs'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {selected && (
                      <span className="absolute right-2 top-2 h-4 w-4 rounded-full bg-[var(--brand-primary)] text-white flex items-center justify-center">
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                    )}
                    <div className="flex items-center gap-1.5 pr-4">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: pack.badgeColor || '#10B981' }}
                      />
                      <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {pack.name.replace('Nova ', '')}
                      </p>
                    </div>
                    <p className="mt-1 text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
                      {formatFCFA(pack.price)}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </Card>

      {/* Withdrawal Rules & Aggregator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-lg bg-[var(--gain-bg)] text-[var(--gain)] flex items-center justify-center">
              <Wallet className="h-4.5 w-4.5" />
            </span>
            Règles de retrait
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              id="st-min"
              label="Minimum (FCFA)"
              type="number"
              min="0"
              value={minWithdrawal}
              onChange={(e) => setMinWithdrawal(e.target.value)}
              className="tabular-nums"
            />
            <Input
              id="st-max"
              label="Max / jour"
              type="number"
              min="1"
              value={maxWithdrawalsPerDay}
              onChange={(e) => setMaxWithdrawalsPerDay(e.target.value)}
              className="tabular-nums"
            />
            <Input
              id="st-fee"
              label="Frais (%)"
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={withdrawalFeePercent}
              onChange={(e) => setWithdrawalFeePercent(e.target.value)}
              className="tabular-nums"
            />
          </div>

          <WithdrawalServiceControl compact />
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-lg bg-[var(--brand-secondary-soft)] text-[var(--brand-secondary)] flex items-center justify-center">
              <CreditCard className="h-4.5 w-4.5" />
            </span>
            Agrégateur Mobile Money
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Sélectionnez l’agrégateur actif pour les dépôts Orange Money & MTN MoMo.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {['SANDBOX', 'CAMPAY', 'NOTCHPAY', 'FAPSHI'].map((agg) => (
              <button
                key={agg}
                type="button"
                onClick={() => setPaymentAggregator(agg)}
                className={`rounded-xl border-2 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                  paymentAggregator === agg
                    ? 'border-[var(--brand-secondary)] bg-[var(--brand-secondary-soft)] text-[var(--brand-secondary)] shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {agg}
              </button>
            ))}
          </div>

          {integrations && (
            <div className="pt-3 border-t border-[var(--border-subtle)] grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
              {[
                { label: 'Cloudinary', ok: integrations.cloudinaryConfigured },
                { label: 'Green API', ok: integrations.greenApiConfigured },
                { label: 'CamPay', ok: integrations.campayConfigured },
                { label: 'NotchPay', ok: integrations.notchpayConfigured },
                { label: 'Fapshi', ok: integrations.fapshiConfigured },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
                >
                  <span className="font-medium text-[var(--text-secondary)]">{item.label}</span>
                  <span
                    className={`font-bold ${
                      item.ok ? 'text-[var(--gain)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {item.ok ? 'Prêt' : 'Non config.'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* WhatsApp Green API Admin Numbers */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] flex items-center gap-2.5">
              <span className="h-8 w-8 rounded-lg bg-[#16A34A]/15 text-[#16A34A] flex items-center justify-center">
                <MessageCircle className="h-4.5 w-4.5" />
              </span>
              Notifications WhatsApp Admin (Green API)
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Format cible Green API : <span className="font-mono">237XXXXXXXXX@c.us</span>
            </p>
          </div>

          <Button
            size="sm"
            loading={testingWa}
            onClick={handleTestWhatsApp}
            className="!bg-[#16A34A] hover:!bg-[#15803D] !text-white !border-transparent"
          >
            <Send className="h-3.5 w-3.5" />
            {testingWa ? 'Envoi test...' : 'Envoyer un message test WhatsApp'}
          </Button>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {whatsappNumbers.map((num) => (
            <div
              key={num}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--gain-border)] bg-[var(--gain-bg)] px-3 py-2 text-xs"
            >
              <span className="font-mono font-bold text-[var(--gain)]">{num}@c.us</span>
              <button
                type="button"
                onClick={() => handleRemoveWaNumber(num)}
                className="text-[var(--text-muted)] hover:text-[var(--loss)] cursor-pointer"
                aria-label={`Supprimer ${num}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex gap-2 max-w-sm">
          <input
            type="tel"
            value={newWaNumber}
            onChange={(e) => setNewWaNumber(e.target.value)}
            placeholder="Ajouter un numéro (ex: 656232129)"
            className="flex-1 min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] tabular-nums focus:border-[var(--brand-primary)] focus:outline-none"
          />
          <Button variant="secondary" size="sm" onClick={handleAddWaNumber}>
            <Plus className="h-3.5 w-3.5" />
            Ajouter
          </Button>
        </div>
      </Card>

      <ConfirmModal
        open={confirmSaveOpen}
        tone={maintenanceMode ? 'warning' : 'info'}
        title="Enregistrer les paramètres globaux ?"
        description={
          maintenanceMode
            ? 'Attention : le mode Maintenance est activé et bloquera les opérations clients.'
            : 'Les modifications seront appliquées immédiatement sur toute la plateforme.'
        }
        details={[
          { label: 'Nom plateforme', value: siteName.trim() },
          { label: 'Mode Maintenance', value: maintenanceMode ? 'Activé' : 'Désactivé' },
          {
            label: 'Personnalisation',
            value:
              customStyleClient && customStyleAdmin
                ? 'Client & Admin'
                : customStyleClient
                  ? 'Client uniquement'
                  : customStyleAdmin
                    ? 'Admin uniquement'
                    : 'Standard',
          },
          {
            label: 'Pack simulateur par défaut',
            value:
              availablePacks.find((p) => p.slug === defaultSimulatorPackSlug)?.name ||
              defaultSimulatorPackSlug,
          },
          { label: 'Agrégateur', value: paymentAggregator },
          { label: 'Retrait minimum', value: `${minWithdrawal} FCFA` },
        ]}
        confirmLabel="Enregistrer"
        loading={saving}
        onConfirm={executeSaveSettings}
        onCancel={() => {
          if (!saving) setConfirmSaveOpen(false);
        }}
      />
    </form>
  );
}
