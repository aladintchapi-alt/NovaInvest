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
  ShieldCheck,
  Unlock,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import ConfirmModal from '../../components/ui/ConfirmModal.jsx';
import { EmptyState, Skeleton } from '../../components/ui/Feedback.jsx';
import Input from '../../components/ui/Input.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { exportToCsv } from '../../utils/csv.js';
import { formatDateTime, formatFCFA, getApiErrorMessage } from '../../utils/format.js';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();

  const [roleTab, setRoleTab] = useState('USER');
  const [counts, setCounts] = useState({ clients: 0, admins: 0, total: 0 });
  const [users, setUsers] = useState([]);
  const [packs, setPacks] = useState([]);
  const [search, setSearch] = useState('');
  const [blockedFilter, setBlockedFilter] = useState('ALL');
  const [packFilter, setPackFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [drawerUser, setDrawerUser] = useState(null);
  const [drawerTab, setDrawerTab] = useState('PACKS');
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [balanceTarget, setBalanceTarget] = useState(null);
  const [balanceDelta, setBalanceDelta] = useState('');
  const [balanceReason, setBalanceReason] = useState('');

  const [assignTarget, setAssignTarget] = useState(null);
  const [assignPackId, setAssignPackId] = useState('');
  const [assignTriggerRef, setAssignTriggerRef] = useState(true);
  const [assignNote, setAssignNote] = useState('');

  const [passwordTarget, setPasswordTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const buildUsersQuery = useCallback(() => {
    const params = new URLSearchParams({
      role: roleTab,
      page: String(page),
      limit: '15',
    });
    if (search.trim()) params.set('search', search.trim());
    if (blockedFilter === 'BLOCKED') params.set('isBlocked', 'true');
    if (blockedFilter === 'ACTIVE') params.set('isBlocked', 'false');
    if (roleTab === 'USER') {
      if (packFilter === 'WITH_PACK') params.set('hasPack', 'true');
      if (packFilter === 'NO_PACK') params.set('hasPack', 'false');
    }
    return params.toString();
  }, [roleTab, page, search, blockedFilter, packFilter]);

  const applyUsersPayload = useCallback((payload) => {
    setUsers(payload.users || []);
    setPagination(payload.pagination || { page: 1, totalPages: 1, total: 0 });
    if (payload.counts) {
      setCounts(payload.counts);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/users?${buildUsersQuery()}`);
      applyUsersPayload(data.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Impossible de charger les utilisateurs.'));
    } finally {
      setLoading(false);
    }
  }, [buildUsersQuery, applyUsersPayload]);

  useEffect(() => {
    let active = true;

    api
      .get(`/admin/users?${buildUsersQuery()}`)
      .then(({ data }) => {
        if (!active) return;
        applyUsersPayload(data.data);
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
  }, [buildUsersQuery, applyUsersPayload]);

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

  function switchRoleTab(nextRole) {
    if (nextRole === roleTab) return;
    setRoleTab(nextRole);
    setPage(1);
    setPackFilter('ALL');
  }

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

  function handleToggleBlock(user) {
    if (user.id === currentUser?.id) {
      toast.error('Vous ne pouvez pas bloquer votre propre compte administrateur.');
      return;
    }
    const willBlock = !user.isBlocked;
    setConfirmState({
      tone: willBlock ? 'danger' : 'success',
      title: willBlock ? 'Bloquer ce compte ?' : 'Débloquer ce compte ?',
      description: willBlock
        ? 'L’utilisateur ne pourra plus se connecter ni effectuer de retraits tant qu’il reste bloqué.'
        : 'L’utilisateur retrouvera immédiatement accès à son compte.',
      details: [
        { label: 'Compte', value: user.username },
        { label: 'Téléphone', value: user.phone },
        { label: 'Rôle', value: user.role === 'ADMIN' ? 'Administrateur' : 'Client investisseur' },
      ],
      confirmLabel: willBlock ? 'Confirmer le blocage' : 'Confirmer le déblocage',
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await api.patch(`/admin/users/${user.id}/toggle-block`);
          toast.success(willBlock ? 'Compte bloqué.' : 'Compte débloqué.');
          setConfirmState(null);
          await fetchUsers();
          if (drawerUser?.id === user.id) {
            openUserDetail(user.id);
          }
        } catch (err) {
          toast.error(getApiErrorMessage(err, 'Action impossible.'));
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  }

  function handleToggleFullWithdrawal(user) {
    const willAllow = !user.allowFullWithdrawal;
    setConfirmState({
      tone: willAllow ? 'warning' : 'info',
      title: willAllow
        ? 'Autoriser le retrait complet (100 %) ?'
        : 'Restreindre le retrait complet ?',
      description: willAllow
        ? 'Cet investisseur pourra vider 100 % de son solde (minimum 1 000 FCFA). Par défaut, même après les 48 jours de contrat, le retrait maximum reste plafonné à 80 %.'
        : 'Même après les 48 jours de contrat, cet investisseur sera de nouveau plafonné à 80 % (dès 1 250 FCFA) tant que l’autorisation globale reste désactivée.',
      details: [
        { label: 'Investisseur', value: user.username },
        { label: 'Solde actuel', value: formatFCFA(user.balance) },
        {
          label: 'Nouveau droit',
          value: willAllow ? 'Retrait 100 % autorisé' : 'Plafonné à 80 %',
        },
      ],
      confirmLabel: willAllow ? 'Autoriser 100 %' : 'Restreindre',
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await api.patch(`/admin/users/${user.id}/toggle-full-withdrawal`, {
            allowFullWithdrawal: willAllow,
          });
          toast.success(
            willAllow
              ? `Retrait complet autorisé pour ${user.username}.`
              : `Retrait complet restreint pour ${user.username}.`,
          );
          setConfirmState(null);
          await fetchUsers();
          if (drawerUser?.id === user.id) {
            openUserDetail(user.id);
          }
        } catch (err) {
          toast.error(getApiErrorMessage(err, 'Action impossible.'));
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  }

  function handleBalanceSubmit(e) {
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

    const target = balanceTarget;
    const reason = balanceReason.trim();
    const currentBal = Number(target.balance || 0);
    const nextBal = currentBal + numeric;

    setConfirmState({
      tone: numeric >= 0 ? 'success' : 'warning',
      title: 'Confirmer l’ajustement de solde',
      description: 'Cette opération sera enregistrée dans le journal en ADMIN_ADJUSTMENT.',
      details: [
        { label: 'Investisseur', value: target.username },
        { label: 'Solde actuel', value: formatFCFA(currentBal) },
        {
          label: 'Ajustement',
          value: `${numeric > 0 ? '+' : ''}${formatFCFA(numeric)}`,
        },
        { label: 'Nouveau solde estimé', value: formatFCFA(nextBal) },
        { label: 'Motif', value: reason },
      ],
      confirmLabel: 'Appliquer l’ajustement',
      onConfirm: async () => {
        setConfirmLoading(true);
        setSubmitting(true);
        try {
          await api.patch(`/admin/users/${target.id}/balance`, {
            amount: numeric,
            reason,
          });
          toast.success('Solde ajusté et journalisé (ADMIN_ADJUSTMENT).');
          setConfirmState(null);
          setBalanceTarget(null);
          setBalanceDelta('');
          setBalanceReason('');
          await fetchUsers();
          if (drawerUser?.id === target.id) {
            openUserDetail(target.id);
          }
        } catch (err) {
          toast.error(getApiErrorMessage(err, "Erreur lors de l'ajustement."));
        } finally {
          setSubmitting(false);
          setConfirmLoading(false);
        }
      },
    });
  }

  function handleAssignPackSubmit(e) {
    e.preventDefault();
    if (!assignTarget || !assignPackId) return;

    const target = assignTarget;
    const chosenPack = packs.find((p) => p.id === assignPackId);
    const note = assignNote.trim();
    const triggerRef = assignTriggerRef;

    setConfirmState({
      tone: 'success',
      title: 'Confirmer l’attribution manuelle',
      description: 'Le pack sera activé immédiatement sans débit Mobile Money.',
      details: [
        { label: 'Investisseur', value: target.username },
        { label: 'Pack', value: chosenPack?.name || assignPackId },
        { label: 'Montant du pack', value: formatFCFA(chosenPack?.price || 0) },
        { label: 'Bonus parrainage', value: triggerRef ? 'Oui (si 1er pack)' : 'Non' },
        ...(note ? [{ label: 'Note', value: note }] : []),
      ],
      confirmLabel: 'Attribuer et activer',
      onConfirm: async () => {
        setConfirmLoading(true);
        setSubmitting(true);
        try {
          await api.post(`/admin/users/${target.id}/assign-pack`, {
            packId: assignPackId,
            triggerReferralBonus: triggerRef,
            ...(note && { note }),
          });
          toast.success('Pack attribué et activé manuellement.');
          setConfirmState(null);
          setAssignTarget(null);
          setAssignNote('');
          await fetchUsers();
          if (drawerUser?.id === target.id) {
            openUserDetail(target.id);
          }
        } catch (err) {
          toast.error(getApiErrorMessage(err, "Erreur lors de l'attribution du pack."));
        } finally {
          setSubmitting(false);
          setConfirmLoading(false);
        }
      },
    });
  }

  function handleToggleRole(u) {
    if (u.id === currentUser?.id) {
      toast.error('Vous ne pouvez pas retirer votre propre rôle administrateur.');
      return;
    }
    const nextRole = u.role === 'ADMIN' ? 'USER' : 'ADMIN';
    const promoting = nextRole === 'ADMIN';
    setConfirmState({
      tone: 'warning',
      title: promoting ? 'Promouvoir en Administrateur ?' : 'Rétrograder en Client ?',
      description: promoting
        ? 'Ce compte aura accès à toute la console d’administration et aux opérations sensibles.'
        : 'Ce compte perdra l’accès à la console d’administration et passera dans l’onglet Clients.',
      details: [
        { label: 'Compte', value: u.username },
        { label: 'Rôle actuel', value: u.role === 'ADMIN' ? 'Administrateur' : 'Client' },
        { label: 'Nouveau rôle', value: promoting ? 'Administrateur' : 'Client investisseur' },
      ],
      confirmLabel: promoting ? 'Promouvoir' : 'Rétrograder',
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await api.patch(`/admin/users/${u.id}/role`, { role: nextRole });
          toast.success(
            promoting
              ? `${u.username} est désormais Administrateur.`
              : `${u.username} a été déplacé vers les Clients investisseurs.`,
          );
          setConfirmState(null);
          await fetchUsers();
          if (drawerUser?.id === u.id) openUserDetail(u.id);
        } catch (err) {
          toast.error(getApiErrorMessage(err, 'Impossible de modifier le rôle.'));
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  }

  function handleResetPasswordSubmit(e) {
    e.preventDefault();
    if (!passwordTarget || newPassword.length < 4) {
      toast.error('Le mot de passe doit contenir au moins 4 caractères.');
      return;
    }

    const target = passwordTarget;
    const pwd = newPassword;

    setConfirmState({
      tone: 'warning',
      title: 'Confirmer la réinitialisation',
      description: 'L’ancien mot de passe sera immédiatement remplacé par ce mot de passe temporaire.',
      details: [
        { label: 'Compte', value: target.username },
        { label: 'Mot de passe temporaire', value: pwd },
      ],
      confirmLabel: 'Réinitialiser',
      onConfirm: async () => {
        setConfirmLoading(true);
        setSubmitting(true);
        try {
          await api.patch(`/admin/users/${target.id}/reset-password`, { newPassword: pwd });
          toast.success(`Mot de passe réinitialisé pour ${target.username}.`);
          setConfirmState(null);
          setPasswordTarget(null);
          setNewPassword('');
        } catch (err) {
          toast.error(getApiErrorMessage(err, 'Réinitialisation impossible.'));
        } finally {
          setSubmitting(false);
          setConfirmLoading(false);
        }
      },
    });
  }

  function handleExportCsv() {
    const isClients = roleTab === 'USER';
    const dateStamp = new Date().toISOString().slice(0, 10);
    if (isClients) {
      exportToCsv(
        `novainvest-clients-${dateStamp}.csv`,
        [
          'ID',
          'Username',
          'Telephone',
          'Solde FCFA',
          'Total Gagne FCFA',
          'Packs',
          'Filleuls',
          'Bloque',
          'Inscription',
        ],
        users.map((u) => [
          u.id,
          u.username,
          u.phone,
          u.balance,
          u.totalEarned,
          u._count?.subscriptions ?? 0,
          u._count?.referrals ?? 0,
          u.isBlocked ? 'OUI' : 'NON',
          u.createdAt,
        ]),
      );
    } else {
      exportToCsv(
        `novainvest-admins-${dateStamp}.csv`,
        ['ID', 'Username', 'Telephone', 'Role', 'Bloque', 'Inscription'],
        users.map((u) => [
          u.id,
          u.username,
          u.phone,
          u.role,
          u.isBlocked ? 'OUI' : 'NON',
          u.createdAt,
        ]),
      );
    }
  }

  const isClientsTab = roleTab === 'USER';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div>
          <Badge tone="blue">Comptes & Support</Badge>
          <h1 className="mt-2.5 font-display text-3xl font-bold text-[var(--text-primary)]">
            Gestion des Utilisateurs
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Espaces séparés entre les clients investisseurs et l’équipe d’administration.
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={handleExportCsv}>
          <Download className="h-3.5 w-3.5 text-[var(--brand-secondary)]" />
          {isClientsTab ? 'Export CSV clients' : 'Export CSV admins'}
        </Button>
      </div>

      {/* Role Separation Tabs + Search/Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div
          role="tablist"
          aria-label="Filtrer par type de compte"
          className="inline-flex rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-xs self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isClientsTab}
            onClick={() => switchRoleTab('USER')}
            className={`relative inline-flex items-center gap-2 rounded-xl px-4 min-h-[40px] text-xs font-bold transition-all cursor-pointer ${
              isClientsTab
                ? 'bg-[var(--brand-primary)] text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Clients investisseurs</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] tabular-nums ${
                isClientsTab
                  ? 'bg-white/20 text-white'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {counts.clients}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={!isClientsTab}
            onClick={() => switchRoleTab('ADMIN')}
            className={`relative inline-flex items-center gap-2 rounded-xl px-4 min-h-[40px] text-xs font-bold transition-all cursor-pointer ${
              !isClientsTab
                ? 'bg-[var(--brand-secondary)] text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Administrateurs</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] tabular-nums ${
                !isClientsTab
                  ? 'bg-white/20 text-white'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {counts.admins}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:flex-none sm:w-60">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Username ou téléphone..."
              className="w-full min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-10 pr-4 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand-secondary)] focus:outline-none"
            />
          </div>

          <select
            value={blockedFilter}
            onChange={(e) => {
              setPage(1);
              setBlockedFilter(e.target.value);
            }}
            className="min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] focus:outline-none"
          >
            <option value="ALL">Tous statuts</option>
            <option value="ACTIVE">Actifs</option>
            <option value="BLOCKED">Bloqués</option>
          </select>

          {isClientsTab && (
            <select
              value={packFilter}
              onChange={(e) => {
                setPage(1);
                setPackFilter(e.target.value);
              }}
              className="min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] focus:outline-none"
            >
              <option value="ALL">Tous packs</option>
              <option value="WITH_PACK">Avec pack</option>
              <option value="NO_PACK">Sans pack</option>
            </select>
          )}
        </div>
      </div>

      {/* Admin role info banner */}
      {!isClientsTab && (
        <div className="rounded-2xl border border-blue-200/70 bg-[var(--brand-secondary-soft)] px-4 py-3 flex items-start gap-3 text-xs sm:text-sm text-[var(--text-secondary)]">
          <ShieldCheck className="h-4.5 w-4.5 text-[var(--brand-secondary)] shrink-0 mt-0.5" />
          <p>
            Les comptes administrateurs assurent uniquement la{' '}
            <strong className="text-[var(--text-primary)]">supervision de la plateforme</strong> et
            ne souscrivent pas aux packs d’investissement clients.
          </p>
        </div>
      )}

      {/* Users Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={isClientsTab ? <Users className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
              title={
                isClientsTab ? 'Aucun client investisseur' : 'Aucun administrateur trouvé'
              }
              description="Aucun compte ne correspond aux filtres sélectionnés."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            {isClientsTab ? (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="px-4 py-3">Investisseur</th>
                    <th className="px-4 py-3">Solde</th>
                    <th className="px-4 py-3">Total gagné</th>
                    <th className="px-4 py-3">Packs / Filleuls</th>
                    <th className="px-4 py-3">Statut</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                  {users.map((u) => (
                    <tr
                      key={u.id}
                      className="hover:bg-[var(--bg-elevated)]/50 transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-[var(--text-primary)]">{u.username}</p>
                        <p className="text-xs text-[var(--text-muted)] tabular-nums">{u.phone}</p>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[var(--brand-gold)] tabular-nums whitespace-nowrap">
                        {formatFCFA(u.balance)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[var(--gain)] tabular-nums whitespace-nowrap">
                        {formatFCFA(u.totalEarned)}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                        {u._count?.subscriptions ?? 0} pack(s) • {u._count?.referrals ?? 0}{' '}
                        filleul(s)
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          {u.isBlocked ? (
                            <Badge tone="loss">
                              <ShieldAlert className="h-3 w-3" />
                              Bloqué
                            </Badge>
                          ) : (
                            <Badge tone="gain">
                              <CheckCircle2 className="h-3 w-3" />
                              Actif
                            </Badge>
                          )}
                          {u.allowFullWithdrawal && (
                            <Badge tone="gold" size="xs">
                              <Wallet className="h-2.5 w-2.5" />
                              Retrait 100 % autorisé
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openUserDetail(u.id)}
                            title="Voir détails"
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleFullWithdrawal(u)}
                            title={
                              u.allowFullWithdrawal
                                ? 'Rétablir le plafond permanent de 80 %'
                                : 'Autoriser le retrait complet (100 %)'
                            }
                            className={`rounded-lg border p-2 cursor-pointer ${
                              u.allowFullWithdrawal
                                ? 'border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--brand-gold)]'
                            }`}
                          >
                            <Wallet className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setBalanceTarget(u);
                              setBalanceDelta('');
                              setBalanceReason('');
                            }}
                            title="Ajuster solde"
                            className="rounded-lg border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] p-2 text-[var(--brand-gold)] hover:brightness-95 cursor-pointer"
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
                            className="rounded-lg border border-[var(--gain-border)] bg-[var(--gain-bg)] p-2 text-[var(--gain)] hover:brightness-95 cursor-pointer"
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
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] hover:text-[var(--brand-secondary)] cursor-pointer"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleRole(u)}
                            title="Promouvoir administrateur"
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] hover:text-[var(--brand-secondary)] cursor-pointer"
                          >
                            <Shield className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleBlock(u)}
                            title={u.isBlocked ? 'Débloquer' : 'Bloquer'}
                            className={`rounded-lg border p-2 cursor-pointer ${
                              u.isBlocked
                                ? 'border-[var(--gain-border)] bg-[var(--gain-bg)] text-[var(--gain)]'
                                : 'border-[var(--loss-border)] bg-[var(--loss-bg)] text-[var(--loss)]'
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
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="px-4 py-3">Administrateur</th>
                    <th className="px-4 py-3">Rôle</th>
                    <th className="px-4 py-3">Inscription</th>
                    <th className="px-4 py-3">Statut</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                  {users.map((u) => {
                    const isSelf = u.id === currentUser?.id;
                    return (
                      <tr
                        key={u.id}
                        className="hover:bg-[var(--bg-elevated)]/50 transition-colors"
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 shrink-0 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-display font-bold text-xs flex items-center justify-center">
                              {(u.username || 'A').charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-bold text-[var(--text-primary)] flex items-center gap-2">
                                <span>{u.username}</span>
                                {isSelf && (
                                  <Badge tone="gain" size="xs">
                                    Vous
                                  </Badge>
                                )}
                              </p>
                              <p className="text-xs text-[var(--text-muted)] tabular-nums">
                                {u.phone}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge tone="blue">
                            <ShieldCheck className="h-3 w-3" />
                            Superviseur
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                          {formatDateTime(u.createdAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          {u.isBlocked ? (
                            <Badge tone="loss">
                              <ShieldAlert className="h-3 w-3" />
                              Bloqué
                            </Badge>
                          ) : (
                            <Badge tone="gain">
                              <CheckCircle2 className="h-3 w-3" />
                              Actif
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openUserDetail(u.id)}
                              title="Voir détails"
                              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPasswordTarget(u);
                                setNewPassword('');
                              }}
                              title="Réinitialiser mot de passe"
                              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] hover:text-[var(--brand-secondary)] cursor-pointer"
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => handleToggleRole(u)}
                              title={
                                isSelf
                                  ? 'Impossible sur votre propre compte'
                                  : 'Rétrograder en client investisseur'
                              }
                              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] hover:text-[var(--brand-gold)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <Shield className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => handleToggleBlock(u)}
                              title={
                                isSelf
                                  ? 'Impossible sur votre propre compte'
                                  : u.isBlocked
                                    ? 'Débloquer'
                                    : 'Bloquer'
                              }
                              className={`rounded-lg border p-2 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer ${
                                u.isBlocked
                                  ? 'border-[var(--gain-border)] bg-[var(--gain-bg)] text-[var(--gain)]'
                                  : 'border-[var(--loss-border)] bg-[var(--loss-bg)] text-[var(--loss)]'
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
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}
      </Card>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
          >
            Précédent
          </button>
          <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
            Page {pagination.page} / {pagination.totalPages} ({pagination.total})
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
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
            className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm"
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="w-full max-w-xl bg-[var(--bg-surface)] border-l border-[var(--border-subtle)] h-full overflow-y-auto p-6 space-y-5 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2">
                    {drawerUser ? drawerUser.username : 'Chargement...'}
                    {drawerUser?.role === 'ADMIN' && <Badge tone="blue">ADMIN</Badge>}
                  </h2>
                  {drawerUser && (
                    <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                      {drawerUser.phone} • Code : {drawerUser.referralCode}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerUser(null)}
                  aria-label="Fermer"
                  className="rounded-xl p-2 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {drawerUser && (
                <>
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="rounded-2xl bg-[var(--bg-elevated)] p-3 border border-[var(--border-subtle)]">
                      <span className="text-[var(--text-muted)]">Solde</span>
                      <p className="mt-1 font-bold text-[var(--brand-gold)] tabular-nums">
                        {formatFCFA(drawerUser.balance)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[var(--bg-elevated)] p-3 border border-[var(--border-subtle)]">
                      <span className="text-[var(--text-muted)]">Total gagné</span>
                      <p className="mt-1 font-bold text-[var(--gain)] tabular-nums">
                        {formatFCFA(drawerUser.totalEarned)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[var(--bg-elevated)] p-3 border border-[var(--border-subtle)]">
                      <span className="text-[var(--text-muted)]">Total retiré</span>
                      <p className="mt-1 font-bold text-[var(--text-primary)] tabular-nums">
                        {formatFCFA(drawerUser.totalWithdrawn)}
                      </p>
                    </div>
                  </div>

                  {drawerUser.role !== 'ADMIN' && (
                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[var(--text-primary)]">
                            Retrait complet (100 %)
                          </span>
                          <Badge tone={drawerUser.allowFullWithdrawal ? 'gold' : 'neutral'} size="xs">
                            {drawerUser.allowFullWithdrawal ? 'Autorisé' : 'Plafonné à 80 %'}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {drawerUser.allowFullWithdrawal
                            ? 'Peut vider 100 % de son solde (minimum 1 000 FCFA).'
                            : 'Plafonné à 80 % (dès 1 250 FCFA) même après 48 jours de contrat, sauf autorisation admin.'}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant={drawerUser.allowFullWithdrawal ? 'secondary' : 'gold'}
                        onClick={() => handleToggleFullWithdrawal(drawerUser)}
                      >
                        <Wallet className="h-3.5 w-3.5" />
                        {drawerUser.allowFullWithdrawal ? 'Restreindre' : 'Autoriser 100 %'}
                      </Button>
                    </div>
                  )}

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
                        className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                          drawerTab === t.id
                            ? 'bg-[var(--brand-secondary)] text-white border-[var(--brand-secondary)]'
                            : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {drawerTab === 'PACKS' && (
                    <div className="space-y-2.5">
                      {drawerUser.subscriptions?.length === 0 ? (
                        <p className="text-xs text-[var(--text-muted)]">Aucune souscription.</p>
                      ) : (
                        drawerUser.subscriptions.map((s) => (
                          <div
                            key={s.id}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <strong className="text-[var(--text-primary)]">{s.pack?.name}</strong>
                              <Badge tone={s.status === 'ACTIVE' ? 'gain' : 'neutral'}>
                                {s.status}
                              </Badge>
                            </div>
                            <p className="mt-1 text-[var(--text-secondary)] tabular-nums">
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
                        <p className="text-xs text-[var(--text-muted)]">Aucun clic enregistré.</p>
                      ) : (
                        drawerUser.clickLogs.map((c) => (
                          <div
                            key={c.id}
                            className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-[var(--text-primary)]">
                                {c.packName} (Clic #{c.clickNumberOfDay})
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)]">
                                {formatDateTime(c.createdAt)}
                              </p>
                            </div>
                            <span className="font-bold text-[var(--gain)] tabular-nums">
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
                        <p className="text-xs text-[var(--text-muted)]">Aucun filleul.</p>
                      ) : (
                        drawerUser.referrals.map((r) => (
                          <div
                            key={r.id}
                            className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-[var(--text-primary)]">
                                {r.username}
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)]">{r.phone}</p>
                            </div>
                            <Badge tone={r.hasActiveOrPastPack ? 'gain' : 'neutral'}>
                              {r.hasActiveOrPastPack ? 'Validé' : 'Inscrit'}
                            </Badge>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {drawerTab === 'TX' && (
                    <div className="space-y-2">
                      {drawerUser.transactions?.length === 0 ? (
                        <p className="text-xs text-[var(--text-muted)]">Aucune transaction.</p>
                      ) : (
                        drawerUser.transactions.map((t) => (
                          <div
                            key={t.id}
                            className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-[var(--text-primary)]">{t.type}</p>
                              <p className="text-[11px] text-[var(--text-muted)]">
                                {formatDateTime(t.createdAt)} • {t.status}
                              </p>
                            </div>
                            <span className="font-bold text-[var(--brand-gold)] tabular-nums">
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          >
            <Card className="w-full max-w-md p-6 relative shadow-2xl">
              <button
                type="button"
                onClick={() => setBalanceTarget(null)}
                aria-label="Fermer"
                className="absolute right-4 top-4 rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
              <Badge tone="gold">Ajustement</Badge>
              <h3 className="mt-2 font-display text-xl font-bold text-[var(--text-primary)]">
                Solde — {balanceTarget.username}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
                Solde actuel : {formatFCFA(balanceTarget.balance)}
              </p>

              <form onSubmit={handleBalanceSubmit} className="mt-4 space-y-4">
                <Input
                  id="bal-delta"
                  label="Montant signé (+ crédit / - débit)"
                  type="number"
                  step="0.01"
                  value={balanceDelta}
                  onChange={(e) => setBalanceDelta(e.target.value)}
                  placeholder="ex: 5000 ou -1500"
                  className="tabular-nums"
                />
                <Input
                  id="bal-reason"
                  label="Motif (journalisé en ADMIN_ADJUSTMENT)"
                  type="text"
                  value={balanceReason}
                  onChange={(e) => setBalanceReason(e.target.value)}
                  placeholder="ex: Bonus commercial / Régularisation"
                />
                <Button type="submit" variant="gold" loading={submitting} className="w-full">
                  Appliquer ajustement
                </Button>
              </form>
            </Card>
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          >
            <Card className="w-full max-w-md p-6 relative shadow-2xl">
              <button
                type="button"
                onClick={() => setAssignTarget(null)}
                aria-label="Fermer"
                className="absolute right-4 top-4 rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
              <Badge tone="gain">Attribution manuelle</Badge>
              <h3 className="mt-2 font-display text-xl font-bold text-[var(--text-primary)]">
                Pack — {assignTarget.username}
              </h3>

              <form onSubmit={handleAssignPackSubmit} className="mt-4 space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="asg-pack"
                    className="block text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Choisir un pack
                  </label>
                  <select
                    id="asg-pack"
                    value={assignPackId}
                    onChange={(e) => setAssignPackId(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
                  >
                    {packs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatFCFA(p.price)})
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={assignTriggerRef}
                    onChange={(e) => setAssignTriggerRef(e.target.checked)}
                    className="h-4 w-4 accent-emerald-600 rounded"
                  />
                  Déclencher le bonus parrainage si premier pack
                </label>

                <Input
                  id="asg-note"
                  label="Note (optionnelle)"
                  type="text"
                  value={assignNote}
                  onChange={(e) => setAssignNote(e.target.value)}
                  placeholder="ex: Activation manuelle suite dépôt vérifié"
                />

                <Button type="submit" loading={submitting} className="w-full">
                  Attribuer et activer
                </Button>
              </form>
            </Card>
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          >
            <Card className="w-full max-w-md p-6 relative shadow-2xl">
              <button
                type="button"
                onClick={() => setPasswordTarget(null)}
                aria-label="Fermer"
                className="absolute right-4 top-4 rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
              <Badge tone="blue">Sécurité</Badge>
              <h3 className="mt-2 font-display text-xl font-bold text-[var(--text-primary)]">
                Mot de passe — {passwordTarget.username}
              </h3>

              <form onSubmit={handleResetPasswordSubmit} className="mt-4 space-y-4">
                <Input
                  id="rst-pwd"
                  label="Nouveau mot de passe (min. 4 caractères)"
                  type="text"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Saisir un mot de passe temporaire"
                />
                <Button type="submit" variant="blue" loading={submitting} className="w-full">
                  Confirmer la réinitialisation
                </Button>
              </form>
            </Card>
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
