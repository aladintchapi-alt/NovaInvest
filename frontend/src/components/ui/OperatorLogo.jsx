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
      className={`${box} shrink-0 inline-flex items-center justify-center overflow-hidden shadow-xs border border-[#1E2733] ${className}`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <rect width="100" height="100" fill="#0D131A" />
        {/* Left white thick rounded arrow pointing up-right */}
        <g
          stroke="#FFFFFF"
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        >
          <path d="M 22.5 26 L 43.5 28 L 43.5 53" />
          <path d="M 17 56 L 41 31" />
        </g>
        {/* Right orange thick rounded arrow pointing down-left (180° mirror) */}
        <g
          transform="rotate(180 50 41.5)"
          stroke="#F37916"
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        >
          <path d="M 22.5 26 L 43.5 28 L 43.5 53" />
          <path d="M 17 56 L 41 31" />
        </g>
        <text
          x="50"
          y="80"
          textAnchor="middle"
          fill="#E87314"
          fontSize="13.2"
          fontWeight="600"
          fontFamily="Plus Jakarta Sans, Arial, sans-serif"
        >
          Orange Money
        </text>
      </svg>
    </span>
  );
}
