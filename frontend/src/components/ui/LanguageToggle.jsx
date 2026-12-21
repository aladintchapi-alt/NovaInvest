import { Globe } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage.js';

const COMPACT_SIZES = {
  xs: 'h-8 px-1.5 rounded-lg text-[10px]',
  sm: 'h-9 px-2 rounded-xl text-[11px]',
  md: 'h-10 px-2.5 rounded-xl text-[11px]',
};

export default function LanguageToggle({
  compact = false,
  responsive = false,
  size = 'md',
  className = '',
}) {
  const { lang, isSwitching, setLanguage, toggleLanguage, t } = useLanguage();

  const compactClass = COMPACT_SIZES[size] || COMPACT_SIZES.md;
  const segmentedHeight = size === 'sm' ? 'h-9' : 'h-10';

  if (responsive) {
    return (
      <div className={`shrink-0 ${className}`}>
        <button
          type="button"
          disabled={isSwitching}
          onClick={toggleLanguage}
          aria-label={t('common.switchLangLabel')}
          title={t('common.switchLangLabel')}
          className="inline-flex sm:hidden h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 text-[10px] font-bold text-[var(--text-primary)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] transition-colors cursor-pointer disabled:opacity-60"
        >
          <Globe className="h-3.5 w-3.5 text-[var(--brand-primary)] shrink-0" />
          <span>{lang.toUpperCase()}</span>
        </button>

        <div
          role="group"
          aria-label={t('common.switchLangLabel')}
          className="hidden sm:inline-flex h-10 items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5"
        >
          <button
            type="button"
            disabled={isSwitching}
            onClick={() => setLanguage('fr')}
            className={`h-full rounded-lg px-2.5 text-[11px] font-bold transition-all cursor-pointer ${
              lang === 'fr'
                ? 'bg-[var(--brand-primary)] text-white shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            FR
          </button>
          <button
            type="button"
            disabled={isSwitching}
            onClick={() => setLanguage('en')}
            className={`h-full rounded-lg px-2.5 text-[11px] font-bold transition-all cursor-pointer ${
              lang === 'en'
                ? 'bg-[var(--brand-secondary)] text-white shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            EN
          </button>
        </div>
      </div>
    );
  }

  if (compact) {
    return (
      <button
        type="button"
        disabled={isSwitching}
        onClick={toggleLanguage}
        aria-label={t('common.switchLangLabel')}
        title={t('common.switchLangLabel')}
        className={`inline-flex ${compactClass} items-center gap-1 border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-bold text-[var(--text-primary)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] transition-colors cursor-pointer disabled:opacity-60 ${className}`}
      >
        <Globe className="h-3.5 w-3.5 text-[var(--brand-primary)] shrink-0" />
        <span>{lang.toUpperCase()}</span>
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label={t('common.switchLangLabel')}
      className={`inline-flex ${segmentedHeight} items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 ${className}`}
    >
      <button
        type="button"
        disabled={isSwitching}
        onClick={() => setLanguage('fr')}
        className={`h-full rounded-lg px-2.5 text-[11px] font-bold transition-all cursor-pointer ${
          lang === 'fr'
            ? 'bg-[var(--brand-primary)] text-white shadow-xs'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
        }`}
      >
        FR
      </button>
      <button
        type="button"
        disabled={isSwitching}
        onClick={() => setLanguage('en')}
        className={`h-full rounded-lg px-2.5 text-[11px] font-bold transition-all cursor-pointer ${
          lang === 'en'
            ? 'bg-[var(--brand-secondary)] text-white shadow-xs'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
        }`}
      >
        EN
      </button>
    </div>
  );
}
