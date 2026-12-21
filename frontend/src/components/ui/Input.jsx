export default function Input({
  label,
  hint,
  error,
  id,
  className = '',
  rightSlot = null,
  ...rest
}) {
  return (
    <div className="space-y-1.5">
      {(label || hint) && (
        <div className="flex items-center justify-between gap-2">
          {label && (
            <label htmlFor={id} className="block text-xs font-semibold text-[var(--text-primary)]">
              {label}
            </label>
          )}
          {hint && <span className="text-[11px] text-[var(--text-muted)]">{hint}</span>}
        </div>
      )}
      <div className="relative">
        <input
          id={id}
          className={`w-full min-h-[44px] rounded-xl border bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all duration-200 focus:outline-none ${
            error
              ? 'border-[var(--loss)] focus:ring-4 focus:ring-red-500/15'
              : 'border-[var(--border-subtle)] focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/12'
          } ${rightSlot ? 'pr-11' : ''} ${className}`}
          {...rest}
        />
        {rightSlot && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">{rightSlot}</div>
        )}
      </div>
      {error && <p className="text-xs font-medium text-[var(--loss)]">{error}</p>}
    </div>
  );
}
