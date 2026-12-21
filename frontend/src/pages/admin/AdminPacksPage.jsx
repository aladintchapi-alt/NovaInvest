import { AnimatePresence, motion } from 'framer-motion';
import {
  Calculator,
  Edit3,
  ImagePlus,
  Plus,
  Power,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import { formatFCFA, getApiErrorMessage } from '../../utils/format.js';

const EMPTY_FORM = {
  name: '',
  price: '3000',
  bonusPercent: '300',
  durationDays: '48',
  dailyClicksRequired: '6',
  clickCooldownHours: '4',
  referralBonus: '500',
  badgeColor: '#10B981',
  displayOrder: '0',
  description: '',
  isActive: true,
};

export default function AdminPacksPage() {
  const [packs, setPacks] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPack, setEditingPack] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchPacks = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/packs');
      setPacks(data.data.packs || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Impossible de charger les packs.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    api
      .get('/admin/packs')
      .then(({ data }) => {
        if (active) setPacks(data.data.packs || []);
      })
      .catch((err) => {
        if (active) toast.error(getApiErrorMessage(err, 'Impossible de charger les packs.'));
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
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function openCreateModal() {
    setEditingPack(null);
    setForm({
      ...EMPTY_FORM,
      displayOrder: String(packs.length + 1),
    });
    setImageFile(null);
    setPreviewUrl(null);
    setModalOpen(true);
  }

  function openEditModal(pack) {
    setEditingPack(pack);
    setForm({
      name: pack.name,
      price: String(pack.price),
      bonusPercent: String(pack.bonusPercent),
      durationDays: String(pack.durationDays),
      dailyClicksRequired: String(pack.dailyClicksRequired),
      clickCooldownHours: String(pack.clickCooldownHours),
      referralBonus: String(pack.referralBonus),
      badgeColor: pack.badgeColor || '#10B981',
      displayOrder: String(pack.displayOrder ?? 0),
      description: pack.description || '',
      isActive: Boolean(pack.isActive),
    });
    setImageFile(null);
    setPreviewUrl(pack.imageUrl || null);
    setModalOpen(true);
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  const liveCalc = useMemo(() => {
    const price = Number(form.price) || 0;
    const bonusPercent = Number(form.bonusPercent) || 0;
    const durationDays = Math.max(1, Number(form.durationDays) || 1);
    const dailyClicks = Math.max(1, Number(form.dailyClicksRequired) || 1);

    const totalReturn = price * (1 + bonusPercent / 100);
    const netProfit = totalReturn - price;
    const dailyReward = totalReturn / durationDays;
    const clickReward = dailyReward / dailyClicks;
    const totalClicks = durationDays * dailyClicks;

    return {
      totalReturn,
      netProfit,
      dailyReward,
      clickReward,
      totalClicks,
    };
  }, [form.price, form.bonusPercent, form.durationDays, form.dailyClicksRequired]);

  async function handleSavePack(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Le nom du pack est requis.');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name.trim());
      fd.append('price', form.price);
      fd.append('bonusPercent', form.bonusPercent);
      fd.append('durationDays', form.durationDays);
      fd.append('dailyClicksRequired', form.dailyClicksRequired);
      fd.append('clickCooldownHours', form.clickCooldownHours);
      fd.append('referralBonus', form.referralBonus);
      fd.append('badgeColor', form.badgeColor);
      fd.append('displayOrder', form.displayOrder);
      fd.append('description', form.description);
      fd.append('isActive', String(form.isActive));
      if (imageFile) {
        fd.append('image', imageFile);
      }

      const config = { headers: { 'Content-Type': 'multipart/form-data' } };
      if (editingPack) {
        await api.put(`/admin/packs/${editingPack.id}`, fd, config);
        toast.success('Pack mis à jour.');
      } else {
        await api.post('/admin/packs', fd, config);
        toast.success('Nouveau pack créé.');
      }

      setModalOpen(false);
      await fetchPacks();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Erreur lors de la sauvegarde du pack.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePack(pack) {
    try {
      await api.patch(`/admin/packs/${pack.id}/toggle`);
      toast.success(pack.isActive ? 'Pack désactivé.' : 'Pack activé.');
      await fetchPacks();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Impossible de changer le statut.'));
    }
  }

  async function handleDeletePack(pack) {
    if (!window.confirm(`Supprimer définitivement "${pack.name}" ?`)) return;
    try {
      await api.delete(`/admin/packs/${pack.id}`);
      toast.success('Pack supprimé.');
      await fetchPacks();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Suppression impossible.'));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Gestion des Packs
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Configurez les montants, rendements, règles de clics et visuels Cloudinary.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 hover:brightness-110 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nouveau Pack
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-60 rounded-3xl bg-slate-900/70 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {packs.map((pack) => (
            <article
              key={pack.id}
              className={`bank-surface p-5 flex flex-col justify-between ${
                pack.isActive ? '' : 'opacity-65 border-[#30353D]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {pack.imageUrl ? (
                      <img
                        src={pack.imageUrl}
                        alt={pack.name}
                        className="h-11 w-11 rounded-xl object-cover border border-white/15"
                      />
                    ) : (
                      <div
                        className="h-11 w-11 rounded-xl flex items-center justify-center border border-white/15 bg-slate-900"
                        style={{ color: pack.badgeColor || '#10B981' }}
                      >
                        <span
                          className="h-4 w-4 rounded-full"
                          style={{ backgroundColor: pack.badgeColor || '#10B981' }}
                        />
                      </div>
                    )}
                    <div>
                      <h2 className="font-display text-base font-bold text-white">
                        {pack.name}
                      </h2>
                      <p className="text-[11px] text-slate-400">
                        Ordre #{pack.displayOrder} • {pack._count?.subscriptions ?? 0} souscription(s)
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTogglePack(pack)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border cursor-pointer ${
                      pack.isActive
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : 'bg-slate-800 text-slate-400 border-white/10'
                    }`}
                  >
                    <Power className="h-3 w-3" />
                    {pack.isActive ? 'Actif' : 'Inactif'}
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-slate-900/70 p-2.5 border border-white/5">
                    <span className="text-slate-400">Prix</span>
                    <p className="mt-0.5 font-bold text-white tabular-nums">
                      {formatFCFA(pack.price)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-900/70 p-2.5 border border-white/5">
                    <span className="text-slate-400">Retour (+{pack.bonusPercent}%)</span>
                    <p className="mt-0.5 font-bold text-amber-300 tabular-nums">
                      {formatFCFA(pack.totalExpectedReturn)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-900/70 p-2.5 border border-white/5">
                    <span className="text-slate-400">Gain / jour</span>
                    <p className="mt-0.5 font-bold text-emerald-400 tabular-nums">
                      {formatFCFA(pack.dailyReward)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-900/70 p-2.5 border border-white/5">
                    <span className="text-slate-400">Parrainage</span>
                    <p className="mt-0.5 font-bold text-amber-300 tabular-nums">
                      +{formatFCFA(pack.referralBonus)}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-[11px] text-slate-400 tabular-nums">
                  {pack.durationDays}j • {pack.dailyClicksRequired} clics/j • Cooldown{' '}
                  {pack.clickCooldownHours}h ({pack.maxTotalClicks} clics)
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(pack)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-white hover:border-amber-400/40 cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5 text-amber-400" />
                  Modifier
                </button>
                <button
                  type="button"
                  onClick={() => handleDeletePack(pack)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit Pack Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              className="w-full max-w-2xl bank-surface p-6 relative my-8"
            >
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              <h2 className="font-display text-xl font-bold text-white">
                {editingPack ? `Modifier — ${editingPack.name}` : 'Créer un nouveau pack'}
              </h2>

              <form onSubmit={handleSavePack} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Nom du pack</label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      placeholder="ex: Nova Elite"
                      className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500/60 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Prix (FCFA)</label>
                    <input
                      type="number"
                      min="100"
                      value={form.price}
                      onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                      className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white tabular-nums focus:border-emerald-500/60 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Bonus (%)</label>
                    <input
                      type="number"
                      min="1"
                      value={form.bonusPercent}
                      onChange={(e) => setForm((f) => ({ ...f, bonusPercent: e.target.value }))}
                      className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white tabular-nums focus:border-emerald-500/60 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Durée (jours)</label>
                    <input
                      type="number"
                      min="1"
                      value={form.durationDays}
                      onChange={(e) => setForm((f) => ({ ...f, durationDays: e.target.value }))}
                      className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white tabular-nums focus:border-emerald-500/60 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Clics / jour</label>
                    <input
                      type="number"
                      min="1"
                      value={form.dailyClicksRequired}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, dailyClicksRequired: e.target.value }))
                      }
                      className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white tabular-nums focus:border-emerald-500/60 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Délai cooldown (h)</label>
                    <input
                      type="number"
                      min="1"
                      value={form.clickCooldownHours}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, clickCooldownHours: e.target.value }))
                      }
                      className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white tabular-nums focus:border-emerald-500/60 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-300 mb-1">
                      Bonus parrainage (FCFA)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.referralBonus}
                      onChange={(e) => setForm((f) => ({ ...f, referralBonus: e.target.value }))}
                      className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white tabular-nums focus:border-emerald-500/60 focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">Couleur badge</label>
                      <input
                        type="color"
                        value={form.badgeColor}
                        onChange={(e) => setForm((f) => ({ ...f, badgeColor: e.target.value }))}
                        className="h-10 w-full rounded-xl border border-white/10 bg-slate-950/75 p-1 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">Ordre</label>
                      <input
                        type="number"
                        min="0"
                        value={form.displayOrder}
                        onChange={(e) => setForm((f) => ({ ...f, displayOrder: e.target.value }))}
                        className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3 py-2 text-sm text-white tabular-nums focus:border-emerald-500/60 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Cloudinary Image Upload + Preview */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-2xl border border-white/10 bg-slate-900/60 p-3.5">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Aperçu pack"
                      className="h-16 w-16 rounded-xl object-cover border border-white/15 shrink-0"
                    />
                  ) : (
                    <div className="h-16 w-16 rounded-xl border border-dashed border-white/15 flex items-center justify-center text-slate-500 shrink-0">
                      <ImagePlus className="h-6 w-6" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <label className="block text-xs font-medium text-slate-200 mb-1">
                      Icône / Image du pack (Cloudinary)
                    </label>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleFileChange}
                      className="block w-full text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-amber-400 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-950 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Real-time Calculator */}
                <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                    <Calculator className="h-4 w-4" />
                    <span>Calculateur temps réel (Capital + Bonus)</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                    <div>
                      <span className="text-slate-400">Total attendu</span>
                      <p className="font-bold text-white">{formatFCFA(liveCalc.totalReturn)}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Profit net</span>
                      <p className="font-bold text-emerald-400">+{formatFCFA(liveCalc.netProfit)}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Gain / jour</span>
                      <p className="font-bold text-amber-300">{formatFCFA(liveCalc.dailyReward)}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Gain / clic ({liveCalc.totalClicks})</span>
                      <p className="font-bold text-white">{formatFCFA(liveCalc.clickReward)}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/5 cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:brightness-110 disabled:opacity-60 cursor-pointer"
                  >
                    {saving ? 'Enregistrement...' : editingPack ? 'Enregistrer' : 'Créer le pack'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
