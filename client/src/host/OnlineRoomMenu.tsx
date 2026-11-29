import { useState } from 'react';
import { hostLink, type HostRoom } from './onlineRoom';

/** Discreet tray button (online only). The secret link stays hidden until asked for: the TV may be on show. */
export function OnlineRoomMenu({ room, onNewRoom }: { room: HostRoom; onNewRoom: () => void }) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [copied, setCopied] = useState(false);
  const link = hostLink(window.location.origin, room);

  const copy = () => {
    void navigator.clipboard?.writeText(link).then(() => setCopied(true), () => setShown(true));
  };
  const close = () => {
    setOpen(false);
    setShown(false);
    setConfirm(false);
    setCopied(false);
  };

  return (
    <div className="relative" data-testid="online-room-menu">
      <button type="button" className="tv-small opacity-60 hover:opacity-100" aria-expanded={open} onClick={() => (open ? close() : setOpen(true))}>
        Room
      </button>
      {open && (
        <div className="panel absolute right-0 top-full z-50 mt-[0.6vw] flex w-[26vw] min-w-64 flex-col gap-[0.8vw] p-[1.2vw] text-left">
          <p className="tv-small">
            Host link: open it on another device to show this same game on that screen. Anyone with the link controls the game, so keep it private.
          </p>
          {shown ? (
            <code className="tv-small break-all text-gold" data-testid="host-link">
              {link}
            </code>
          ) : (
            <div className="flex gap-[0.8vw]">
              <button type="button" className="tv-small underline" onClick={copy}>
                {copied ? 'Copied' : 'Copy host link'}
              </button>
              <button type="button" className="tv-small underline" onClick={() => setShown(true)}>
                Show
              </button>
            </div>
          )}
          {confirm ? (
            <p className="tv-small text-blood">
              Abandon this game room and start a new one?{' '}
              <button type="button" className="underline" onClick={onNewRoom} data-testid="new-room-confirm">
                Yes, new room
              </button>{' '}
              <button type="button" className="underline" onClick={() => setConfirm(false)}>
                Keep this one
              </button>
            </p>
          ) : (
            <button type="button" className="tv-small self-start underline" onClick={() => setConfirm(true)} data-testid="new-room">
              New game room
            </button>
          )}
        </div>
      )}
    </div>
  );
}
