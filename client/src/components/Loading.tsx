/** In-theme waiting state for phones: a softly breathing lamp over a line of text. Never a blank screen. */
export function Loading({ text, testId, className = '' }: { text: string; testId?: string; className?: string }) {
  return (
    <div data-testid={testId} role="status" className={`flex flex-1 flex-col items-center justify-center gap-6 text-center ${className}`}>
      <div aria-hidden className="tln-breathe h-16 w-16 rounded-full bg-gold/40 shadow-[0_0_50px_rgba(184,155,94,0.4)]" />
      <p className="text-ph-md italic text-cream/70">{text}</p>
    </div>
  );
}
