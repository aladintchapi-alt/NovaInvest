export default function Card({ children, elevated = false, className = '', ...rest }) {
  return (
    <div
      className={`${
        elevated ? 'bg-[#16191D]' : 'bg-[#111316]'
      } border border-[#22262C] rounded-[12px] ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
