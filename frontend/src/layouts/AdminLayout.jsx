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
import { useAuth } from '../hooks/useAuth.js';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Vue d’ensemble', icon: LayoutDashboard },
  { to: '/admin/subscriptions', label: 'Souscriptions', icon: Layers },
  { to: '/admin/packs', label: 'Offres & Packs', icon: Package },
  { to: '/admin/withdrawals', label: 'Retraits', icon: Wallet },
  { to: '/admin/users', label: 'Utilisateurs', icon: Users },
  { to: '/admin/referrals', label: 'Parrainage', icon: Network },
  { to: '/admin/transactions', label: 'Transactions', icon: Receipt },
  { to: '/admin/settings', label: 'Paramètres', icon: Settings },
];

export default function AdminLayout() {
  const { user, isDemoMode, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#0A0B0D] text-[#F5F5F4]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:flex-col border-r border-[#22262C] bg-[#0A0B0D] z-30">
        <div className="px-6 h-16 border-b border-[#22262C] flex items-center justify-between">
          <Link to="/admin/dashboard" className="font-display text-xl text-[#F5F5F4]">
            NovaInvest <span className="text-xs font-sans text-[#C9A96A]">Admin</span>
          </Link>
        </div>

        <div className="px-5 py-4 border-b border-[#22262C]">
          <p className="text-[11px] uppercase tracking-wider text-[#8A8F98]">Superviseur</p>
          <p className="mt-0.5 text-sm font-medium text-[#F5F5F4]">@{user?.username}</p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Navigation admin">
          {ADMIN_NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-[8px] px-3.5 min-h-[42px] text-sm transition-colors ${
                  isActive
                    ? 'bg-[#16191D] text-[#F5F5F4] border-l-2 border-[#C9A96A] font-medium'
                    : 'text-[#8A8F98] hover:text-[#F5F5F4] hover:bg-[#111316]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-[#22262C] space-y-2">
          <Link
            to="/"
            className="flex w-full items-center justify-center gap-2 rounded-[8px] border border-[#22262C] bg-[#111316] min-h-[40px] px-4 text-xs font-medium text-[#8A8F98] hover:text-[#F5F5F4] transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Site public
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-[8px] border border-[#22262C] bg-[#111316] min-h-[40px] px-4 text-xs font-medium text-[#8A8F98] hover:text-[#F5F5F4] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 border-b border-[#22262C] bg-[#0A0B0D]/95">
        <div className="flex items-center justify-between px-4 h-14">
          <span className="font-display text-lg text-[#F5F5F4]">
            NovaInvest <span className="text-xs font-sans text-[#C9A96A]">Admin</span>
          </span>
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="rounded-[8px] border border-[#22262C] bg-[#111316] px-3 py-1.5 text-xs text-[#8A8F98]"
            >
              Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Déconnexion"
              className="rounded-[8px] border border-[#22262C] bg-[#111316] p-2 text-[#8A8F98]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
        <nav className="flex items-center gap-1.5 overflow-x-auto px-4 pb-2.5">
          {ADMIN_NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `shrink-0 inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-medium border transition-colors ${
                  isActive
                    ? 'bg-[#C9A96A] text-[#0A0B0D] border-[#C9A96A]'
                    : 'bg-[#111316] text-[#8A8F98] border-[#22262C]'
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
      <main className="lg:pl-64 min-h-screen">
        {isDemoMode && (
          <div className="border-b border-[#C9A96A]/40 bg-[#16191D] px-4 py-2 text-center text-xs text-[#C9A96A] flex flex-wrap items-center justify-center gap-3">
            <span>
              Mode démo hors-ligne actif (API injoignable) — Données simulées pour aperçu UI.
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-[6px] border border-[#C9A96A]/50 px-2.5 py-1 text-[11px] font-medium hover:bg-[#C9A96A]/10 cursor-pointer"
            >
              Quitter
            </button>
          </div>
        )}
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
