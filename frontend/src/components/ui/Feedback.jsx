export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-[8px] bg-[#16191D] ${className}`} />;
}

export function EmptyState({ title, description, action = null }) {
  return (
    <div className="rounded-[12px] border border-dashed border-[#22262C] bg-[#111316]/60 px-6 py-10 text-center">
      <p className="font-display text-lg font-medium text-[#F5F5F4]">{title}</p>
      {description && (
        <p className="mt-1.5 mx-auto max-w-md text-sm text-[#8A8F98]">{description}</p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
