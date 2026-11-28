import { useEffect, useState } from 'react';
import { NAMESPACES, type ServerInfo } from '@tln/shared';
import { ConnectionStatus } from '../components/ConnectionStatus';
import { useSocket } from '../hooks/useSocket';

export function Host() {
  const socket = useSocket(NAMESPACES.host);
  const [info, setInfo] = useState<ServerInfo | null>(null);

  useEffect(() => {
    fetch('/api/info')
      .then((r) => r.json())
      .then(setInfo)
      .catch(() => setInfo(null));
  }, []);

  return (
    <main className="relative z-10 flex min-h-screen flex-col justify-between p-16 text-tv-sm">
      <header className="flex items-start justify-between">
        <h1 className="font-display text-tv-lg">The Last Night</h1>
        <ConnectionStatus state={socket} className="text-tv-sm" />
      </header>
      <section className="panel self-center p-12 text-center">
        <p className="mb-4 text-tv-sm text-cream/70">Join on your phone — same Wi‑Fi</p>
        <p className="font-display text-tv-md text-gold" data-testid="join-url">
          {info ? `${info.joinBaseUrl}/join` : '…'}
        </p>
      </section>
      <footer />
    </main>
  );
}
