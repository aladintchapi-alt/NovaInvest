import { Copy, Lock, Share2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import api from '../../api/axios.js';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import { EmptyState, Skeleton } from '../../components/ui/Feedback.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { DEMO_REFERRALS } from '../../utils/demoData.js';
import { formatDateTime, formatFCFA, getApiErrorMessage } from '../../utils/format.js';
import { REFERENCE_PACKS } from '../../utils/packs.js';

export default function ReferralsPage() {
  const { isDemoMode } = useAuth();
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
    const text = `Rejoignez NovaInvest avec mon lien de parrainage : ${data.referralLink}`;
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
    <div className="space-y-8">
      <div className="border-b border-[#22262C] pb-6">
        <p className="text-xs uppercase tracking-[0.14em] text-[#C9A96A]">
          Primes d’introduction
        </p>
        <h1 className="mt-2 font-display text-3xl font-normal text-[#F5F5F4]">
          Programme de parrainage
        </h1>
        <p className="mt-1.5 text-sm text-[#8A8F98]">
          Une prime est créditée dès qu’un filleul s’inscrit avec votre lien et active son premier
          contrat.
        </p>
      </div>

      {/* Lock / Active Link */}
      {!isUnlocked ? (
        <Card className="p-8 text-center">
          <div className="mx-auto h-11 w-11 rounded-[8px] border border-[#22262C] bg-[#16191D] flex items-center justify-center text-[#C9A96A]">
            <Lock className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-display text-xl font-normal text-[#F5F5F4]">
            Lien de parrainage verrouillé
          </h2>
          <p className="mt-2 max-w-lg mx-auto text-sm text-[#8A8F98]">
            Votre lien unique se génère automatiquement dès la souscription et l’activation de votre
            premier pack d’investissement.
          </p>
          <Link to="/packs" className="mt-6 inline-block">
            <Button>Consulter les offres</Button>
          </Link>
        </Card>
      ) : (
        <Card className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#8A8F98]">
                Lien de parrainage actif
              </p>
              <p className="mt-1 text-xs text-[#8A8F98]">
                Code : <strong className="font-mono text-[#C9A96A]">{data.referralCode}</strong>
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Button size="sm" onClick={handleCopyLink}>
                <Copy className="h-3.5 w-3.5" />
                Copier le lien
              </Button>
              <Button size="sm" variant="secondary" onClick={handleShareWhatsApp}>
                <Share2 className="h-3.5 w-3.5" />
                Partager WhatsApp
              </Button>
            </div>
          </div>

          <div className="rounded-[8px] border border-[#22262C] bg-[#0A0B0D] px-4 py-3 text-xs sm:text-sm font-mono text-[#F5F5F4] break-all">
            {data.referralLink}
          </div>
        </Card>
      )}

      {/* KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <p className="text-xs text-[#8A8F98]">Filleuls inscrits</p>
          <p className="mt-1.5 font-display text-2xl text-[#F5F5F4] tabular-nums">
            {stats.totalRegistered}
          </p>
          <p className="mt-1 text-[11px] text-[#5C616A]">
            {stats.totalPending} en attente de souscription
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-[#8A8F98]">Filleuls validés</p>
          <p className="mt-1.5 font-display text-2xl text-[#2FBF8F] tabular-nums">
            {stats.totalValidated}
          </p>
          <p className="mt-1 text-[11px] text-[#5C616A]">Ayant activé un pack</p>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-[#8A8F98]">Commissions perçues</p>
          <p className="mt-1.5 font-display text-2xl text-[#C9A96A] tabular-nums">
            {formatFCFA(stats.totalCommissions)}
          </p>
          <p className="mt-1 text-[11px] text-[#5C616A]">Créditées au portefeuille</p>
        </Card>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Referrals Table */}
        <Card className="p-6">
          <h2 className="font-display text-xl font-normal text-[#F5F5F4] border-b border-[#22262C] pb-4 mb-4">
            Tableau des filleuls
          </h2>

          {!data?.referrals || data.referrals.length === 0 ? (
            <EmptyState
              title="Aucun filleul enregistré"
              description="Partagez votre lien une fois débloqué pour suivre vos filleuls ici."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#22262C] text-[11px] uppercase tracking-wider text-[#8A8F98]">
                    <th className="py-2.5 pr-3 font-medium">Filleul</th>
                    <th className="py-2.5 px-3 font-medium">Date</th>
                    <th className="py-2.5 px-3 font-medium">Statut</th>
                    <th className="py-2.5 pl-3 text-right font-medium">Prime</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#22262C] text-sm">
                  {data.referrals.map((ref) => {
                    const earned = commissionByUserId.get(ref.id);
                    const isValidated = ref.hasActiveOrPastPack;

                    return (
                      <tr key={ref.id}>
                        <td className="py-3 pr-3 font-medium text-[#F5F5F4]">@{ref.username}</td>
                        <td className="py-3 px-3 text-xs text-[#8A8F98] whitespace-nowrap">
                          {formatDateTime(ref.createdAt)}
                        </td>
                        <td className="py-3 px-3">
                          <Badge tone={isValidated ? 'gain' : 'neutral'}>
                            {isValidated ? 'Validé' : 'Inscrit'}
                          </Badge>
                        </td>
                        <td className="py-3 pl-3 text-right font-medium tabular-nums whitespace-nowrap">
                          {earned ? (
                            <span className="text-[#2FBF8F]">+{formatFCFA(earned)}</span>
                          ) : (
                            <span className="text-[#5C616A]">—</span>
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
          <h2 className="font-display text-xl font-normal text-[#F5F5F4] border-b border-[#22262C] pb-4 mb-4">
            Barème des primes
          </h2>

          <div className="divide-y divide-[#22262C]">
            {packs.map((pack) => (
              <div
                key={pack.id || pack.slug}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between text-sm"
              >
                <div>
                  <p className="font-medium text-[#F5F5F4]">{pack.name}</p>
                  <p className="text-xs text-[#8A8F98] tabular-nums">
                    Souscription {formatFCFA(pack.price)}
                  </p>
                </div>
                <span className="font-medium text-[#C9A96A] tabular-nums">
                  +{formatFCFA(pack.referralBonus)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
