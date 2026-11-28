/**
 * Shown to every living player who is not acting. It takes NO props and has no timer, so it is byte-identical for
 * every role and phase: a glance at a neighbour's phone must reveal nothing.
 */
export function SleepScreen() {
  return (
    <div data-testid="sleep-screen" className="flex flex-1 flex-col items-center justify-center gap-8 text-center">
      <div aria-hidden className="tln-breathe h-24 w-24 rounded-full bg-cream/10 shadow-[0_0_60px_rgba(236,227,207,0.25)]" />
      <p className="font-display text-ph-lg text-cream/80">Close your eyes.</p>
    </div>
  );
}
