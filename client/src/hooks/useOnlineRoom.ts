import { useCallback, useEffect, useState } from 'react';
import { clearRoom, createRoom, loadRoom, parseHostFragment, saveRoom, type HostRoom } from '../host/onlineRoom';

export type OnlineRoomState = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; room: HostRoom };

/**
 * Online host: adopt a room from the `#host=` link, else the one saved in this browser, else create a new one.
 * `fresh` abandons the current room and creates another (also used when the server says our token is no longer valid).
 */
export function useOnlineRoom(): { state: OnlineRoomState; fresh: () => void } {
  const [state, setState] = useState<OnlineRoomState>({ status: 'loading' });

  const fresh = useCallback(() => {
    clearRoom();
    setState({ status: 'loading' });
    createRoom().then(
      (room) => {
        saveRoom(room);
        setState({ status: 'ready', room });
      },
      (e: Error) => setState({ status: 'error', message: e.message }),
    );
  }, []);

  useEffect(() => {
    const linked = parseHostFragment(window.location.hash);
    if (linked) {
      saveRoom(linked);
      window.history.replaceState(null, '', window.location.pathname + window.location.search); // the token leaves the address bar
    }
    const known = linked ?? loadRoom();
    if (known) setState({ status: 'ready', room: known });
    else fresh();
  }, [fresh]);

  return { state, fresh };
}
