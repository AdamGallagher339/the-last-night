import { useState, type FormEvent } from 'react';
import type { MafiaPrivate, PublicPlayer } from '@tln/shared';
import type { PlayerActions } from '../../hooks/usePlayerGame';
import { Countdown } from '../Countdown';
import { PlayerPicker } from '../PlayerPicker';

interface Props {
  mafia: MafiaPrivate;
  teammates: { id: string; name: string; alive: boolean }[];
  players: PublicPlayer[];
  selfId: string;
  endsAt: number | null;
  actions: PlayerActions;
}

const MAX_CHAT = 200;

/** The Mafia's night: teammates, live chat, a victim vote with everyone's pick shown, and a Confirm. */
export function MafiaPanel({ mafia, teammates, players, selfId, endsAt, actions }: Props) {
  const [text, setText] = useState('');
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? 'Unknown';
  const mine = mafia.picks.find((p) => p.playerId === selfId);
  const locked = mafia.lockedTargetId !== null;

  // Annotate each option with the teammates who picked it (and whether they confirmed).
  const marks: Record<string, string> = {};
  for (const p of mafia.picks) {
    if (p.playerId === selfId || !p.targetId) continue;
    const note = `${nameOf(p.playerId)}${p.confirmed ? ' · confirmed' : ''}`;
    marks[p.targetId] = marks[p.targetId] ? `${marks[p.targetId]}, ${note}` : note;
  }

  const send = (e: FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    actions.chat(t);
    setText('');
  };

  return (
    <section data-testid="mafia-panel" className="flex w-full flex-1 flex-col gap-4 pb-2">
      <header className="flex items-center justify-between">
        <h2 className="font-display text-ph-lg text-[#e0584f]">The Family</h2>
        <Countdown endsAt={endsAt} className="text-ph-lg" />
      </header>

      <p data-testid="mafia-team" className="text-ph-md text-cream/80">
        {teammates.length ? `Your crew: ${teammates.map((t) => t.name + (t.alive ? '' : ' (dead)')).join(', ')}` : 'You work alone tonight.'}
      </p>

      <div data-testid="mafia-chat" className="flex max-h-40 min-h-20 flex-col gap-1 overflow-y-auto border border-blood/50 bg-noir/60 p-3 text-ph-md">
        {mafia.chat.length === 0 && <p className="italic text-cream/40">Whisper to your crew…</p>}
        {mafia.chat.map((m) => (
          <p key={m.seq} className={m.playerId === selfId ? 'text-right text-gold' : 'text-cream'}>
            <span className="text-ph-sm opacity-60">{m.playerId === selfId ? 'You' : m.name}: </span>
            {m.text}
          </p>
        ))}
      </div>
      <form onSubmit={send} className="flex gap-2">
        <input
          data-testid="chat-input"
          value={text}
          maxLength={MAX_CHAT}
          onChange={(e) => setText(e.target.value)}
          placeholder="Whisper…"
          autoComplete="off"
          enterKeyHint="send"
          className="min-h-[48px] min-w-0 flex-1 border border-gold/40 bg-noir/70 px-3 text-ph-md text-cream placeholder:text-cream/30 focus:border-gold focus:outline-none"
        />
        <button type="submit" data-testid="send" className="min-h-[48px] border border-gold/50 px-4 font-display text-gold active:bg-brown">
          Send
        </button>
      </form>

      <h3 className="text-ph-md uppercase tracking-widest text-cream/60">Choose the victim</h3>
      <PlayerPicker options={mafia.options} players={players} selfId={selfId} selectedId={mine?.targetId ?? null} onSelect={actions.pick} marks={marks} disabled={locked} />

      {mine?.confirmed || locked ? (
        <p data-testid="locked" className="border border-gold/50 bg-burgundy/40 p-3 text-center text-ph-md text-cream">
          {locked ? `The deed is agreed: ${nameOf(mafia.lockedTargetId!)}.` : `You chose ${nameOf(mine!.targetId!)}. Waiting for your crew…`}
        </p>
      ) : (
        <button
          type="button"
          data-testid="confirm"
          disabled={!mine?.targetId}
          onClick={actions.confirm}
          className="min-h-[56px] border-2 border-gold bg-burgundy font-display text-ph-lg text-cream disabled:opacity-40"
        >
          Confirm
        </button>
      )}
    </section>
  );
}
