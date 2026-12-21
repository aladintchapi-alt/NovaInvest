import { CheckCircle2, Coins, Copy, Gift, Lock, Share2, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import api from '../../api/axios.js';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { EmptyState, Skeleton } from '../../components/ui/Feedback.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';
import { DEMO_REFERRALS } from '../../utils/demoData.js';
import { formatDateTime, formatFCFA, getApiErrorMessage } from '../../utils/format.js';
import { REFERENCE_PACKS } from '../../utils/packs.js';

export default function ReferralsPage() {
  const { isDemoMode } = useAuth();
  const { settings } = useSiteSettings();
  const [loading, setLoading] = useState(() => !isDemoMode);
  const [data, setData] = useState(() => (isDemoMode ? DEMO_REFERRALS : null));
  const [packs, setPacks] = useState(REFERENCE_PACKS);

  useEffect(() => {
    if (isDemoMode) return undefined;

    let active = true;

    async function fetchReferrals() {
      try {
        const [refRes, packsRes] = await Promise.all([
          api.get('/referrals/stats'),
          api.get('/packs').catch(() => null),
        ]);
        if (!active) return;

        setData(refRes.data.data);
        const apiPacks = packsRes?.data?.data?.packs;
        if (Array.isArray(apiPacks) && apiPacks.length > 0) {
          setPacks(apiPacks);
        }
      } catch (err) {
        if (active) {
          toast.error(getApiErrorMessage(err, 'Impossible de charger les données de parrainage.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchReferrals();
    return () => {
      active = false;
    };
  }, [isDemoMode]);

  const commissionByUserId = useMemo(() => {
    const map = new Map();
    for (const tx of data?.recentCommissions || []) {
      const refUserId = tx.metadata?.referredUserId;
      if (refUserId) {
        map.set(refUserId, tx.amount);
      }
    }
    return map;
  }, [data]);

  async function handleCopyLink() {
    if (!data?.referralLink) return;
    try {
      await navigator.clipboard.writeText(data.referralLink);
      toast.success('Lien de parrainage copié.');
    } catch {
      toast.error('Copie impossible.');
    }
  }

  function handleShareWhatsApp() {
    if (!data?.referralLink) return;
    const siteName = settings?.siteName || 'NovaInvest';
    const text = `Rejoignez ${siteName} avec mon lien de parrainage : ${data.referralLink}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const isUnlocked = data?.isUnlocked === true;
  const stats = data?.stats || {
    totalRegistered: 0,
    totalValidated: 0,
    totalPending: 0,
    totalCommissions: '0',
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <Badge tone="gold">
          <Gift className="h-3.5 w-3.5" />
          Primes d’introduction
        </Badge>
        <h1 className="mt-2.5 font-display text-3xl font-bold text-[var(--text-primary)]">
          Programme de parrainage
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          Recevez une prime immédiate dès qu’un filleul s’inscrit avec votre lien et active son
          premier contrat.
        </p>
      </div>

      {/* Lock / Active Link */}
      {!isUnlocked ? (
        <Card className="p-8 text-center">
          <div className="mx-auto h-13 w-13 rounded-2xl border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] flex items-center justify-center text-[var(--brand-gold)]">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold text-[var(--text-primary)]">
            Lien de parrainage verrouillé
          </h2>
          <p className="mt-2 max-w-lg mx-auto text-sm text-[var(--text-secondary)]">
            Votre lien unique se génère automatiquement dès la souscription et l’activation de votre
            premier pack d’investissement.
          </p>
          <Link to="/packs" className="mt-6 inline-block">
            <Button size="lg">Consulter les offres</Button>
          </Link>
        </Card>
      ) : (
        <div className="wallet-hero-card p-6 space-y-4 relative overflow-hidden">
          <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Lien de parrainage actif
              </p>
              <p className="mt-1 text-sm text-slate-200">
                Votre code :{' '}
                <strong className="font-mono font-bold text-amber-300">{data.referralCode}</strong>
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Button size="sm" onClick={handleCopyLink}>
                <Copy className="h-3.5 w-3.5" />
                Copier le lien
              </Button>
              <Button
                size="sm"
                onClick={handleShareWhatsApp}
                className="!bg-[#16A34A] hover:!bg-[#15803D] !text-white !border-transparent shadow-md"
              >
                <Share2 className="h-3.5 w-3.5" />
                Partager WhatsApp
              </Button>
            </div>
          </div>

          <div className="relative rounded-xl border border-white/15 bg-black/25 px-4 py-3 text-xs sm:text-sm font-mono text-white break-all">
            {data.referralLink}
          </div>
        </div>
      )}

      {/* KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card interactive className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-secondary)]">Filleuls inscrits</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
              {stats.totalRegistered}
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">
              {stats.totalPending} en attente de souscription
            </p>
          </div>
          <div className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--brand-secondary-soft)] text-[var(--brand-secondary)] flex items-center justify-center">
            <Users className="h-5 w-5" />
          </div>
        </Card>

        <Card interactive className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-secondary)]">Filleuls validés</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--gain)] tabular-nums">
              {stats.totalValidated}
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">Ayant activé un pack</p>
          </div>
          <div className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--gain-bg)] border border-[var(--gain-border)] text-[var(--gain)] flex items-center justify-center">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </Card>

        <Card interactive className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              Commissions perçues
            </p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--brand-gold)] tabular-nums">
              {formatFCFA(stats.totalCommissions)}
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-muted)]">Créditées au portefeuille</p>
          </div>
          <div className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--brand-gold-soft)] border border-[var(--brand-gold-border)] text-[var(--brand-gold)] flex items-center justify-center">
            <Coins className="h-5 w-5" />
          </div>
        </Card>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Referrals Table */}
        <Card className="p-6">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-4 mb-4">
            Tableau des filleuls
          </h2>

          {!data?.referrals || data.referrals.length === 0 ? (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="Aucun filleul enregistré"
              description="Partagez votre lien une fois débloqué pour suivre vos filleuls ici."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="py-2.5 pr-3">Filleul</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Statut</th>
                    <th className="py-2.5 pl-3 text-right">Prime</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                  {data.referrals.map((ref) => {
                    const earned = commissionByUserId.get(ref.id);
                    const isValidated = ref.hasActiveOrPastPack;

                    return (
                      <tr key={ref.id} className="hover:bg-[var(--bg-elevated)]/50 transition-colors">
                        <td className="py-3 pr-3 font-semibold text-[var(--text-primary)]">
                          @{ref.username}
                        </td>
                        <td className="py-3 px-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                          {formatDateTime(ref.createdAt)}
                        </td>
                        <td className="py-3 px-3">
                          <Badge tone={isValidated ? 'gain' : 'neutral'}>
                            {isValidated ? 'Validé' : 'Inscrit'}
                          </Badge>
                        </td>
                        <td className="py-3 pl-3 text-right font-bold tabular-nums whitespace-nowrap">
                          {earned ? (
                            <span className="text-[var(--gain)]">+{formatFCFA(earned)}</span>
                          ) : (
                            <span className="text-[var(--text-muted)]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Bonus Scale */}
        <Card className="p-6">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-4 mb-4">
            Barème des primes
          </h2>

          <div className="divide-y divide-[var(--border-subtle)]">
            {packs.map((pack) => (
              <div
                key={pack.id || pack.slug}
                className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between text-sm"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: pack.badgeColor || '#059669' }}
                  />
                  <div>
                    <p className="font-bold text-[var(--text-primary)]">{pack.name}</p>
                    <p className="text-xs text-[var(--text-muted)] tabular-nums">
                      Souscription {formatFCFA(pack.price)}
                    </p>
                  </div>
                </div>
                <Badge tone="gold" className="tabular-nums text-xs px-3 py-1">
                  +{formatFCFA(pack.referralBonus)}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
