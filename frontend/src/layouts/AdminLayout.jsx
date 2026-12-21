import {
  ExternalLink,
  Layers,
  LayoutDashboard,
  LogOut,
  Network,
  Package,
  Receipt,
  Settings,
  Users,
  Wallet,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import BrandLogo from '../components/ui/BrandLogo.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useSiteSettings } from '../hooks/useSiteSettings.js';

const ADMIN_GROUPS = [
  {
    title: 'Pilotage',
    items: [
      { to: '/admin/dashboard', label: 'Vue d’ensemble', icon: LayoutDashboard },
      { to: '/admin/subscriptions', label: 'Souscriptions', icon: Layers },
      { to: '/admin/packs', label: 'Offres & Packs', icon: Package },
    ],
  },
  {
    title: 'Finances',
    items: [
      { to: '/admin/withdrawals', label: 'Retraits', icon: Wallet },
      { to: '/admin/transactions', label: 'Transactions', icon: Receipt },
    ],
  },
  {
    title: 'Communauté',
    items: [
      { to: '/admin/users', label: 'Utilisateurs', icon: Users },
      { to: '/admin/referrals', label: 'Parrainage', icon: Network },
    ],
  },
  {
    title: 'Système',
    items: [{ to: '/admin/settings', label: 'Paramètres', icon: Settings }],
  },
];

const FLAT_NAV = ADMIN_GROUPS.flatMap((g) => g.items);

export default function AdminLayout() {
  const { user, isDemoMode, logout } = useAuth();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();

  const isCustomAdmin = Boolean(settings?.customStyleAdmin);

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div
      data-custom-admin={isCustomAdmin ? 'true' : 'false'}
      className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:w-68 lg:flex-col border-r z-30 ${
          isCustomAdmin
            ? 'admin-sidebar-custom'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
        }`}
      >
        <div
          className={`px-5 h-16 border-b flex items-center justify-between gap-2 ${
            isCustomAdmin ? 'border-white/12' : 'border-[var(--border-subtle)]'
          }`}
        >
          <Link to="/admin/dashboard" className="hover:opacity-90 transition-opacity">
            <BrandLogo inverted={isCustomAdmin} suffix="Admin" size="sm" />
          </Link>
          <ThemeToggle
            className={`h-9 w-9 ${
              isCustomAdmin ? 'bg-white/10 border-white/15 text-white hover:bg-white/20' : ''
            }`}
          />
        </div>

        <div className="px-4 pt-4 pb-3">
          <div
            className={`rounded-2xl px-4 py-3 flex items-center gap-3 ${
              isCustomAdmin
                ? 'admin-supervisor-custom'
                : 'border border-[var(--border-subtle)] bg-[var(--brand-secondary-soft)]'
            }`}
          >
            <div className="h-9 w-9 shrink-0 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-display font-bold text-sm flex items-center justify-center shadow-sm">
              {(user?.username || 'A').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p
                className={`text-[10px] font-bold uppercase tracking-wider ${
                  isCustomAdmin ? 'text-emerald-300' : 'text-[var(--brand-secondary)]'
                }`}
              >
                Superviseur
              </p>
              <p
                className={`truncate text-sm font-bold ${
                  isCustomAdmin ? 'text-white' : 'text-[var(--text-primary)]'
                }`}
              >
                {user?.username}
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-5 overflow-y-auto" aria-label="Navigation admin">
          {ADMIN_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <p
                className={`px-3.5 text-[10px] font-bold uppercase tracking-wider ${
                  isCustomAdmin ? 'text-blue-200/70' : 'text-[var(--text-muted)]'
                }`}
              >
                {group.title}
              </p>
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 min-h-[42px] text-sm transition-all duration-200 ${
                      isCustomAdmin
                        ? isActive
                          ? 'admin-nav-custom-active'
                          : 'admin-nav-custom-idle'
                        : isActive
                          ? 'bg-[var(--brand-secondary-soft)] text-[var(--brand-secondary)] font-semibold shadow-sm'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] font-medium'
                    }`
                  }
                >
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div
          className={`p-4 border-t space-y-2 ${
            isCustomAdmin ? 'border-white/12' : 'border-[var(--border-subtle)]'
          }`}
        >
          <Link
            to="/"
            className={`flex w-full items-center justify-center gap-2 rounded-xl border min-h-[42px] px-4 text-xs font-semibold transition-colors ${
              isCustomAdmin
                ? 'border-white/15 bg-white/8 text-slate-200 hover:bg-white/15 hover:text-white'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Site public
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className={`flex w-full items-center justify-center gap-2 rounded-xl border min-h-[42px] px-4 text-xs font-semibold transition-colors cursor-pointer ${
              isCustomAdmin
                ? 'border-rose-400/30 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--loss)] hover:border-[var(--loss-border)] hover:bg-[var(--loss-bg)]'
            }`}
          >
            <LogOut className="h-3.5 w-3.5" />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header
        className={`lg:hidden sticky top-0 z-30 border-b backdrop-blur-md ${
          isCustomAdmin
            ? 'admin-mobile-header-custom'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/95'
        }`}
      >
        <div className="flex items-center justify-between px-4 h-15 gap-2">
          <Link to="/admin/dashboard">
            <BrandLogo inverted={isCustomAdmin} suffix="Admin" size="sm" />
          </Link>
          <div className="flex items-center gap-1.5">
            <ThemeToggle
              className={`h-9 w-9 ${
                isCustomAdmin ? 'bg-white/10 border-white/15 text-white hover:bg-white/20' : ''
              }`}
            />
            <Link
              to="/"
              className={`inline-flex h-9 items-center rounded-xl border px-3 text-xs font-semibold ${
                isCustomAdmin
                  ? 'border-white/15 bg-white/10 text-white'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Déconnexion"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border cursor-pointer ${
                isCustomAdmin
                  ? 'border-white/15 bg-white/10 text-rose-200'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--loss)]'
              }`}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
        <nav
          className="flex items-center gap-1.5 overflow-x-auto px-4 pb-2.5"
          aria-label="Navigation admin mobile"
        >
          {FLAT_NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 min-h-[36px] text-xs font-semibold border transition-all ${
                  isCustomAdmin
                    ? isActive
                      ? 'bg-emerald-500 text-white border-emerald-400 shadow-sm'
                      : 'bg-white/8 text-slate-200 border-white/15'
                    : isActive
                      ? 'bg-[var(--brand-secondary)] text-white border-[var(--brand-secondary)] shadow-sm'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                }`
              }
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      {/* Main */}
      <main className="lg:pl-68 min-h-screen">
        {isDemoMode && (
          <div className="border-b border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] px-4 py-2 text-center text-xs font-medium text-[var(--brand-gold)] flex flex-wrap items-center justify-center gap-3">
            <span>
              Mode démo hors-ligne actif (API injoignable) — Données simulées pour aperçu UI.
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-[var(--brand-gold-border)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-gold)] hover:brightness-95 cursor-pointer"
            >
              Quitter
            </button>
          </div>
        )}
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-9">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
