import type { Difficulty } from '@tln/shared';

const OPTIONS: { value: Difficulty; label: string; hint: string }[] = [
  { value: 'normal', label: 'Normal', hint: 'The detective is told “Mafia” or “Not Mafia”.' },
  { value: 'difficult', label: 'Difficult', hint: 'The detective receives only cryptic clues.' },
];

/** TV-scale difficulty picker: the active choice is solid gold and its meaning is spelled out beneath. */
export function DifficultyToggle({
  value,
  onChange,
  disabled,
}: {
  value: Difficulty;
  onChange: (d: Difficulty) => void;
  disabled: boolean;
}) {
  const current = OPTIONS.find((o) => o.value === value) ?? OPTIONS[0]!;
  return (
    <div data-testid="difficulty" className="flex flex-col gap-[0.5vw]">
      <span className="text-[1.4vw] uppercase tracking-[0.3em] text-cream/70">Difficulty</span>
      <div className="flex items-center">
        <div role="radiogroup" aria-label="Difficulty" className="inline-flex border-2 border-gold/70">
          {OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={value === o.value}
              disabled={disabled}
              onClick={() => onChange(o.value)}
              className={`px-[1.6vw] py-[0.4vw] font-display text-[2vw] leading-tight transition-colors ${
                value === o.value ? 'bg-gold text-noir' : 'text-cream/70 hover:bg-gold/20'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
      <p className="text-[1.8vw] italic leading-tight text-cream/80">{current.hint}</p>
    </div>
  );
}
