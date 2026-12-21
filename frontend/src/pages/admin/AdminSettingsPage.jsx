import {
  CreditCard,
  ImagePlus,
  MessageCircle,
  Plus,
  Save,
  Send,
  ShieldAlert,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import {
  getApiErrorMessage,
  isValidCameroonPhone,
  normalizeCameroonPhone,
} from '../../utils/format.js';

const DEFAULT_WHATSAPP_NUMBERS = ['237656232129', '237698663317', '237690145472'];

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingWa, setTestingWa] = useState(false);

  const [siteName, setSiteName] = useState('NovaInvest');
  const [announcementBanner, setAnnouncementBanner] = useState('');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [minWithdrawal, setMinWithdrawal] = useState('1000');
  const [maxWithdrawalsPerDay, setMaxWithdrawalsPerDay] = useState('2');
  const [withdrawalFeePercent, setWithdrawalFeePercent] = useState('0');
  const [paymentAggregator, setPaymentAggregator] = useState('SANDBOX');
  const [whatsappNumbers, setWhatsappNumbers] = useState(DEFAULT_WHATSAPP_NUMBERS);
  const [newWaNumber, setNewWaNumber] = useState('');

  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [integrations, setIntegrations] = useState(null);

  useEffect(() => {
    let active = true;

    api
      .get('/admin/settings')
      .then(({ data }) => {
        if (!active) return;
        const s = data.data.settings;
        setIntegrations(data.data.integrations || null);
        setSiteName(s.siteName || 'NovaInvest');
        setAnnouncementBanner(s.announcementBanner || '');
        setMaintenanceMode(Boolean(s.maintenanceMode));
        setMinWithdrawal(String(s.minWithdrawal ?? '1000'));
        setMaxWithdrawalsPerDay(String(s.maxWithdrawalsPerDay ?? '2'));
        setWithdrawalFeePercent(String(s.withdrawalFeePercent ?? '0'));
        setPaymentAggregator(s.paymentAggregator || 'SANDBOX');
        setLogoPreview(s.logoUrl || null);
        if (Array.isArray(s.whatsappAdminNumbers) && s.whatsappAdminNumbers.length > 0) {
          setWhatsappNumbers(s.whatsappAdminNumbers);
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
  }, []);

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

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('siteName', siteName.trim());
      fd.append('announcementBanner', announcementBanner);
      fd.append('maintenanceMode', String(maintenanceMode));
      fd.append('minWithdrawal', minWithdrawal);
      fd.append('maxWithdrawalsPerDay', maxWithdrawalsPerDay);
      fd.append('withdrawalFeePercent', withdrawalFeePercent);
      fd.append('paymentAggregator', paymentAggregator);
      fd.append('whatsappAdminNumbers', JSON.stringify(whatsappNumbers));
      if (logoFile) {
        fd.append('logo', logoFile);
      }

      const { data } = await api.put('/admin/settings', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setLogoPreview(data.data.settings.logoUrl || logoPreview);
      setLogoFile(null);
      toast.success('Paramètres globaux enregistrés.');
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
        <div className="h-44 rounded-3xl bg-slate-900/70 animate-pulse" />
        <div className="h-44 rounded-3xl bg-slate-900/70 animate-pulse" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Paramètres Globaux
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Identité, retraits, notifications WhatsApp Green API et agrégateur Mobile Money.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg hover:brightness-110 disabled:opacity-60 cursor-pointer"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Enregistrement...' : 'Enregistrer tout'}
        </button>
      </div>

      {/* Identity & Maintenance */}
      <section className="bank-surface p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
          <ShieldAlert className="h-4.5 w-4.5 text-amber-400" />
          Identité & Maintenance
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-300 mb-1">Nom de la plateforme</label>
            <input
              type="text"
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-white">Mode Maintenance</p>
              <p className="text-[11px] text-slate-400">
                Bloque les opérations clients (hors admins)
              </p>
            </div>
            <input
              type="checkbox"
              checked={maintenanceMode}
              onChange={(e) => setMaintenanceMode(e.target.checked)}
              className="h-5 w-5 accent-amber-400 cursor-pointer"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-300 mb-1">
            Bannière d’annonce (affichée sur le tableau de bord client)
          </label>
          <textarea
            rows={2}
            value={announcementBanner}
            onChange={(e) => setAnnouncementBanner(e.target.value)}
            placeholder="Message d'information affiché aux utilisateurs..."
            className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-2xl border border-white/10 bg-slate-900/60 p-4">
          {logoPreview ? (
            <img
              src={logoPreview}
              alt="Logo plateforme"
              className="h-14 w-14 rounded-xl object-cover border border-white/15"
            />
          ) : (
            <div className="h-14 w-14 rounded-xl border border-dashed border-white/15 flex items-center justify-center text-slate-500">
              <ImagePlus className="h-5 w-5" />
            </div>
          )}
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-200 mb-1">
              Logo du site (Cloudinary)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setLogoFile(file);
                setLogoPreview(URL.createObjectURL(file));
              }}
              className="block w-full text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-amber-400 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-950 cursor-pointer"
            />
          </div>
        </div>
      </section>

      {/* Withdrawal Rules & Aggregator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bank-surface p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Wallet className="h-4.5 w-4.5 text-emerald-400" />
            Règles de retrait
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Minimum (FCFA)</label>
              <input
                type="number"
                min="0"
                value={minWithdrawal}
                onChange={(e) => setMinWithdrawal(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3 py-2.5 text-sm text-white tabular-nums focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Max / jour</label>
              <input
                type="number"
                min="1"
                value={maxWithdrawalsPerDay}
                onChange={(e) => setMaxWithdrawalsPerDay(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3 py-2.5 text-sm text-white tabular-nums focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Frais (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={withdrawalFeePercent}
                onChange={(e) => setWithdrawalFeePercent(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3 py-2.5 text-sm text-white tabular-nums focus:outline-none"
              />
            </div>
          </div>
        </section>

        <section className="bank-surface p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <CreditCard className="h-4.5 w-4.5 text-amber-400" />
            Agrégateur Mobile Money
          </h2>
          <p className="text-xs text-slate-400">
            Sélectionnez l’agrégateur actif pour les dépôts Orange Money & MTN MoMo.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {['SANDBOX', 'CAMPAY', 'NOTCHPAY', 'FAPSHI'].map((agg) => (
              <button
                key={agg}
                type="button"
                onClick={() => setPaymentAggregator(agg)}
                className={`rounded-xl border py-2.5 text-xs font-bold transition cursor-pointer ${
                  paymentAggregator === agg
                    ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                    : 'border-white/10 bg-slate-900/70 text-slate-400 hover:text-white'
                }`}
              >
                {agg}
              </button>
            ))}
          </div>

          {integrations && (
            <div className="pt-3 border-t border-[#22262C] grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
              {[
                { label: 'Cloudinary', ok: integrations.cloudinaryConfigured },
                { label: 'Green API', ok: integrations.greenApiConfigured },
                { label: 'CamPay', ok: integrations.campayConfigured },
                { label: 'NotchPay', ok: integrations.notchpayConfigured },
                { label: 'Fapshi', ok: integrations.fapshiConfigured },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between rounded-[6px] border border-[#22262C] bg-[#0A0B0D] px-2.5 py-1.5"
                >
                  <span className="text-[#8A8F98]">{item.label}</span>
                  <span className={item.ok ? 'text-[#2FBF8F]' : 'text-[#5C616A]'}>
                    {item.ok ? 'Prêt' : 'Non configuré'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* WhatsApp Green API Admin Numbers */}
      <section className="bank-surface p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <MessageCircle className="h-4.5 w-4.5 text-emerald-400" />
              Notifications WhatsApp Admin (Green API)
            </h2>
            <p className="text-xs text-slate-400">
              Format cible Green API : <span className="font-mono">237XXXXXXXXX@c.us</span>
            </p>
          </div>

          <button
            type="button"
            disabled={testingWa}
            onClick={handleTestWhatsApp}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-60 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            {testingWa ? 'Envoi test...' : 'Envoyer un message test WhatsApp'}
          </button>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {whatsappNumbers.map((num) => (
            <div
              key={num}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2 text-xs"
            >
              <span className="font-mono text-emerald-300">{num}@c.us</span>
              <button
                type="button"
                onClick={() => handleRemoveWaNumber(num)}
                className="text-slate-400 hover:text-rose-400 cursor-pointer"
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
            className="flex-1 rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2 text-xs text-white tabular-nums focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddWaNumber}
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-700 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Ajouter
          </button>
        </div>
      </section>
    </form>
  );
}
