import {
  ArrowUpRight,
  CheckSquare,
  LayoutDashboard,
  LogOut,
  Package,
  Shield,
  Users,
  Wallet,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import Badge from '../components/ui/Badge.jsx';
import Footer from '../components/ui/Footer.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { formatFCFA } from '../utils/format.js';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Accueil', desktopLabel: 'Vue d’ensemble', icon: LayoutDashboard },
  { to: '/packs', label: 'Offres', desktopLabel: 'Offres de placement', icon: Package },
  { to: '/tasks', label: 'Tâches', desktopLabel: 'Validations', icon: CheckSquare },
  { to: '/referrals', label: 'Réseau', desktopLabel: 'Parrainage', icon: Users },
  { to: '/withdrawals', label: 'Retrait', desktopLabel: 'Retraits', icon: Wallet },
];

export default function ClientLayout() {
  const { user, isAdmin, isDemoMode, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#0A0B0D] text-[#F5F5F4] flex flex-col">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:flex-col border-r border-[#22262C] bg-[#0A0B0D] z-30">
        <div className="flex items-center justify-between px-6 h-16 border-b border-[#22262C]">
          <Link to="/" className="font-display text-xl font-medium tracking-tight text-[#F5F5F4]">
            NovaInvest
          </Link>
        </div>

        {/* Account Summary */}
        <div className="px-4 pt-5 pb-3">
          <div className="rounded-[12px] border border-[#22262C] bg-[#111316] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-medium text-[#8A8F98]">@{user?.username}</span>
              <Badge tone={user?.hasActiveOrPastPack ? 'gain' : 'neutral'}>
                {user?.hasActiveOrPastPack ? 'Actif' : 'Standard'}
              </Badge>
            </div>
            <p className="mt-3 text-[11px] uppercase tracking-wider text-[#8A8F98]">
              Solde disponible
            </p>
            <p className="mt-0.5 font-display text-xl text-[#F5F5F4] tabular-nums">
              {formatFCFA(user?.balance)}
            </p>
          </div>
        </div>

        {/* Desktop Nav */}
        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto" aria-label="Navigation client">
          {NAV_ITEMS.map(({ to, desktopLabel, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-[8px] px-3.5 min-h-[44px] text-sm transition-colors duration-150 ${
                  isActive
                    ? 'bg-[#16191D] text-[#F5F5F4] border-l-2 border-[#C9A96A] font-medium'
                    : 'text-[#8A8F98] hover:text-[#F5F5F4] hover:bg-[#111316]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{desktopLabel}</span>
            </NavLink>
          ))}

          {isAdmin && (
            <NavLink
              to="/admin"
              className="mt-4 flex items-center justify-between rounded-[8px] border border-[#22262C] bg-[#111316] px-3.5 min-h-[44px] text-xs font-medium text-[#C9A96A] hover:border-[#C9A96A]/50 transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <Shield className="h-4 w-4" />
                Administration
              </span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </NavLink>
          )}
        </nav>

        <div className="p-4 border-t border-[#22262C]">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-[8px] border border-[#22262C] bg-[#111316] min-h-[44px] px-4 text-xs font-medium text-[#8A8F98] transition-colors hover:text-[#F5F5F4] hover:border-[#30353D] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 border-b border-[#22262C] bg-[#0A0B0D]/95 px-4 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link to="/" className="font-display text-lg text-[#F5F5F4]">
            NovaInvest
          </Link>
          <span className="text-xs text-[#5C616A] truncate">@{user?.username}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-[6px] border border-[#22262C] bg-[#111316] px-2.5 py-1 text-xs font-medium text-[#F5F5F4] tabular-nums">
            {formatFCFA(user?.balance)}
          </span>
          {isAdmin && (
            <NavLink
              to="/admin"
              aria-label="Administration"
              className="rounded-[8px] border border-[#22262C] bg-[#111316] p-2 text-[#C9A96A]"
            >
              <Shield className="h-4 w-4" />
            </NavLink>
          )}
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Déconnexion"
            className="rounded-[8px] border border-[#22262C] bg-[#111316] p-2 text-[#8A8F98] hover:text-[#F5F5F4] cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="lg:pl-64 flex-1 flex flex-col">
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

        <main className="flex-1 mx-auto w-full max-w-6xl px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:py-10">
          <Outlet />
        </main>

        <div className="hidden lg:block">
          <Footer />
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigation mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#22262C] bg-[#0A0B0D]/95 px-2 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 rounded-[8px] min-h-[48px] text-[11px] font-medium transition-colors ${
                  isActive ? 'text-[#C9A96A] bg-[#16191D]' : 'text-[#8A8F98] hover:text-[#F5F5F4]'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
