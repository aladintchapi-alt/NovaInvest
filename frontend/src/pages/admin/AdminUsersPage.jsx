import { AnimatePresence, motion } from 'framer-motion';
import {
  Ban,
  CheckCircle2,
  Coins,
  Download,
  Eye,
  KeyRound,
  PackagePlus,
  Search,
  Shield,
  ShieldAlert,
  Unlock,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import { exportToCsv } from '../../utils/csv.js';
import { formatDateTime, formatFCFA, getApiErrorMessage } from '../../utils/format.js';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [packs, setPacks] = useState([]);
  const [search, setSearch] = useState('');
  const [blockedFilter, setBlockedFilter] = useState('ALL');
  const [packFilter, setPackFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  // Detail Drawer
  const [drawerUser, setDrawerUser] = useState(null);
  const [drawerTab, setDrawerTab] = useState('PACKS');
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Balance adjustment modal
  const [balanceTarget, setBalanceTarget] = useState(null);
  const [balanceDelta, setBalanceDelta] = useState('');
  const [balanceReason, setBalanceReason] = useState('');

  // Assign pack modal
  const [assignTarget, setAssignTarget] = useState(null);
  const [assignPackId, setAssignPackId] = useState('');
  const [assignTriggerRef, setAssignTriggerRef] = useState(true);
  const [assignNote, setAssignNote] = useState('');

  // Reset password modal
  const [passwordTarget, setPasswordTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const buildUsersQuery = useCallback(() => {
    const params = new URLSearchParams({
      page: String(page),
      limit: '15',
    });
    if (search.trim()) params.set('search', search.trim());
    if (blockedFilter === 'BLOCKED') params.set('isBlocked', 'true');
    if (blockedFilter === 'ACTIVE') params.set('isBlocked', 'false');
    if (packFilter === 'WITH_PACK') params.set('hasPack', 'true');
    if (packFilter === 'NO_PACK') params.set('hasPack', 'false');
    return params.toString();
  }, [page, search, blockedFilter, packFilter]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/users?${buildUsersQuery()}`);
      setUsers(data.data.users || []);
      setPagination(data.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Impossible de charger les utilisateurs.'));
    } finally {
      setLoading(false);
    }
  }, [buildUsersQuery]);

  useEffect(() => {
    let active = true;

    api
      .get(`/admin/users?${buildUsersQuery()}`)
      .then(({ data }) => {
        if (!active) return;
        setUsers(data.data.users || []);
        setPagination(data.data.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .catch((err) => {
        if (active) toast.error(getApiErrorMessage(err, 'Impossible de charger les utilisateurs.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [buildUsersQuery]);

  useEffect(() => {
    api
      .get('/admin/packs')
      .then(({ data }) => {
        const list = data.data.packs || [];
        setPacks(list);
        if (list[0]) setAssignPackId(list[0].id);
      })
      .catch(() => {});
  }, []);

  async function openUserDetail(userId) {
    setLoadingDetail(true);
    setDrawerTab('PACKS');
    try {
      const { data } = await api.get(`/admin/users/${userId}`);
      setDrawerUser(data.data.user);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Impossible de charger le détail utilisateur.'));
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleToggleBlock(user) {
    try {
      await api.patch(`/admin/users/${user.id}/toggle-block`);
      toast.success(user.isBlocked ? 'Compte débloqué.' : 'Compte bloqué.');
      await fetchUsers();
      if (drawerUser?.id === user.id) {
        openUserDetail(user.id);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Action impossible.'));
    }
  }

  async function handleBalanceSubmit(e) {
    e.preventDefault();
    if (!balanceTarget) return;
    const numeric = Number(balanceDelta);
    if (!Number.isFinite(numeric) || numeric === 0) {
      toast.error('Montant non nul requis (ex: 5000 ou -1000).');
      return;
    }
    if (balanceReason.trim().length < 3) {
      toast.error('Le motif est obligatoire (min. 3 caractères).');
      return;
    }

    setSubmitting(true);
    try {
      await api.patch(`/admin/users/${balanceTarget.id}/balance`, {
        amount: numeric,
        reason: balanceReason.trim(),
      });
      toast.success('Solde ajusté et journalisé (ADMIN_ADJUSTMENT).');
      setBalanceTarget(null);
      setBalanceDelta('');
      setBalanceReason('');
      await fetchUsers();
      if (drawerUser?.id === balanceTarget.id) {
        openUserDetail(balanceTarget.id);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Erreur lors de l'ajustement."));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleRole(u) {
    const nextRole = u.role === 'ADMIN' ? 'USER' : 'ADMIN';
    if (!window.confirm(`Passer @${u.username} au rôle ${nextRole} ?`)) return;
    try {
      await api.patch(`/admin/users/${u.id}/role`, { role: nextRole });
      toast.success(`Rôle mis à jour : ${nextRole}`);
      await fetchUsers();
      if (drawerUser?.id === u.id) openUserDetail(u.id);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Impossible de modifier le rôle.'));
    }
  }

  async function handleResetPasswordSubmit(e) {
    e.preventDefault();
    if (!passwordTarget || newPassword.length < 6) {
      toast.error('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    setSubmitting(true);
    try {
      await api.patch(`/admin/users/${passwordTarget.id}/reset-password`, { newPassword });
      toast.success(`Mot de passe réinitialisé pour @${passwordTarget.username}.`);
      setPasswordTarget(null);
      setNewPassword('');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Réinitialisation impossible.'));
    } finally {
      setSubmitting(false);
    }
  }

  function handleExportCsv() {
    exportToCsv(
      `novainvest-users-${new Date().toISOString().slice(0, 10)}.csv`,
      ['ID', 'Username', 'Telephone', 'Role', 'Solde FCFA', 'Total Gagne FCFA', 'Packs', 'Filleuls', 'Bloque', 'Inscription'],
      users.map((u) => [
        u.id,
        u.username,
        u.phone,
        u.role,
        u.balance,
        u.totalEarned,
        u._count?.subscriptions ?? 0,
        u._count?.referrals ?? 0,
        u.isBlocked ? 'OUI' : 'NON',
        u.createdAt,
      ]),
    );
  }

  async function handleAssignPackSubmit(e) {
    e.preventDefault();
    if (!assignTarget || !assignPackId) return;

    setSubmitting(true);
    try {
      await api.post(`/admin/users/${assignTarget.id}/assign-pack`, {
        packId: assignPackId,
        triggerReferralBonus: assignTriggerRef,
        ...(assignNote.trim() && { note: assignNote.trim() }),
      });
      toast.success('Pack attribué et activé manuellement.');
      setAssignTarget(null);
      setAssignNote('');
      await fetchUsers();
      if (drawerUser?.id === assignTarget.id) {
        openUserDetail(assignTarget.id);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Erreur lors de l'attribution du pack."));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleRole(u) {
    const nextRole = u.role === 'ADMIN' ? 'USER' : 'ADMIN';
    if (!window.confirm(`Passer @${u.username} au rôle ${nextRole} ?`)) return;
    try {
      await api.patch(`/admin/users/${u.id}/role`, { role: nextRole });
      toast.success(`Rôle mis à jour : ${nextRole}`);
      await fetchUsers();
      if (drawerUser?.id === u.id) openUserDetail(u.id);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Impossible de modifier le rôle.'));
    }
  }

  async function handleResetPasswordSubmit(e) {
    e.preventDefault();
    if (!passwordTarget || newPassword.length < 6) {
      toast.error('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    setSubmitting(true);
    try {
      await api.patch(`/admin/users/${passwordTarget.id}/reset-password`, { newPassword });
      toast.success(`Mot de passe réinitialisé pour @${passwordTarget.username}.`);
      setPasswordTarget(null);
      setNewPassword('');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Réinitialisation impossible.'));
    } finally {
      setSubmitting(false);
    }
  }

  function handleExportCsv() {
    exportToCsv(
      `novainvest-users-${new Date().toISOString().slice(0, 10)}.csv`,
      ['ID', 'Username', 'Telephone', 'Role', 'Solde FCFA', 'Total Gagne FCFA', 'Packs', 'Filleuls', 'Bloque', 'Inscription'],
      users.map((u) => [
        u.id,
        u.username,
        u.phone,
        u.role,
        u.balance,
        u.totalEarned,
        u._count?.subscriptions ?? 0,
        u._count?.referrals ?? 0,
        u.isBlocked ? 'OUI' : 'NON',
        u.createdAt,
      ]),
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Gestion des Utilisateurs
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Consultez les portefeuilles, ajustez les soldes, attribuez des packs ou bloquez des comptes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Username ou téléphone..."
              className="w-full rounded-xl border border-white/10 bg-slate-900/80 pl-10 pr-4 py-2.5 text-xs text-white focus:border-amber-400/50 focus:outline-none"
            />
          </div>

          <select
            value={blockedFilter}
            onChange={(e) => {
              setPage(1);
              setBlockedFilter(e.target.value);
            }}
            className="rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2.5 text-xs text-slate-200 focus:outline-none"
          >
            <option value="ALL">Tous statuts</option>
            <option value="ACTIVE">Actifs</option>
            <option value="BLOCKED">Bloqués</option>
          </select>

          <select
            value={packFilter}
            onChange={(e) => {
              setPage(1);
              setPackFilter(e.target.value);
            }}
            className="rounded-xl border border-white/10 bg-slate-900/80 px-3 py-2.5 text-xs text-slate-200 focus:outline-none"
          >
            <option value="ALL">Tous packs</option>
            <option value="WITH_PACK">Avec pack</option>
            <option value="NO_PACK">Sans pack</option>
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#22262C] bg-[#16191D] px-3 py-2.5 text-xs font-medium text-[#C9A96A] hover:border-[#C9A96A]/40 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="bank-surface overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-slate-800/50 animate-pulse" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">Aucun utilisateur trouvé.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-900/60">
                  <th className="px-4 py-3 font-medium">Utilisateur</th>
                  <th className="px-4 py-3 font-medium">Solde</th>
                  <th className="px-4 py-3 font-medium">Total gagné</th>
                  <th className="px-4 py-3 font-medium">Packs / Filleuls</th>
                  <th className="px-4 py-3 font-medium">Statut</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-white">
                        @{u.username}{' '}
                        {u.role === 'ADMIN' && (
                          <span className="ml-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                            ADMIN
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-400 tabular-nums">{u.phone}</p>
                    </td>
                    <td className="px-4 py-3.5 font-bold text-amber-300 tabular-nums whitespace-nowrap">
                      {formatFCFA(u.balance)}
                    </td>
                    <td className="px-4 py-3.5 text-emerald-400 tabular-nums whitespace-nowrap">
                      {formatFCFA(u.totalEarned)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-300 tabular-nums">
                      {u._count?.subscriptions ?? 0} pack(s) • {u._count?.referrals ?? 0} filleul(s)
                    </td>
                    <td className="px-4 py-3.5">
                      {u.isBlocked ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 border border-rose-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300">
                          <ShieldAlert className="h-3 w-3" />
                          Bloqué
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          Actif
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openUserDetail(u.id)}
                          title="Voir détails"
                          className="rounded-lg border border-white/10 bg-slate-900 p-2 text-slate-300 hover:text-white cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setBalanceTarget(u);
                            setBalanceDelta('');
                            setBalanceReason('');
                          }}
                          title="Ajuster solde"
                          className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                        >
                          <Coins className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAssignTarget(u);
                            setAssignNote('');
                          }}
                          title="Attribuer un pack"
                          className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2 text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                        >
                          <PackagePlus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPasswordTarget(u);
                            setNewPassword('');
                          }}
                          title="Réinitialiser mot de passe"
                          className="rounded-lg border border-white/10 bg-slate-900 p-2 text-slate-300 hover:text-[#C9A96A] cursor-pointer"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleRole(u)}
                          title={`Changer rôle (${u.role === 'ADMIN' ? 'USER' : 'ADMIN'})`}
                          className="rounded-lg border border-white/10 bg-slate-900 p-2 text-slate-300 hover:text-[#C9A96A] cursor-pointer"
                        >
                          <Shield className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleBlock(u)}
                          title={u.isBlocked ? 'Débloquer' : 'Bloquer'}
                          className={`rounded-lg border p-2 cursor-pointer ${
                            u.isBlocked
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                          }`}
                        >
                          {u.isBlocked ? (
                            <Unlock className="h-3.5 w-3.5" />
                          ) : (
                            <Ban className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-xl border border-white/10 px-3.5 py-2 text-xs text-slate-300 disabled:opacity-40 cursor-pointer"
          >
            Précédent
          </button>
          <span className="text-xs text-slate-400 tabular-nums">
            Page {pagination.page} / {pagination.totalPages} ({pagination.total})
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-xl border border-white/10 px-3.5 py-2 text-xs text-slate-300 disabled:opacity-40 cursor-pointer"
          >
            Suivant
          </button>
        </div>
      )}

      {/* User Detail Drawer */}
      <AnimatePresence>
        {(drawerUser || loadingDetail) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="w-full max-w-xl bg-[#0B1220] border-l border-white/10 h-full overflow-y-auto p-6 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    {drawerUser ? `@${drawerUser.username}` : 'Chargement...'}
                  </h2>
                  {drawerUser && (
                    <p className="text-xs text-slate-400 tabular-nums">
                      {drawerUser.phone} • Code : {drawerUser.referralCode}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerUser(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {drawerUser && (
                <>
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="rounded-2xl bg-slate-900/80 p-3 border border-white/10">
                      <span className="text-slate-400">Solde</span>
                      <p className="mt-1 font-bold text-amber-300 tabular-nums">
                        {formatFCFA(drawerUser.balance)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-slate-900/80 p-3 border border-white/10">
                      <span className="text-slate-400">Total gagné</span>
                      <p className="mt-1 font-bold text-emerald-400 tabular-nums">
                        {formatFCFA(drawerUser.totalEarned)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-slate-900/80 p-3 border border-white/10">
                      <span className="text-slate-400">Total retiré</span>
                      <p className="mt-1 font-bold text-white tabular-nums">
                        {formatFCFA(drawerUser.totalWithdrawn)}
                      </p>
                    </div>
                  </div>

                  {/* Drawer Tabs */}
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {[
                      { id: 'PACKS', label: `Packs (${drawerUser.subscriptions?.length || 0})` },
                      { id: 'CLICKS', label: `Clics (${drawerUser.clickLogs?.length || 0})` },
                      { id: 'REFERRALS', label: `Filleuls (${drawerUser.referrals?.length || 0})` },
                      { id: 'TX', label: `Transactions (${drawerUser.transactions?.length || 0})` },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setDrawerTab(t.id)}
                        className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                          drawerTab === t.id
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-900 text-slate-400 border border-white/10'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {drawerTab === 'PACKS' && (
                    <div className="space-y-2.5">
                      {drawerUser.subscriptions?.length === 0 ? (
                        <p className="text-xs text-slate-400">Aucune souscription.</p>
                      ) : (
                        drawerUser.subscriptions.map((s) => (
                          <div
                            key={s.id}
                            className="rounded-xl border border-white/10 bg-slate-900/60 p-3.5 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <strong className="text-white">{s.pack?.name}</strong>
                              <span className="text-emerald-300 font-semibold">{s.status}</span>
                            </div>
                            <p className="mt-1 text-slate-400 tabular-nums">
                              Clics : {s.totalClicksCompleted}/{s.maxTotalClicks} • Gagné :{' '}
                              {formatFCFA(s.totalEarnedSoFar)} / {formatFCFA(s.totalExpectedReturn)}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {drawerTab === 'CLICKS' && (
                    <div className="space-y-2">
                      {drawerUser.clickLogs?.length === 0 ? (
                        <p className="text-xs text-slate-400">Aucun clic enregistré.</p>
                      ) : (
                        drawerUser.clickLogs.map((c) => (
                          <div
                            key={c.id}
                            className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-900/60 px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-medium text-white">
                                {c.packName} (Clic #{c.clickNumberOfDay})
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {formatDateTime(c.createdAt)}
                              </p>
                            </div>
                            <span className="font-bold text-emerald-400 tabular-nums">
                              +{formatFCFA(c.amountEarned)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {drawerTab === 'REFERRALS' && (
                    <div className="space-y-2">
                      {drawerUser.referrals?.length === 0 ? (
                        <p className="text-xs text-slate-400">Aucun filleul.</p>
                      ) : (
                        drawerUser.referrals.map((r) => (
                          <div
                            key={r.id}
                            className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-900/60 px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-white">@{r.username}</p>
                              <p className="text-[11px] text-slate-400">{r.phone}</p>
                            </div>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                r.hasActiveOrPastPack
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {r.hasActiveOrPastPack ? 'Validé' : 'Inscrit'}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {drawerTab === 'TX' && (
                    <div className="space-y-2">
                      {drawerUser.transactions?.length === 0 ? (
                        <p className="text-xs text-slate-400">Aucune transaction.</p>
                      ) : (
                        drawerUser.transactions.map((t) => (
                          <div
                            key={t.id}
                            className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-900/60 px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-white">{t.type}</p>
                              <p className="text-[11px] text-slate-400">
                                {formatDateTime(t.createdAt)} • {t.status}
                              </p>
                            </div>
                            <span className="font-bold text-amber-300 tabular-nums">
                              {formatFCFA(t.amount)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Balance Adjustment Modal */}
      <AnimatePresence>
        {balanceTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          >
            <div className="w-full max-w-md bank-surface p-6 relative">
              <button
                type="button"
                onClick={() => setBalanceTarget(null)}
                className="absolute right-4 top-4 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
              <h3 className="font-display text-lg font-bold text-white">
                Ajuster le solde — @{balanceTarget.username}
              </h3>
              <p className="mt-1 text-xs text-slate-400 tabular-nums">
                Solde actuel : {formatFCFA(balanceTarget.balance)}
              </p>

              <form onSubmit={handleBalanceSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    Montant signé (+ crédit / - débit)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={balanceDelta}
                    onChange={(e) => setBalanceDelta(e.target.value)}
                    placeholder="ex: 5000 ou -1500"
                    className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white tabular-nums focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    Motif (journalisé en ADMIN_ADJUSTMENT)
                  </label>
                  <input
                    type="text"
                    value={balanceReason}
                    onChange={(e) => setBalanceReason(e.target.value)}
                    placeholder="ex: Bonus commercial / Régularisation"
                    className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-amber-400 py-3 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                >
                  {submitting ? 'Enregistrement...' : 'Appliquer ajustement'}
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Assign Pack Modal */}
      <AnimatePresence>
        {assignTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          >
            <div className="w-full max-w-md bank-surface p-6 relative">
              <button
                type="button"
                onClick={() => setAssignTarget(null)}
                className="absolute right-4 top-4 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
              <h3 className="font-display text-lg font-bold text-white">
                Attribuer un pack — @{assignTarget.username}
              </h3>

              <form onSubmit={handleAssignPackSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Choisir un pack</label>
                  <select
                    value={assignPackId}
                    onChange={(e) => setAssignPackId(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white focus:outline-none"
                  >
                    {packs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatFCFA(p.price)})
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={assignTriggerRef}
                    onChange={(e) => setAssignTriggerRef(e.target.checked)}
                    className="rounded border-white/20"
                  />
                  Déclencher le bonus parrainage si premier pack
                </label>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Note (optionnelle)</label>
                  <input
                    type="text"
                    value={assignNote}
                    onChange={(e) => setAssignNote(e.target.value)}
                    placeholder="ex: Activation manuelle suite dépôt vérifié"
                    className="w-full rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5 text-sm text-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-emerald-500 py-3 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                >
                  {submitting ? 'Attribution...' : 'Attribuer et activer'}
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reset Password Modal */}
      <AnimatePresence>
        {passwordTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <div className="w-full max-w-md bank-surface p-6 relative">
              <button
                type="button"
                onClick={() => setPasswordTarget(null)}
                className="absolute right-4 top-4 text-[#8A8F98] hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
              <h3 className="font-display text-lg font-medium text-[#F5F5F4]">
                Réinitialiser le mot de passe — @{passwordTarget.username}
              </h3>

              <form onSubmit={handleResetPasswordSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs text-[#8A8F98] mb-1">
                    Nouveau mot de passe (min. 6 caractères)
                  </label>
                  <input
                    type="text"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Saisir un mot de passe temporaire"
                    className="w-full rounded-[8px] border border-[#22262C] bg-[#0A0B0D] px-3.5 py-2.5 text-sm text-[#F5F5F4] focus:border-[#C9A96A] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-[8px] bg-[#C9A96A] py-3 text-xs font-semibold text-[#0A0B0D] hover:bg-[#D8BA7E] cursor-pointer"
                >
                  {submitting ? 'Mise à jour...' : 'Confirmer la réinitialisation'}
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
