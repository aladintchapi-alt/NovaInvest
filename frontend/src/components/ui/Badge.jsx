const TONES = {
  neutral: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
  accent: 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] border-[var(--brand-gold-border)]',
  gold: 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] border-[var(--brand-gold-border)]',
  blue: 'bg-[var(--brand-secondary-soft)] text-[var(--brand-secondary)] border-blue-200/80',
  gain: 'bg-[var(--gain-bg)] text-[var(--gain)] border-[var(--gain-border)]',
  loss: 'bg-[var(--loss-bg)] text-[var(--loss)] border-[var(--loss-border)]',
};

export default function Badge({ children, tone = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
        TONES[tone] || TONES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}
