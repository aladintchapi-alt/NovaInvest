import { Link } from 'react-router-dom';
import { useLanguage } from '../../hooks/useLanguage.js';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';
import BrandLogo from './BrandLogo.jsx';

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  const { settings } = useSiteSettings();
  const { t } = useLanguage();
  const siteName = settings?.siteName || 'NovaInvest';

  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div>
            <BrandLogo size="sm" />
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              {t('footer.tagline')}
            </p>
          </div>

          <nav className="flex flex-wrap items-center gap-6 text-xs font-medium">
            <Link to="/legal/terms" className="hover:text-[var(--brand-primary)] transition-colors">
              {t('footer.terms')}
            </Link>
            <Link to="/legal/privacy" className="hover:text-[var(--brand-primary)] transition-colors">
              {t('footer.privacy')}
            </Link>
            <Link to="/legal/risk" className="hover:text-[var(--brand-primary)] transition-colors">
              {t('footer.risk')}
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
          <p>{t('footer.disclaimer')}</p>
          <p className="shrink-0">© {CURRENT_YEAR} {siteName}</p>
        </div>
      </div>
    </footer>
  );
}
