import { useState } from 'react';
import { motion } from 'framer-motion';
import { AttractLoop } from '../../host/howto/AttractLoop';
import { HowToButton } from '../../host/howto/HowToButton';
import { LobbyBackdrop } from '../../host/art/LobbyBackdrop';
import type { GameSettings, LobbyPublicView } from '@tln/shared';
import type { SocketState } from '../../hooks/useSocket';
import { ConnectionStatus } from '../ConnectionStatus';
import { DifficultyToggle } from './DifficultyToggle';
import { SettingsSummary } from './SettingsSummary';
import { JoinPanel } from './JoinPanel';
import { PlayerList } from './PlayerList';
import { ScoreboardPanel } from './ScoreboardPanel';
import { facesOf } from '../../portraits/faces';

export interface LobbyScreenProps {
  /** null until the first `lobby:view` arrives. */
  view: LobbyPublicView | null;
  connection: SocketState;
  error: string | null;
  canStart: boolean;
  needed: number;
  onDifficulty: (d: LobbyPublicView['difficulty']) => void;
  onSettings: (patch: Partial<GameSettings>) => void;
  onStart: () => void;
  onRemove: (id: string) => void;
  /** Forget the evening's results; the button shows only when there are some. */
  onNewEvening?: () => void;
}

/** In-theme wait: a gently pulsing lamp, shown until the server has sent something to draw. */
export function LobbyLoading() {
  return (
    <div data-testid="lobby-loading" role="status" className="m-auto flex flex-col items-center gap-[2vw]">
      <motion.span
        className="block h-[4vw] w-[4vw] rounded-full bg-gold"
        style={{ boxShadow: '0 0 4vw 1.5vw rgba(184, 155, 94, 0.45)' }}
        animate={{ opacity: [0.35, 1, 0.5, 0.95, 0.35] }}
        transition={{ repeat: Infinity, duration: 3.2 }}
      />
      <p className="text-[2.4vw] italic text-cream/70">Opening the doors…</p>
    </div>
  );
}

/** The TV lobby: fills the 16:9 frame (vw/vh units) with the join panel on the left and the guest list on the right. */
export function LobbyScreen({ view, connection, error, canStart, needed, onDifficulty, onSettings, onStart, onRemove, onNewEvening }: LobbyScreenProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  return (
    <main className="relative z-10 flex h-screen w-screen flex-col overflow-hidden px-[4vw] py-[1.6vw]">
      <LobbyBackdrop />
      <header className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-[3.8vw] leading-none">THE LAST NIGHT</h1>
          <p className="mt-[0.5vw] text-[1.8vw] italic tracking-widest text-gold">Blackwood, 1927</p>
        </div>
        {/* The host tray (sound + admin icons) is pinned top-right; keep the status clear of it. */}
        <div className="mr-[18vw] flex items-center gap-[2vw]">
          {view && !view.locked && <HowToButton view={view} open={rulesOpen} onOpenChange={setRulesOpen} />}
          <ConnectionStatus state={connection} className="text-[1.5vw]" />
        </div>
      </header>

      {!view ? (
        <LobbyLoading />
      ) : (
        <div className="mt-[1.2vw] grid min-h-0 flex-1 grid-cols-[38vw_minmax(0,1fr)] gap-[3.5vw]">
          <JoinPanel view={view} />
          <section className="flex min-h-0 flex-col gap-[1vw]">
            <p className="flex items-baseline justify-between border-b-2 border-gold/50 pb-[0.4vw] font-display text-[2vw] text-gold">
              <span>The Guests</span>
              <span data-testid="player-count">
                {view.count} / {view.max}
              </span>
            </p>
            <PlayerList players={view.players} onRemove={onRemove} canRemove={!view.locked} />
            {view.scoreboard.games > 0 && (
              <div className="flex min-h-0 flex-col gap-[0.4vw]">
                <ScoreboardPanel board={view.scoreboard} faces={facesOf(view.players)} />
                {onNewEvening && !view.locked && (
                  <button type="button" data-testid="new-evening" onClick={onNewEvening} className="self-end text-[1.4vw] italic text-cream/60 underline hover:text-cream">
                    New evening
                  </button>
                )}
              </div>
            )}
            <AttractLoop view={view} paused={settingsOpen || rulesOpen} />
            <div className="flex flex-col gap-[1vw]">
              {error && (
                <p role="alert" className="text-[2vw] text-blood" data-testid="host-error">
                  {error}
                </p>
              )}
              <SettingsSummary view={view} onChange={onSettings} onOpenChange={setSettingsOpen} />
              <div className="flex items-end justify-between gap-[1.5vw]">
                <DifficultyToggle value={view.difficulty} onChange={onDifficulty} disabled={view.locked} />
                <button
                  type="button"
                  disabled={!canStart}
                  onClick={onStart}
                  data-testid="start"
                  className="shrink-0 border-2 border-gold bg-burgundy px-[2vw] py-[0.8vw] font-display text-[2.5vw] leading-tight text-cream transition-opacity enabled:hover:bg-burgundy/80 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {view.locked ? 'Starting…' : 'Begin the Night'}
                </button>
              </div>
              {!view.locked && needed > 0 && (
                <p className="text-[1.8vw] italic text-cream/80" data-testid="min-hint">
                  At least {view.min} guests must be here to begin — {needed} more {needed === 1 ? 'is' : 'are'} needed.
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
