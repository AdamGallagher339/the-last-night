import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ChatMessage } from '@tln/shared';

const MAX_CHAT = 200;

/** The dead talk to the dead. Sent through `ghost:chat`; the server delivers it to ghosts only. */
export function GhostChat({ chat, selfId, send }: { chat: ChatMessage[]; selfId: string; send: (text: string) => void }) {
  const [text, setText] = useState('');
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat.length]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    send(t);
    setText('');
  };

  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-ph-md uppercase tracking-widest text-cream/60">Ghost chat</h3>
      <div ref={box} data-testid="ghost-chat" className="flex max-h-48 min-h-20 flex-col gap-1 overflow-y-auto border border-cream/20 bg-noir/60 p-3 text-ph-md">
        {chat.length === 0 && <p className="italic text-cream/40">Only the dead can hear you…</p>}
        {chat.map((m) => (
          <p key={m.seq} className={`break-words ${m.playerId === selfId ? 'text-right text-gold' : 'text-cream'}`}>
            <span className="text-ph-sm opacity-60">{m.playerId === selfId ? 'You' : m.name}: </span>
            {m.text}
          </p>
        ))}
      </div>
      <form onSubmit={submit} className="flex gap-2">
        <input
          data-testid="ghost-input"
          value={text}
          maxLength={MAX_CHAT}
          onChange={(e) => setText(e.target.value)}
          placeholder="Haunt…"
          autoComplete="off"
          enterKeyHint="send"
          className="min-h-[48px] min-w-0 flex-1 border border-cream/30 bg-noir/70 px-3 text-ph-md text-cream placeholder:text-cream/30 focus:border-gold focus:outline-none"
        />
        <button type="submit" data-testid="ghost-send" className="min-h-[48px] border border-gold/50 px-4 font-display text-gold active:bg-brown">
          Send
        </button>
      </form>
    </section>
  );
}
