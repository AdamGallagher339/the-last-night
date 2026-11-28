import type { CasebookEntry } from '@tln/shared';

/** The Detective's private notebook: every past result, oldest first. Only rendered inside the tap-to-reveal role overlay. */
export function Casebook({ entries }: { entries: CasebookEntry[] }) {
  return (
    <section data-testid="casebook" className="w-full max-w-sm border border-gold/50 bg-charcoal/90 p-4 text-left">
      <h3 className="font-display text-ph-md text-gold">Casebook</h3>
      {entries.length === 0 ? (
        <p data-testid="casebook-empty" className="mt-2 text-ph-sm italic text-cream/70">No cases yet. Investigate someone tonight.</p>
      ) : (
        <ol className="mt-2 flex flex-col gap-2">
          {entries.map((e) => (
            <li key={`${e.night}-${e.targetId}`} data-testid="casebook-entry" className="border-t border-gold/20 pt-2 text-ph-sm text-cream">
              <span className="uppercase tracking-widest text-gold/80">Night {e.night} · {e.targetName}</span>
              <br />
              {e.text}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
