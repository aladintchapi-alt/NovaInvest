import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import Badge from '../../components/ui/Badge.jsx';
import Card from '../../components/ui/Card.jsx';
import { EmptyState, Skeleton } from '../../components/ui/Feedback.jsx';
import { formatDateTime, formatFCFA, getApiErrorMessage } from '../../utils/format.js';

export default function AdminReferralsPage() {
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [recentCommissions, setRecentCommissions] = useState([]);

  useEffect(() => {
    let active = true;
    api
      .get('/admin/referrals')
      .then(({ data }) => {
        if (!active) return;
        setKpis(data.data.kpis);
        setLeaderboard(data.data.leaderboard || []);
        setRecentCommissions(data.data.recentCommissions || []);
      })
      .catch((err) => {
        if (active) {
          toast.error(getApiErrorMessage(err, 'Impossible de charger la supervision parrainage.'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-[#22262C] pb-6">
        <p className="text-xs uppercase tracking-[0.14em] text-[#C9A96A]">Réseau & Affiliation</p>
        <h1 className="mt-2 font-display text-3xl font-normal text-[#F5F5F4]">
          Supervision du parrainage
        </h1>
        <p className="mt-1.5 text-sm text-[#8A8F98]">
          Suivez les meilleurs parrains, le taux d’activation des filleuls et les primes versées.
        </p>
      </div>

      {/* KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <p className="text-xs text-[#8A8F98]">Filleuls inscrits</p>
          <p className="mt-1.5 font-display text-2xl text-[#F5F5F4] tabular-nums">
            {kpis?.totalReferredUsers ?? 0}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[#8A8F98]">Filleuls validés (avec pack)</p>
          <p className="mt-1.5 font-display text-2xl text-[#2FBF8F] tabular-nums">
            {kpis?.validatedReferredUsers ?? 0}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[#8A8F98]">Filleuls en attente</p>
          <p className="mt-1.5 font-display text-2xl text-[#F5F5F4] tabular-nums">
            {kpis?.pendingReferredUsers ?? 0}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[#8A8F98]">Total primes versées</p>
          <p className="mt-1.5 font-display text-2xl text-[#C9A96A] tabular-nums">
            {formatFCFA(kpis?.totalCommissionsPaid)}
          </p>
        </Card>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Leaderboard */}
        <Card className="p-6">
          <h2 className="font-display text-xl font-normal text-[#F5F5F4] border-b border-[#22262C] pb-4 mb-4">
            Classement des parrains
          </h2>
          {leaderboard.length === 0 ? (
            <EmptyState title="Aucun parrain" description="Aucun utilisateur parrainé pour l'instant." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#22262C] text-[11px] uppercase tracking-wider text-[#8A8F98]">
                    <th className="py-2.5 pr-3 font-medium">Parrain</th>
                    <th className="py-2.5 px-3 font-medium">Inscrits / Validés</th>
                    <th className="py-2.5 pl-3 text-right font-medium">Commissions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#22262C] text-sm">
                  {leaderboard.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3 pr-3">
                        <p className="font-medium text-[#F5F5F4]">@{s.username}</p>
                        <p className="text-xs text-[#8A8F98] font-mono">{s.referralCode}</p>
                      </td>
                      <td className="py-3 px-3 text-xs tabular-nums text-[#8A8F98]">
                        <span className="text-[#F5F5F4]">{s.totalReferrals}</span> /{' '}
                        <span className="text-[#2FBF8F] font-medium">{s.validatedReferrals}</span>
                      </td>
                      <td className="py-3 pl-3 text-right font-medium text-[#C9A96A] tabular-nums">
                        {formatFCFA(s.totalCommissions)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Recent Commissions */}
        <Card className="p-6">
          <h2 className="font-display text-xl font-normal text-[#F5F5F4] border-b border-[#22262C] pb-4 mb-4">
            Dernières primes versées
          </h2>
          {recentCommissions.length === 0 ? (
            <EmptyState
              title="Aucune prime versée"
              description="Les bonus de parrainage apparaîtront ici dès la première activation."
            />
          ) : (
            <div className="divide-y divide-[#22262C]">
              {recentCommissions.map((c) => (
                <div key={c.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#F5F5F4]">
                      @{c.user?.username}
                      {c.metadata?.referredUsername && (
                        <span className="text-xs text-[#8A8F98] font-normal">
                          {' '}
                          ← @{c.metadata.referredUsername}
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-[#5C616A]">
                      {c.metadata?.packName || 'Pack'} • {formatDateTime(c.createdAt)}
                    </p>
                  </div>
                  <Badge tone="gain" className="tabular-nums">
                    +{formatFCFA(c.amount)}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
