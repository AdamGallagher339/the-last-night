import { useState } from 'react';
import type { DetectivePrivate, PublicPlayer } from '@tln/shared';
import type { PlayerActions } from '../../hooks/usePlayerGame';
import { Countdown } from '../Countdown';
import { PlayerPicker } from '../PlayerPicker';

interface Props {
  detective: DetectivePrivate;
  players: PublicPlayer[];
  endsAt: number | null;
  actions: PlayerActions;
}

/** Detective: choose one living player, investigate, read the result on a noir card. One investigation per night. */
export function DetectivePanel({ detective, players, endsAt, actions }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const { result } = detective;
  return (
    <section data-testid="detective-panel" className="flex w-full flex-1 flex-col gap-4">
      <header className="flex items-center justify-between">
        <h2 className="font-display text-ph-lg text-gold">The Detective</h2>
        <Countdown endsAt={endsAt} className="text-ph-lg" />
      </header>
      {result ? (
        <article data-testid="detective-result" className="tln-fadein flex flex-col gap-3 border-2 border-gold bg-gradient-to-b from-brown to-noir p-6 text-center">
          <p className="text-ph-sm uppercase tracking-widest text-gold/80">{result.kind === 'verdict' ? 'The verdict' : 'A clue'}</p>
          <p className="font-display text-ph-lg text-cream">{result.targetName}</p>
          <p className="text-ph-md italic text-cream/90">{result.text}</p>
        </article>
      ) : (
        <>
          <p className="text-ph-md italic text-cream/70">Whom do you suspect?</p>
          <PlayerPicker options={detective.options} players={players} selfId="" selectedId={selected} onSelect={setSelected} />
          <button
            type="button"
            data-testid="investigate"
            disabled={!selected}
            onClick={() => selected && actions.investigate(selected)}
            className="min-h-[56px] border-2 border-gold bg-burgundy font-display text-ph-lg text-cream disabled:opacity-40"
          >
            Investigate
          </button>
        </>
      )}
    </section>
  );
}
