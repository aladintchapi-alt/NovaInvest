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
      className={`${box} shrink-0 inline-flex items-center justify-center overflow-hidden shadow-xs border border-neutral-800/80 ${className}`}
    >
      <svg viewBox="0 0 48 48" className="h-full w-full">
        <rect width="48" height="48" fill="#000000" />
        <path
          d="M 10.5 23 Q 19 11.5 31 15.5"
          stroke="#FF7900"
          strokeWidth="4.6"
          strokeLinecap="round"
          fill="none"
        />
        <polygon points="37.2,17.5 30.1,9.5 26.8,19.7" fill="#FF7900" />
        <path
          d="M 37.5 25 Q 29 36.5 17 32.5"
          stroke="#FFFFFF"
          strokeWidth="4.6"
          strokeLinecap="round"
          fill="none"
        />
        <polygon points="10.8,30.5 17.9,38.5 21.2,28.3" fill="#FFFFFF" />
      </svg>
    </span>
  );
}
