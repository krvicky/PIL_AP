/** Guide §5.1 signature arc. Decorative only; used once, on the landing page. */
export function OrangeArc({ size = 520, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 520 520" className={className} aria-hidden>
      <defs>
        <linearGradient id="ta-arc" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#FE5304" />
          <stop offset="45%" stopColor="#F7901D" />
          <stop offset="100%" stopColor="#FAB86C" />
        </linearGradient>
      </defs>
      <path d="M 40 520 A 480 480 0 0 1 520 40" fill="none" stroke="url(#ta-arc)" strokeWidth="56" strokeLinecap="butt" />
    </svg>
  );
}
