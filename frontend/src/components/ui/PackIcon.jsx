import { useState } from 'react';

const SIZE_MAP = {
  sm: { box: 'h-9 w-9 rounded-xl', svg: 'h-5 w-5' },
  md: { box: 'h-12 w-12 rounded-2xl', svg: 'h-6 w-6' },
  lg: { box: 'h-14 w-14 rounded-2xl', svg: 'h-7 w-7' },
};

function resolveTier(pack) {
  const key = `${pack?.slug || ''} ${pack?.name || ''}`.toLowerCase();
  if (key.includes('starter')) return 'starter';
  if (key.includes('bronze')) return 'bronze';
  if (key.includes('silver')) return 'silver';
  if (key.includes('gold')) return 'gold';
  if (key.includes('platinum')) return 'platinum';
  if (key.includes('diamond')) return 'diamond';
  return 'default';
}

const TIER_STYLES = {
  starter: 'bg-emerald-500/12 border-emerald-500/25 text-emerald-600',
  bronze: 'bg-orange-500/12 border-orange-500/25 text-orange-700',
  silver: 'bg-slate-500/12 border-slate-400/35 text-slate-600',
  gold: 'bg-amber-500/14 border-amber-500/30 text-amber-600',
  platinum: 'bg-sky-500/12 border-sky-500/25 text-sky-600',
  diamond: 'bg-indigo-500/12 border-indigo-500/25 text-indigo-600',
  default: 'bg-teal-500/12 border-teal-500/25 text-teal-600',
};

function TierVector({ tier, className }) {
  if (tier === 'starter') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          d="M12 20V11"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <path
          d="M12 13C12 9 8.8 6.5 5 6.5c0 4 2.8 6.5 7 6.5Z"
          fill="currentColor"
          fillOpacity="0.22"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M12 11c0-3.8 3.2-6 7-6 0 3.8-2.8 6-7 6Z"
          fill="currentColor"
          fillOpacity="0.4"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M8.5 20h7"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (tier === 'bronze') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          d="M12 3L4.5 6.2V11c0 4.8 3.2 8.4 7.5 10 4.3-1.6 7.5-5.2 7.5-10V6.2L12 3Z"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M12 7.2l1.45 2.9 3.2.46-2.32 2.26.55 3.18L12 14.5l-2.88 1.5.55-3.18-2.32-2.26 3.2-.46L12 7.2Z"
          fill="currentColor"
          fillOpacity="0.35"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (tier === 'silver') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          d="M12 2.8L20 7.4v9.2L12 21.2 4 16.6V7.4L12 2.8Z"
          fill="currentColor"
          fillOpacity="0.16"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M12 2.8v9.2m0 0l8-4.6m-8 4.6L4 7.4m8 4.6v9.2"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeOpacity="0.65"
        />
        <circle cx="12" cy="12" r="2.2" fill="currentColor" fillOpacity="0.45" />
      </svg>
    );
  }

  if (tier === 'gold') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          d="M3.5 16.8L5.2 8l4.3 3.4L12 5.5l2.5 5.9L18.8 8l1.7 8.8H3.5Z"
          fill="currentColor"
          fillOpacity="0.24"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M4.5 19.5h15"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="12" cy="5.5" r="1.4" fill="currentColor" />
        <circle cx="5.2" cy="8" r="1.1" fill="currentColor" />
        <circle cx="18.8" cy="8" r="1.1" fill="currentColor" />
      </svg>
    );
  }

  if (tier === 'platinum') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <circle
          cx="12"
          cy="12"
          r="8.8"
          fill="currentColor"
          fillOpacity="0.12"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M12 4.8L14.1 9.9 19.2 12l-5.1 2.1L12 19.2l-2.1-5.1L4.8 12l5.1-2.1L12 4.8Z"
          fill="currentColor"
          fillOpacity="0.34"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="1.6" fill="currentColor" />
      </svg>
    );
  }

  if (tier === 'diamond') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          d="M6.2 4.5h11.6L21 9.4 12 20.2 3 9.4l3.2-4.9Z"
          fill="currentColor"
          fillOpacity="0.2"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M3 9.4h18M8.7 4.5L7.5 9.4 12 20.2l4.5-10.8-1.2-4.9"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
          strokeOpacity="0.7"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect
        x="4"
        y="6.5"
        width="16"
        height="12"
        rx="3"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M8 6.5V5.2a4 4 0 0 1 8 0v1.3M4 11.5h16"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="12" cy="14.2" r="1.3" fill="currentColor" />
    </svg>
  );
}

export default function PackIcon({ pack, size = 'md', className = '' }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const { box, svg } = SIZE_MAP[size] || SIZE_MAP.md;

  if (pack?.imageUrl && failedUrl !== pack.imageUrl) {
    return (
      <img
        src={pack.imageUrl}
        alt={pack?.name || 'Pack'}
        loading="lazy"
        onError={() => setFailedUrl(pack.imageUrl)}
        className={`${box} shrink-0 object-cover border border-[var(--border-subtle)] bg-[var(--bg-elevated)] ${className}`}
      />
    );
  }

  const tier = resolveTier(pack);
  const toneClass = TIER_STYLES[tier] || TIER_STYLES.default;

  return (
    <div
      className={`${box} shrink-0 border flex items-center justify-center shadow-xs ${toneClass} ${className}`}
    >
      <TierVector tier={tier} className={svg} />
    </div>
  );
}
