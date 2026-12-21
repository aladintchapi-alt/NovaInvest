import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage.js';
import { useTheme } from '../../hooks/useTheme.js';

const SIZE_CLASSES = {
  sm: 'h-9 w-9 rounded-xl',
  md: 'h-10 w-10 rounded-xl',
  responsive: 'h-8 w-8 sm:h-10 sm:w-10 rounded-lg sm:rounded-xl',
};

export default function ThemeToggle({ size = 'md', className = '' }) {
  const { isDark, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const iconClass = size === 'responsive' ? 'h-4 w-4 sm:h-4.5 sm:w-4.5' : 'h-4.5 w-4.5';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? t('common.themeToLight') : t('common.themeToDark')}
      title={isDark ? t('common.themeLight') : t('common.themeDark')}
      className={`inline-flex shrink-0 items-center justify-center border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer ${sizeClass} ${className}`}
    >
      <motion.span
        key={isDark ? 'moon' : 'sun'}
        initial={{ rotate: -25, opacity: 0, scale: 0.8 }}
        animate={{ rotate: 0, opacity: 1, scale: 1 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="flex items-center justify-center"
      >
        {isDark ? (
          <Sun className={`${iconClass} text-amber-400`} />
        ) : (
          <Moon className={`${iconClass} text-slate-600`} />
        )}
      </motion.span>
    </button>
  );
}
