import type { Difficulty } from '@tln/shared';

const OPTIONS: { value: Difficulty; label: string; hint: string }[] = [
  { value: 'normal', label: 'Normal', hint: 'The detective is told “Mafia” or “Not Mafia”.' },
  { value: 'difficult', label: 'Difficult', hint: 'The detective receives only cryptic clues.' },
];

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
    <div data-testid="difficulty">
      <div role="radiogroup" aria-label="Difficulty" className="inline-flex border border-gold/60">
        {OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            disabled={disabled}
            onClick={() => onChange(o.value)}
            className={`px-8 py-3 font-display text-tv-sm transition-colors ${
              value === o.value ? 'bg-gold text-noir' : 'text-cream/70 hover:bg-gold/20'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-ph-md italic text-cream/60">{current.hint}</p>
    </div>
  );
}
