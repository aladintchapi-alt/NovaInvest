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
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import ConfirmModal from '../../components/ui/ConfirmModal.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import Input from '../../components/ui/Input.jsx';
import PackIcon from '../../components/ui/PackIcon.jsx';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';
import { formatFCFA, getApiErrorMessage } from '../../utils/format.js';
import { getPackCardClasses } from '../../utils/packTheme.js';

const EMPTY_FORM = {
  name: '',
  price: '3000',
  bonusPercent: '300',
  durationDays: '48',
  dailyClicksRequired: '6',
  clickCooldownHours: '4',
  referralBonus: '500',
  badgeColor: '#059669',
  displayOrder: '0',
  description: '',
  isActive: true,
};

export default function AdminPacksPage() {
  const { settings } = useSiteSettings();
  const customAdminStyle = Boolean(settings?.customStyleAdmin);
  const [packs, setPacks] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPack, setEditingPack] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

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
      badgeColor: pack.badgeColor || '#059669',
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

  function handleTogglePack(pack) {
    const willActivate = !pack.isActive;
    setConfirmState({
      tone: 'warning',
      title: willActivate ? 'Activer ce pack ?' : 'Désactiver ce pack ?',
      description: willActivate
        ? 'Ce pack deviendra immédiatement visible et disponible à la souscription côté client.'
        : 'Ce pack ne sera plus proposé aux nouvelles souscriptions clients.',
      details: [
        { label: 'Pack', value: pack.name },
        { label: 'Prix', value: formatFCFA(pack.price) },
        { label: 'Statut actuel', value: pack.isActive ? 'Actif' : 'Inactif' },
      ],
      confirmLabel: willActivate ? 'Activer le pack' : 'Désactiver le pack',
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await api.patch(`/admin/packs/${pack.id}/toggle`);
          toast.success(willActivate ? 'Pack activé.' : 'Pack désactivé.');
          setConfirmState(null);
          await fetchPacks();
        } catch (err) {
          toast.error(getApiErrorMessage(err, 'Impossible de changer le statut.'));
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  }

  function handleDeletePack(pack) {
    setConfirmState({
      tone: 'danger',
      title: 'Supprimer définitivement ce pack ?',
      description: 'Cette action est irréversible. Les packs déjà liés à des souscriptions peuvent être refusés par le serveur.',
      details: [
        { label: 'Pack', value: pack.name },
        { label: 'Prix', value: formatFCFA(pack.price) },
        { label: 'Souscriptions liées', value: String(pack._count?.subscriptions ?? 0) },
      ],
      confirmLabel: 'Supprimer définitivement',
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await api.delete(`/admin/packs/${pack.id}`);
          toast.success('Pack supprimé.');
          setConfirmState(null);
          await fetchPacks();
        } catch (err) {
          toast.error(getApiErrorMessage(err, 'Suppression impossible.'));
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div>
          <Badge tone="blue">Catalogue d’offres</Badge>
          <h1 className="mt-2.5 font-display text-3xl font-bold text-[var(--text-primary)]">
            Gestion des Packs
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Configurez les montants, rendements, règles de clics et visuels Cloudinary.
          </p>
        </div>

        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Nouveau Pack
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {packs.map((pack) => {
            const packTheme = getPackCardClasses(pack, customAdminStyle);
            return (
              <Card
                key={pack.id}
                interactive
                className={`p-5 flex flex-col justify-between ${packTheme.card} ${
                  pack.isActive ? '' : 'opacity-70'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <PackIcon pack={pack} size="md" className={packTheme.iconFrame} />
                      <div className="min-w-0">
                        <h2 className="truncate font-display text-lg font-bold text-[var(--text-primary)]">
                          {pack.name}
                        </h2>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Ordre #{pack.displayOrder} • {pack._count?.subscriptions ?? 0}{' '}
                          souscription(s)
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleTogglePack(pack)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border cursor-pointer transition-colors ${
                        pack.isActive
                          ? 'bg-[var(--gain-bg)] text-[var(--gain)] border-[var(--gain-border)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                      }`}
                    >
                      <Power className="h-3 w-3" />
                      {pack.isActive ? 'Actif' : 'Inactif'}
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                    <div className={`rounded-xl p-2.5 border ${packTheme.inset}`}>
                      <span className="text-[var(--text-muted)]">Prix</span>
                      <p className="mt-0.5 font-bold text-[var(--text-primary)] tabular-nums">
                        {formatFCFA(pack.price)}
                      </p>
                    </div>
                    <div className={`rounded-xl p-2.5 border ${packTheme.inset}`}>
                      <span className="text-[var(--text-muted)]">
                        Retour (+{pack.bonusPercent}%)
                      </span>
                      <p className="mt-0.5 font-bold text-[var(--brand-gold)] tabular-nums">
                        {formatFCFA(pack.totalExpectedReturn)}
                      </p>
                    </div>
                    <div className={`rounded-xl p-2.5 border ${packTheme.inset}`}>
                      <span className="text-[var(--text-muted)]">Gain / jour</span>
                      <p className="mt-0.5 font-bold text-[var(--gain)] tabular-nums">
                        {formatFCFA(pack.dailyReward)}
                      </p>
                    </div>
                    <div className={`rounded-xl p-2.5 border ${packTheme.inset}`}>
                      <span className="text-[var(--text-muted)]">Parrainage</span>
                      <p className="mt-0.5 font-bold text-[var(--brand-gold)] tabular-nums">
                        +{formatFCFA(pack.referralBonus)}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                    {pack.durationDays}j • {pack.dailyClicksRequired} clics/j • Cooldown{' '}
                    {pack.clickCooldownHours}h ({pack.maxTotalClicks} clics)
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openEditModal(pack)}
                    className="flex-1"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-[var(--brand-secondary)]" />
                    Modifier
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleDeletePack(pack)}
                    aria-label={`Supprimer ${pack.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Pack Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="w-full max-w-2xl my-8"
            >
              <Card className="p-6 relative shadow-2xl">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Fermer"
                  className="absolute right-4 top-4 rounded-xl p-2 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>

                <Badge tone="blue">{editingPack ? 'Édition' : 'Création'}</Badge>
                <h2 className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)]">
                  {editingPack ? `Modifier — ${editingPack.name}` : 'Créer un nouveau pack'}
                </h2>

                <form onSubmit={handleSavePack} className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      id="pk-name"
                      label="Nom du pack"
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      placeholder="ex: Nova Elite"
                    />
                    <Input
                      id="pk-price"
                      label="Prix (FCFA)"
                      type="number"
                      min="100"
                      value={form.price}
                      onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                      className="tabular-nums"
                    />
                    <Input
                      id="pk-bonus"
                      label="Bonus (%)"
                      type="number"
                      min="1"
                      value={form.bonusPercent}
                      onChange={(e) => setForm((f) => ({ ...f, bonusPercent: e.target.value }))}
                      className="tabular-nums"
                    />
                    <Input
                      id="pk-duration"
                      label="Durée (jours)"
                      type="number"
                      min="1"
                      value={form.durationDays}
                      onChange={(e) => setForm((f) => ({ ...f, durationDays: e.target.value }))}
                      className="tabular-nums"
                    />
                    <Input
                      id="pk-clicks"
                      label="Clics / jour"
                      type="number"
                      min="1"
                      value={form.dailyClicksRequired}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, dailyClicksRequired: e.target.value }))
                      }
                      className="tabular-nums"
                    />
                    <Input
                      id="pk-cooldown"
                      label="Délai cooldown (h)"
                      type="number"
                      min="1"
                      value={form.clickCooldownHours}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, clickCooldownHours: e.target.value }))
                      }
                      className="tabular-nums"
                    />
                    <Input
                      id="pk-ref"
                      label="Bonus parrainage (FCFA)"
                      type="number"
                      min="0"
                      value={form.referralBonus}
                      onChange={(e) => setForm((f) => ({ ...f, referralBonus: e.target.value }))}
                      className="tabular-nums"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="pk-color"
                          className="block text-xs font-semibold text-[var(--text-primary)]"
                        >
                          Couleur
                        </label>
                        <input
                          id="pk-color"
                          type="color"
                          value={form.badgeColor}
                          onChange={(e) => setForm((f) => ({ ...f, badgeColor: e.target.value }))}
                          className="h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 cursor-pointer"
                        />
                      </div>
                      <Input
                        id="pk-order"
                        label="Ordre"
                        type="number"
                        min="0"
                        value={form.displayOrder}
                        onChange={(e) => setForm((f) => ({ ...f, displayOrder: e.target.value }))}
                        className="tabular-nums"
                      />
                    </div>
                  </div>

                  {/* Cloudinary Image Upload + Preview */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt="Aperçu pack"
                        className="h-16 w-16 rounded-xl object-cover border border-[var(--border-subtle)] shrink-0"
                      />
                    ) : (
                      <div className="h-16 w-16 rounded-xl border border-dashed border-[var(--border-strong)] flex items-center justify-center text-[var(--text-muted)] shrink-0">
                        <ImagePlus className="h-6 w-6" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                        Icône / Image du pack (Cloudinary)
                      </label>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handleFileChange}
                        className="block w-full text-xs text-[var(--text-secondary)] file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--brand-secondary)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Real-time Calculator */}
                  <div className="rounded-2xl border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] p-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[var(--brand-gold)]">
                      <Calculator className="h-4 w-4" />
                      <span>Calculateur temps réel (Capital + Bonus)</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                      <div>
                        <span className="text-[var(--text-secondary)]">Total attendu</span>
                        <p className="font-bold text-[var(--text-primary)]">
                          {formatFCFA(liveCalc.totalReturn)}
                        </p>
                      </div>
                      <div>
                        <span className="text-[var(--text-secondary)]">Profit net</span>
                        <p className="font-bold text-[var(--gain)]">
                          +{formatFCFA(liveCalc.netProfit)}
                        </p>
                      </div>
                      <div>
                        <span className="text-[var(--text-secondary)]">Gain / jour</span>
                        <p className="font-bold text-[var(--brand-gold)]">
                          {formatFCFA(liveCalc.dailyReward)}
                        </p>
                      </div>
                      <div>
                        <span className="text-[var(--text-secondary)]">
                          Gain / clic ({liveCalc.totalClicks})
                        </span>
                        <p className="font-bold text-[var(--text-primary)]">
                          {formatFCFA(liveCalc.clickReward)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <Button variant="secondary" onClick={() => setModalOpen(false)}>
                      Annuler
                    </Button>
                    <Button type="submit" loading={saving}>
                      {saving
                        ? 'Enregistrement...'
                        : editingPack
                          ? 'Enregistrer'
                          : 'Créer le pack'}
                    </Button>
                  </div>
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
