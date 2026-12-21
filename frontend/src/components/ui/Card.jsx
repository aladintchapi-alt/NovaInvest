export default function Card({
  children,
  elevated = false,
  interactive = false,
  className = '',
  ...rest
}) {
  return (
    <div
      className={`${
        elevated
          ? 'bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-2xl'
          : 'fintech-card'
      } ${interactive ? 'fintech-card-interactive' : ''} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
