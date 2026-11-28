import { useParams } from 'react-router-dom';
import { NAMESPACES } from '@tln/shared';
import { ConnectionStatus } from '../components/ConnectionStatus';
import { useSocket } from '../hooks/useSocket';

export function Join() {
  const { code } = useParams();
  const socket = useSocket(NAMESPACES.player);

  return (
    <main className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-8 px-6 text-center">
      <h1 className="font-display text-ph-xl">The Last Night</h1>
      {code && (
        <p className="text-ph-md text-cream/70">
          Room code{' '}
          <span className="font-display tracking-widest text-gold" data-testid="room-code">
            {code.toUpperCase()}
          </span>
        </p>
      )}
      <ConnectionStatus state={socket} className="items-center text-ph-md" />
    </main>
  );
}
