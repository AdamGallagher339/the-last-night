import { PORTRAIT_IDS, type PortraitId } from '@tln/shared';
import { PORTRAIT_LABELS, Portrait } from './Portrait';

interface Props {
  /** The chosen portrait; undefined until the player picks (the server then deals a free one). */
  value: PortraitId | undefined;
  /** Portraits other guests already hold: marked, but still allowed. */
  taken?: readonly string[];
  onChange: (id: PortraitId) => void;
}

/** A swipeable two-row grid of portraits (scroll-snap, 72px wide tap targets). */
export function PortraitPicker({ value, taken = [], onChange }: Props) {
  return (
    <div
      data-testid="portrait-picker"
      className="-mx-2 grid auto-cols-[4.5rem] grid-flow-col grid-rows-2 gap-2 overflow-x-auto px-2 pb-2 [scroll-snap-type:x_proximity]"
    >
      {PORTRAIT_IDS.map((id) => {
        const selected = id === value;
        const isTaken = taken.includes(id);
        return (
          <button
            key={id}
            type="button"
            data-testid={`portrait-option-${id}`}
            data-taken={isTaken}
            aria-pressed={selected}
            aria-label={PORTRAIT_LABELS[id]}
            onClick={() => onChange(id)}
            className={`relative aspect-[5/6] overflow-hidden border-2 [scroll-snap-align:start] ${
              selected ? 'border-gold ring-2 ring-gold' : 'border-gold/25'
            } ${isTaken && !selected ? 'opacity-50' : ''}`}
          >
            <Portrait id={id} className="h-full w-full" />
            {isTaken && !selected && <span className="absolute bottom-0 right-0 bg-noir/80 px-1 text-[0.6rem] text-cream/80">taken</span>}
          </button>
        );
      })}
    </div>
  );
}
