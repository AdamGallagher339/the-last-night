import { useEffect, useRef, useState } from 'react';
import { EVENTS } from '@tln/shared';
import type { AppSocket } from './useSocket';

const SHOW_MS = 7000;

/** The latest public one-line announcement (game:notice, e.g. "Ann has left Blackwood."), cleared after a few seconds. */
export function useNotice(socket: AppSocket | null): string | null {
  const [text, setText] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (!socket) return;
    const onNotice = (p: { text: string }) => {
      setText(p.text);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setText(null), SHOW_MS);
    };
    const onClosed = () => setText(null);
    socket.on(EVENTS.gameNotice, onNotice);
    socket.on(EVENTS.gameClosed, onClosed);
    return () => {
      clearTimeout(timer.current);
      socket.off(EVENTS.gameNotice, onNotice);
      socket.off(EVENTS.gameClosed, onClosed);
    };
  }, [socket]);
  return text;
}
