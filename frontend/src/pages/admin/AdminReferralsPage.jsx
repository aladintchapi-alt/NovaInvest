import { CheckCircle2, Clock, Coins, Network, Users } from 'lucide-react';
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
    <div className="space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <Badge tone="blue">Réseau & Affiliation</Badge>
        <h1 className="mt-2.5 font-display text-3xl font-bold text-[var(--text-primary)]">
          Supervision du parrainage
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          Suivez les meilleurs parrains, le taux d’activation des filleuls et les primes versées.
        </p>
      </div>

      {/* KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card interactive className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-secondary)]">Filleuls inscrits</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
              {kpis?.totalReferredUsers ?? 0}
            </p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-[var(--brand-secondary-soft)] text-[var(--brand-secondary)] flex items-center justify-center">
            <Users className="h-4.5 w-4.5" />
          </div>
        </Card>

        <Card interactive className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-secondary)]">Filleuls validés</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--gain)] tabular-nums">
              {kpis?.validatedReferredUsers ?? 0}
            </p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-[var(--gain-bg)] border border-[var(--gain-border)] text-[var(--gain)] flex items-center justify-center">
            <CheckCircle2 className="h-4.5 w-4.5" />
          </div>
        </Card>

        <Card interactive className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-secondary)]">Filleuls en attente</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
              {kpis?.pendingReferredUsers ?? 0}
            </p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)] flex items-center justify-center">
            <Clock className="h-4.5 w-4.5" />
          </div>
        </Card>

        <Card interactive className="p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[var(--text-secondary)]">Total primes versées</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-[var(--brand-gold)] tabular-nums">
              {formatFCFA(kpis?.totalCommissionsPaid)}
            </p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-[var(--brand-gold-soft)] border border-[var(--brand-gold-border)] text-[var(--brand-gold)] flex items-center justify-center">
            <Coins className="h-4.5 w-4.5" />
          </div>
        </Card>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Leaderboard */}
        <Card className="p-6">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-4 mb-4">
            Classement des parrains
          </h2>
          {leaderboard.length === 0 ? (
            <EmptyState
              icon={<Network className="h-5 w-5" />}
              title="Aucun parrain"
              description="Aucun utilisateur parrainé pour l'instant."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="py-2.5 pr-3">Parrain</th>
                    <th className="py-2.5 px-3">Inscrits / Validés</th>
                    <th className="py-2.5 pl-3 text-right">Commissions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                  {leaderboard.map((s) => (
                    <tr key={s.id} className="hover:bg-[var(--bg-elevated)]/50 transition-colors">
                      <td className="py-3 pr-3">
                        <p className="font-bold text-[var(--text-primary)]">@{s.username}</p>
                        <p className="text-xs text-[var(--text-muted)] font-mono">{s.referralCode}</p>
                      </td>
                      <td className="py-3 px-3 text-xs tabular-nums text-[var(--text-secondary)]">
                        <span className="font-semibold text-[var(--text-primary)]">{s.totalReferrals}</span>{' '}
                        / <span className="text-[var(--gain)] font-bold">{s.validatedReferrals}</span>
                      </td>
                      <td className="py-3 pl-3 text-right font-bold text-[var(--brand-gold)] tabular-nums">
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
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-4 mb-4">
            Dernières primes versées
          </h2>
          {recentCommissions.length === 0 ? (
            <EmptyState
              icon={<Coins className="h-5 w-5" />}
              title="Aucune prime versée"
              description="Les bonus de parrainage apparaîtront ici dès la première activation."
            />
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {recentCommissions.map((c) => (
                <div
                  key={c.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      @{c.user?.username}
                      {c.metadata?.referredUsername && (
                        <span className="text-xs text-[var(--text-secondary)] font-normal">
                          {' '}
                          ← @{c.metadata.referredUsername}
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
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
