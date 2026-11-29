import type { PublicPlayer } from '@tln/shared';
import { PortraitThumb } from '../portraits/PortraitThumb';

interface Props {
  /** Ids the server allows, in server order. */
  options: string[];
  players: PublicPlayer[];
  selfId: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Small annotation per option, e.g. teammates who picked it. */
  marks?: Record<string, string>;
  disabled?: boolean;
}

/** Big tap targets (min 56px) listing the players the server says may be chosen. */
export function PlayerPicker({ options, players, selfId, selectedId, onSelect, marks = {}, disabled }: Props) {
  const name = (id: string) => players.find((p) => p.id === id)?.name ?? 'Unknown';
  const portrait = (id: string) => players.find((p) => p.id === id)?.portrait;
  return (
    <ul className="flex w-full flex-col gap-2">
      {options.map((id) => {
        const selected = id === selectedId;
        return (
          <li key={id}>
            <button
              type="button"
              data-testid={`option-${id}`}
              aria-pressed={selected}
              disabled={disabled}
              onClick={() => onSelect(id)}
              className={`flex min-h-[56px] w-full items-center justify-between gap-3 border px-4 py-2 text-left font-display text-ph-md transition-colors disabled:opacity-50 ${
                selected ? 'border-gold bg-burgundy text-cream' : 'border-gold/30 bg-charcoal/80 text-cream/90 active:bg-brown'
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <PortraitThumb id={portrait(id)} className="h-10 w-[2rem]" />
                <span className="truncate">
                {name(id)}
                {id === selfId && <span className="ml-2 text-ph-sm text-cream/50">(you)</span>}
                </span>
              </span>
              {marks[id] && <span className="shrink-0 font-serif text-ph-sm italic text-gold">{marks[id]}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
