import { motion } from 'framer-motion';

const VARIANT_CLASSES = {
  primary:
    'bg-gradient-to-r from-emerald-600 to-emerald-500 text-white border border-transparent shadow-md shadow-emerald-600/20 hover:shadow-lg hover:shadow-emerald-600/30 btn-sheen font-semibold',
  gold:
    'bg-gradient-to-r from-amber-500 to-orange-500 text-white border border-transparent shadow-md shadow-amber-500/25 hover:shadow-lg hover:shadow-amber-500/35 btn-sheen font-semibold',
  navy:
    'bg-[#0F172A] text-white border border-transparent hover:bg-[#1E293B] shadow-sm font-semibold',
  blue:
    'bg-gradient-to-r from-blue-600 to-blue-500 text-white border border-transparent shadow-md shadow-blue-600/20 hover:shadow-lg hover:shadow-blue-600/30 btn-sheen font-semibold',
  secondary:
    'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] font-semibold',
  light:
    'bg-white text-slate-900 border border-white/80 hover:bg-slate-50 shadow-md shadow-black/15 font-semibold',
  ghost:
    'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent font-medium',
  gain:
    'bg-emerald-600 text-white border border-transparent hover:bg-emerald-700 shadow-sm font-semibold',
  danger:
    'bg-[var(--loss-bg)] text-[var(--loss)] border border-[var(--loss-border)] hover:brightness-95 font-semibold',
};

const SIZE_CLASSES = {
  nav: 'h-8 sm:h-10 px-2.5 sm:px-4 rounded-lg sm:rounded-xl text-[11px] sm:text-xs',
  sm: 'min-h-[38px] px-3.5 py-2 rounded-xl text-xs',
  md: 'min-h-[44px] px-5 py-2.5 rounded-xl text-sm',
  lg: 'min-h-[50px] px-6 py-3 rounded-xl text-sm',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...rest
}) {
  const isDisabled = disabled || loading;

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      whileHover={isDisabled ? undefined : { y: -1.5 }}
      whileTap={isDisabled ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      className={`inline-flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...rest}
    >
      {loading && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </motion.button>
  );
}
