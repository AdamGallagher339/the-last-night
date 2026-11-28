import type { LobbyPublicView } from '@tln/shared';

/** QR code (server-rendered SVG), room code and the join URL as readable text. */
export function JoinPanel({ view }: { view: LobbyPublicView }) {
  return (
    <section className="panel flex flex-col items-center gap-6 p-10 text-center">
      <img
        src={`/api/qr?text=${encodeURIComponent(view.joinUrl)}`}
        alt={`QR code to join room ${view.code}`}
        className="h-[22rem] w-[22rem] bg-cream p-3"
        data-testid="qr"
      />
      <div>
        <p className="text-ph-md uppercase tracking-[0.3em] text-cream/60">Room code</p>
        <p className="font-display text-tv-lg tracking-[0.2em] text-gold" data-testid="room-code">
          {view.code}
        </p>
      </div>
      <p className="max-w-[28rem] break-all text-ph-lg text-cream/80" data-testid="join-url">
        {view.joinUrl}
      </p>
    </section>
  );
}
