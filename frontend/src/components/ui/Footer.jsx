import { Link } from 'react-router-dom';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';
import BrandLogo from './BrandLogo.jsx';

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  const { settings } = useSiteSettings();
  const siteName = settings?.siteName || 'NovaInvest';

  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div>
            <BrandLogo size="sm" />
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Gestion de souscriptions et règlements Mobile Money (Orange Money & MTN MoMo).
            </p>
          </div>

          <nav className="flex flex-wrap items-center gap-6 text-xs font-medium">
            <Link to="/legal/terms" className="hover:text-[var(--brand-primary)] transition-colors">
              Conditions générales
            </Link>
            <Link to="/legal/privacy" className="hover:text-[var(--brand-primary)] transition-colors">
              Confidentialité
            </Link>
            <Link to="/legal/risk" className="hover:text-[var(--brand-primary)] transition-colors">
              Avertissement sur les risques
            </Link>
            <a
              href="mailto:support@novainvest.cm"
              className="text-[var(--brand-primary)] hover:underline transition-colors"
            >
              support@novainvest.cm
            </a>
          </nav>
        </div>

        <div className="border-t border-[var(--border-subtle)] pt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[11px] text-[var(--text-muted)]">
          <p>
            Avertissement : tout placement comporte un risque de perte en capital. Les échéanciers
            et conditions sont régis par les termes contractuels du pack souscrit.
          </p>
          <p className="shrink-0">© {CURRENT_YEAR} {siteName}</p>
        </div>
      </div>
    </footer>
  );
}
