import type { SocketState } from '../hooks/useSocket';

/** Shown across the top whenever the socket has dropped; the lobby hook resumes the session on reconnect. */
export function ReconnectBanner({ status, message = 'Connection lost. Finding your way back…', tv = false }: { status: SocketState['status']; message?: string; tv?: boolean }) {
  if (status !== 'disconnected') return null;
  return (
    <div
      role="status"
      data-testid="reconnect-banner"
      className={`fixed inset-x-0 top-0 z-[60] border-b border-blood bg-blood/90 px-4 py-2 text-center italic text-cream ${tv ? 'text-[1.8vw]' : 'text-ph-md'}`}
      style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))' }}
    >
      {message}
    </div>
  );
}
