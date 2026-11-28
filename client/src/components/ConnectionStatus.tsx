import { motion } from 'framer-motion';
import type { SocketState } from '../hooks/useSocket';

const LABEL = { connecting: 'Connecting…', connected: 'Connected', disconnected: 'Connection lost' } as const;

export function ConnectionStatus({ state, className = '' }: { state: SocketState; className?: string }) {
  const dot = state.status === 'connected' ? 'bg-gold' : state.status === 'connecting' ? 'bg-cream/50' : 'bg-blood';
  return (
    <div className={`flex flex-col gap-1 ${className}`} data-testid="connection">
      <div className="flex items-center gap-3">
        <motion.span
          className={`inline-block h-3 w-3 rounded-full ${dot}`}
          animate={{ opacity: state.status === 'connected' ? 1 : [1, 0.3, 1] }}
          transition={{ repeat: Infinity, duration: 1.6 }}
        />
        <span data-testid="status">{LABEL[state.status]}</span>
      </div>
      {state.status === 'connected' && (
        <span className="text-gold" data-testid="device-count">
          {state.counts.devices} {state.counts.devices === 1 ? 'device' : 'devices'} connected
        </span>
      )}
    </div>
  );
}
