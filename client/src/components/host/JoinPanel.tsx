import type { LobbyPublicView } from '@tln/shared';

/** Split `http://host:port/join/CODE` so the origin may wrap but `/join/CODE` is one unbreakable piece. */
export function splitJoinUrl(url: string): { origin: string; path: string } {
  const i = url.lastIndexOf('/join/');
  return i < 0 ? { origin: '', path: url } : { origin: url.slice(0, i), path: url.slice(i) };
}

/** QR code (server-rendered SVG), huge room code and the join URL, sized in vw/vh to fill a TV. */
export function JoinPanel({ view }: { view: LobbyPublicView }) {
  const { origin, path } = splitJoinUrl(view.joinUrl);
  return (
    <section className="panel flex min-h-0 flex-col items-center justify-center gap-[1.4vw] p-[1.8vw] text-center">
      <img
        src={`/api/qr?text=${encodeURIComponent(view.joinUrl)}`}
        alt={`QR code to join room ${view.code}`}
        className="aspect-square h-[36vh] bg-cream p-[0.8vw]"
        data-testid="qr"
      />
      <div>
        <p className="text-[1.5vw] uppercase tracking-[0.3em] text-cream/70">Room code</p>
        <p className="font-display text-[6.5vw] leading-none tracking-[0.1em] text-gold" data-testid="room-code">
          {view.code}
        </p>
      </div>
      <p className="text-[2vw] leading-tight text-cream/90" data-testid="join-url">
        {origin && <span className="block whitespace-nowrap">{origin}</span>}
        <span className="block whitespace-nowrap font-semibold text-gold">{path}</span>
      </p>
    </section>
  );
}
