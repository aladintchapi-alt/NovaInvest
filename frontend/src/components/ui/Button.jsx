const VARIANT_CLASSES = {
  primary:
    'bg-[#C9A96A] text-[#0A0B0D] hover:bg-[#D8BA7E] border border-[#C9A96A] font-medium',
  secondary:
    'bg-[#16191D] text-[#F5F5F4] hover:bg-[#1D2127] border border-[#22262C] hover:border-[#30353D] font-medium',
  ghost:
    'bg-transparent text-[#8A8F98] hover:text-[#F5F5F4] hover:bg-[#16191D] border border-transparent font-medium',
  gain:
    'bg-[#2FBF8F] text-[#0A0B0D] hover:bg-[#3BD19F] border border-[#2FBF8F] font-medium',
  danger:
    'bg-[#16191D] text-[#D9534F] hover:bg-[#D9534F]/10 border border-[#D9534F]/40 font-medium',
};

const SIZE_CLASSES = {
  sm: 'min-h-[38px] px-3.5 py-2 text-xs',
  md: 'min-h-[44px] px-5 py-2.5 text-sm',
  lg: 'min-h-[48px] px-6 py-3 text-sm',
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
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-[8px] transition-colors duration-200 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...rest}
    >
      {loading && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}
