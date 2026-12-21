export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-xl bg-[var(--bg-elevated)] ${className}`} />;
}

export function EmptyState({ icon = null, title, description, action = null }) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/50 px-6 py-10 text-center">
      {icon && (
        <div className="mx-auto mb-3 h-11 w-11 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--brand-primary)] shadow-sm">
          {icon}
        </div>
      )}
      <p className="font-display text-lg font-semibold text-[var(--text-primary)]">{title}</p>
      {description && (
        <p className="mt-1.5 mx-auto max-w-md text-sm text-[var(--text-secondary)]">
          {description}
        </p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
