import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { EVENTS, type ClientToServer, type DevicesCount, type NAMESPACES, type ServerToClient } from '@tln/shared';

export type SocketState = {
  status: 'connecting' | 'connected' | 'disconnected';
  counts: DevicesCount;
  socket: AppSocket | null;
};

export type AppSocket = Socket<ServerToClient, ClientToServer>;

type Namespace = (typeof NAMESPACES)[keyof typeof NAMESPACES];

const EMPTY: DevicesCount = { devices: 0, hosts: 0, players: 0 };

/** Connects to a Socket.IO namespace and tracks status and the connected-device count. */
export function useSocket(
  namespace: Namespace,
  opts: { auth?: Record<string, string>; enabled?: boolean; onConnectError?: (error: Error) => void } = {},
): SocketState {
  const { enabled = true } = opts;
  const onConnectError = useRef(opts.onConnectError);
  onConnectError.current = opts.onConnectError;
  const authKey = JSON.stringify(opts.auth ?? null);
  const [state, setState] = useState<SocketState>({ status: 'connecting', counts: EMPTY, socket: null });

  useEffect(() => {
    if (!enabled) return;
    const socket: AppSocket = io(namespace, { auth: JSON.parse(authKey) ?? undefined });
    setState((s) => ({ ...s, socket }));
    socket.on('connect', () => setState((s) => ({ ...s, status: 'connected' })));
    socket.on('disconnect', () => setState({ status: 'disconnected', counts: EMPTY, socket }));
    socket.on('connect_error', (error) => onConnectError.current?.(error));
    socket.on(EVENTS.devicesCount, (counts) => setState((s) => ({ ...s, counts })));
    return () => void socket.close();
  }, [namespace, enabled, authKey]);

  return state;
}
