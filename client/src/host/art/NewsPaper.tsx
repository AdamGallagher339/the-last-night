/** A folded newspaper that slides in at the foot of the Town victory: the morning after, the Mafia routed. Art only. */
export function NewsPaper({ className = 'bottom-[5%] right-[5%] w-[24vw]' }: { className?: string }) {
  return (
    <div className={`art-slide-in absolute z-[35] ${className}`} aria-hidden>
      <svg viewBox="0 0 400 270" className="w-full drop-shadow-[0_1vw_2vw_rgba(0,0,0,0.6)]">
        <rect width="400" height="270" fill="#ece3cf" />
        <rect width="400" height="270" fill="#b89b5e" opacity="0.14" />
        <path d="M14 12H386M14 16H386" stroke="#1c1b1a" strokeWidth="1.5" />
        <text x="200" y="40" textAnchor="middle" fontFamily="Limelight, serif" fontSize="24" fill="#1c1b1a">The Blackwood Gazette</text>
        <path d="M14 50H386" stroke="#1c1b1a" strokeWidth="3" />
        <text x="200" y="102" textAnchor="middle" fontFamily="Limelight, serif" fontSize="44" fill="#14110f" textLength="340" lengthAdjust="spacingAndGlyphs">MAFIA ROUTED</text>
        <path d="M14 114H386" stroke="#1c1b1a" strokeWidth="1.5" />
        <rect x="14" y="126" width="120" height="86" fill="#4a4036" />
        <path d="M24 212L58 160L84 188L104 168L124 212Z" fill="#2a231c" />
        <circle cx="96" cy="150" r="9" fill="#d8c9a8" opacity="0.7" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <path key={i} d={`M148 ${132 + i * 10}H386`} stroke="#6a6256" strokeWidth="3" />
        ))}
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M14 ${224 + i * 10}H${i % 2 ? 300 : 386}`} stroke="#6a6256" strokeWidth="3" />
        ))}
      </svg>
    </div>
  );
}
