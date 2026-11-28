import type { SocketState } from '../hooks/useSocket';

/** Shown across the top whenever the socket has dropped; the lobby hook resumes the session on reconnect. */
export function ReconnectBanner({ status }: { status: SocketState['status'] }) {
  if (status !== 'disconnected') return null;
  return (
    <div
      role="status"
      data-testid="reconnect-banner"
      className="fixed inset-x-0 top-0 z-50 border-b border-blood bg-blood/90 px-4 py-2 text-center text-ph-md italic text-cream"
      style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))' }}
    >
      Connection lost. Finding your way back…
    </div>
  );
}
