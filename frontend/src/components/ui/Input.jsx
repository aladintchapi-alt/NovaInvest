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
            <label htmlFor={id} className="block text-xs font-medium text-[#8A8F98]">
              {label}
            </label>
          )}
          {hint && <span className="text-[11px] text-[#8A8F98]">{hint}</span>}
        </div>
      )}
      <div className="relative">
        <input
          id={id}
          className={`w-full min-h-[44px] rounded-[8px] border bg-[#0A0B0D] px-3.5 py-2.5 text-sm text-[#F5F5F4] placeholder:text-[#5C616A] transition-colors duration-200 focus:outline-none ${
            error
              ? 'border-[#D9534F] focus:border-[#D9534F]'
              : 'border-[#22262C] focus:border-[#C9A96A]'
          } ${rightSlot ? 'pr-11' : ''} ${className}`}
          {...rest}
        />
        {rightSlot && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">{rightSlot}</div>
        )}
      </div>
      {error && <p className="text-xs text-[#D9534F]">{error}</p>}
    </div>
  );
}
