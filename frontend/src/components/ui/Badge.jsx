const TONES = {
  neutral: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
  accent: 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] border-[var(--brand-gold-border)]',
  gold: 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] border-[var(--brand-gold-border)]',
  blue: 'bg-[var(--brand-secondary-soft)] text-[var(--brand-secondary)] border-blue-200/80',
  gain: 'bg-[var(--gain-bg)] text-[var(--gain)] border-[var(--gain-border)]',
  loss: 'bg-[var(--loss-bg)] text-[var(--loss)] border-[var(--loss-border)]',
};

const SIZE_CLASSES = {
  xs: 'px-2 py-0 text-[10px]',
  sm: 'px-2.5 py-0.5 text-[11px]',
  md: 'px-3.5 py-1 text-xs',
};

export default function Badge({ children, tone = 'neutral', size = 'sm', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap shrink-0 ${
        SIZE_CLASSES[size] || SIZE_CLASSES.sm
      } ${TONES[tone] || TONES.neutral} ${className}`}
    >
      {children}
    </span>
  );
}
