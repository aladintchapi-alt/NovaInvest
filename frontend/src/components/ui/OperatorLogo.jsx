const BOX_SIZES = {
  sm: 'h-7 w-7 rounded-lg',
  md: 'h-10 w-10 rounded-xl',
  lg: 'h-12 w-12 rounded-2xl',
};

export default function OperatorLogo({ operator, size = 'md', className = '' }) {
  const box = BOX_SIZES[size] || BOX_SIZES.md;

  if (operator === 'MTN_MOMO') {
    return (
      <span
        aria-hidden="true"
        className={`${box} shrink-0 inline-flex items-center justify-center overflow-hidden shadow-xs border border-[#E5B800]/50 ${className}`}
      >
        <svg viewBox="0 0 40 40" className="h-full w-full">
          <rect width="40" height="40" fill="#FFCC00" />
          <ellipse cx="20" cy="20" rx="16.5" ry="11.5" fill="#003366" />
          <text
            x="20"
            y="18.2"
            textAnchor="middle"
            fill="#FFCC00"
            fontSize="7.4"
            fontWeight="800"
            fontFamily="Plus Jakarta Sans, Arial, sans-serif"
            letterSpacing="0.4"
          >
            MTN
          </text>
          <text
            x="20"
            y="25.6"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="6.6"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, Arial, sans-serif"
          >
            MoMo
          </text>
        </svg>
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${box} shrink-0 inline-flex items-center justify-center overflow-hidden shadow-xs border border-[#EA580C]/40 ${className}`}
    >
      <svg viewBox="0 0 40 40" className="h-full w-full">
        <rect width="40" height="40" fill="#FF7900" />
        <path
          d="M7 14.5h15.5l-3.6-3.6M33 25.5H17.5l3.6 3.6"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <rect x="6" y="17.5" width="28" height="10.5" rx="3" fill="#111111" fillOpacity="0.88" />
        <text
          x="20"
          y="25.2"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="8.8"
          fontWeight="800"
          fontFamily="Plus Jakarta Sans, Arial, sans-serif"
          letterSpacing="0.6"
        >
          OM
        </text>
      </svg>
    </span>
  );
}
