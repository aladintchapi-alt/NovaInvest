const TONES = {
  neutral: 'bg-[#16191D] text-[#8A8F98] border-[#22262C]',
  accent: 'bg-[#C9A96A]/10 text-[#C9A96A] border-[#C9A96A]/30',
  gain: 'bg-[#2FBF8F]/10 text-[#2FBF8F] border-[#2FBF8F]/30',
  loss: 'bg-[#D9534F]/10 text-[#D9534F] border-[#D9534F]/30',
};

export default function Badge({ children, tone = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-0.5 text-[11px] font-medium ${
        TONES[tone] || TONES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}
