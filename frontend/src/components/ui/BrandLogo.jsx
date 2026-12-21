import { useState } from 'react';
import { useSiteSettings } from '../../hooks/useSiteSettings.js';

const LOGO_SIZES = {
  sm: {
    icon: 'h-8 w-8 rounded-lg',
    svg: 'h-4.5 w-4.5',
    text: 'text-lg',
    gap: 'gap-2',
  },
  md: {
    icon: 'h-9 w-9 rounded-xl',
    svg: 'h-5 w-5',
    text: 'text-xl',
    gap: 'gap-2.5',
  },
  responsive: {
    icon: 'h-7 w-7 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl',
    svg: 'h-4 w-4 sm:h-5 sm:w-5',
    text: 'text-[15px] sm:text-xl',
    gap: 'gap-1.5 sm:gap-2.5',
  },
};

export default function BrandLogo({ suffix = null, inverted = false, size = 'md', className = '' }) {
  const { settings } = useSiteSettings();
  const [failedLogoUrl, setFailedLogoUrl] = useState(null);

  const dims = LOGO_SIZES[size] || LOGO_SIZES.md;
  const siteName = (settings?.siteName || 'NovaInvest').trim() || 'NovaInvest';
  const showCustomLogo = Boolean(settings?.logoUrl && failedLogoUrl !== settings.logoUrl);

  const hasNovaSplit = siteName.startsWith('Nova') && siteName.length > 4;

  return (
    <span className={`inline-flex items-center ${dims.gap} select-none ${className}`}>
      {showCustomLogo ? (
        <img
          src={settings.logoUrl}
          alt={siteName}
          onError={() => setFailedLogoUrl(settings.logoUrl)}
          className={`${dims.icon} shrink-0 object-cover border ${
            inverted ? 'border-white/25' : 'border-[var(--border-subtle)]'
          } shadow-sm`}
        />
      ) : (
        <span
          className={`${dims.icon} shrink-0 bg-gradient-to-br from-emerald-500 via-teal-500 to-blue-600 flex items-center justify-center shadow-sm shadow-emerald-600/25`}
        >
          <svg
            viewBox="0 0 24 24"
            className={`${dims.svg} text-white`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 17V7l7 10V7" />
            <path d="M16 17l3-10" />
            <circle cx="19" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
          </svg>
        </span>
      )}
      <span
        className={`font-display ${dims.text} font-bold tracking-tight ${
          inverted ? 'text-white' : 'text-[var(--text-primary)]'
        }`}
      >
        {hasNovaSplit ? (
          <>
            Nova
            <span className={inverted ? 'text-emerald-300' : 'text-[var(--brand-primary)]'}>
              {siteName.slice(4)}
            </span>
          </>
        ) : (
          siteName
        )}
        {suffix && (
          <span
            className={`ml-1.5 rounded-md px-1.5 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wide align-middle ${
              inverted
                ? 'bg-white/15 text-white'
                : 'bg-[var(--brand-secondary-soft)] text-[var(--brand-secondary)]'
            }`}
          >
            {suffix}
          </span>
        )}
      </span>
    </span>
  );
}
