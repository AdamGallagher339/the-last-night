import { useEffect, useMemo } from 'react';
import type { ErrorPayload, GamePrivateView, GamePublicView } from '@tln/shared';
import type { PlayerActions } from '../hooks/usePlayerGame';
import { Loading } from '../components/Loading';
import { DeadScreen } from './DeadScreen';
import { DiscussionScreen } from './day/DiscussionScreen';
import { EliminationScreen } from './day/EliminationScreen';
import { MorningScreen } from './day/MorningScreen';
import { VotePanel } from './day/VotePanel';
import { GameOverScreen } from './GameOverScreen';
import { BodyguardPanel } from './night/BodyguardPanel';
import { DetectivePanel } from './night/DetectivePanel';
import { DoctorPanel } from './night/DoctorPanel';
import { MafiaPanel } from './night/MafiaPanel';
import { SleepScreen } from './night/SleepScreen';
import { MayorReveal } from './day/MayorReveal';
import { HowToLink } from './howto/HowToLink';
import { MyRoleButton } from './role/MyRoleButton';
import { RoleReveal } from './role/RoleReveal';
import { PausedClock } from './Countdown';
import { PausedBanner } from './PausedBanner';
import { pickScreen } from './screens';
import { ActionToast, useActionToast } from './feel/ActionToast';
import { TurnCue } from './feel/TurnCue';
import { usePhaseVibration, useVibratePref } from './feel/usePhaseVibration';
import { useWakeLock } from './feel/useWakeLock';
import { VibrateToggle } from './feel/VibrateToggle';
import './player.css';

interface Props {
  pub: GamePublicView | null;
  priv: GamePrivateView | null;
  actions: PlayerActions;
  error: ErrorPayload | null;
  dismissError: () => void;
  /** A one-line public announcement (a player left), shown for a few seconds. */
  notice?: string | null;
}

const ERROR_MS = 6000;

/** Phone game shell: one full-screen view per phase, an in-theme error toast, and the always-available "My role". */
export function PlayerGame({ pub, priv, actions, error, dismissError, notice = null }: Props) {
  useEffect(() => {
    if (!error) return;
    const id = setTimeout(dismissError, ERROR_MS);
    return () => clearTimeout(id);
  }, [error, dismissError]);

  const screen = pickScreen(pub, priv);
  const [vibrate, setVibrate] = useVibratePref();
  usePhaseVibration(pub?.phase ?? null, priv?.alive ?? null, vibrate);
  useWakeLock(!!pub && pub.phase !== 'lobby' && pub.phase !== 'gameOver');

  // Confirmations live in this phone's own state: only the phone that acted ever shows one.
  const toast = useActionToast();
  useEffect(() => {
    if (error) toast.clear();
  }, [error, toast.clear]);
  const confirmed = useMemo<PlayerActions>(
    () => ({
      ...actions,
      confirm: () => (actions.confirm(), toast.show('Choice confirmed')),
      protect: (id) => (actions.protect(id), toast.show('Protection set')),
      investigate: (id) => (actions.investigate(id), toast.show('Investigation under way')),
      guard: (id) => (actions.guard(id), toast.show('Guard set')),
      revealMayor: () => (actions.revealMayor(), toast.show('You have revealed yourself')),
      vote: (id) => (actions.vote(id), toast.show('Vote cast')),
    }),
    [actions, toast.show],
  );
  const showRoleButton = priv && screen !== 'wait' && screen !== 'reveal';

  return (
    <PausedClock.Provider value={pub?.paused ? pub.pausedAt : null}>
    <div className="tln-shell relative z-10 mx-auto flex w-full max-w-md flex-col" data-testid="player-game" data-screen={screen}>
      {pub?.paused && <PausedBanner pub={pub} />}
      {notice && (
        <p role="status" data-testid="player-notice" className="tln-fadein mb-3 w-full border border-gold/40 bg-charcoal/80 p-3 text-center text-ph-md italic text-cream">
          {notice}
        </p>
      )}
      {error && (
        <button type="button" role="alert" onClick={dismissError} className="tln-fadein mb-3 w-full border border-blood bg-blood/30 p-3 text-center text-ph-md italic text-cream">
          {error.message}
        </button>
      )}
      {pub && priv ? <Screen screen={screen} pub={pub} priv={priv} actions={confirmed} /> : <Waiting />}
      {priv?.mayor && (screen === 'discussion' || screen === 'vote') && <MayorReveal mayor={priv.mayor} actions={confirmed} />}
      {showRoleButton && <MyRoleButton role={priv.role} casebook={priv.detective?.casebook} />}
      {showRoleButton && pub && <HowToLink settings={pub.settings} difficulty={pub.difficulty} />}
      {showRoleButton && <VibrateToggle on={vibrate} onChange={setVibrate} />}
      <ActionToast text={toast.text} />
    </div>
    </PausedClock.Provider>
  );
}

function Waiting() {
  return <Loading testId="game-wait" text="The night is about to begin…" />;
}

function Screen({ screen, pub, priv, actions }: { screen: ReturnType<typeof pickScreen>; pub: GamePublicView; priv: GamePrivateView; actions: PlayerActions }) {
  const selfId = priv.playerId;
  switch (screen) {
    case 'reveal':
      return <RoleReveal role={priv.role} settings={pub.settings} />;
    case 'mafia':
      return (
        <TurnCue>
          <MafiaPanel mafia={priv.mafia!} teammates={priv.teammates ?? []} players={pub.players} selfId={selfId} endsAt={pub.endsAt} actions={actions} />
        </TurnCue>
      );
    case 'doctor':
      return (
        <TurnCue>
          <DoctorPanel doctor={priv.doctor!} players={pub.players} selfId={selfId} endsAt={pub.endsAt} actions={actions} />
        </TurnCue>
      );
    case 'detective':
    {
      const panel = <DetectivePanel detective={priv.detective!} players={pub.players} endsAt={pub.endsAt} actions={actions} />;
      return priv.detective!.canAct ? <TurnCue>{panel}</TurnCue> : panel;
    }
    case 'bodyguard':
      return (
        <TurnCue>
          <BodyguardPanel bodyguard={priv.bodyguard!} players={pub.players} selfId={selfId} endsAt={pub.endsAt} actions={actions} />
        </TurnCue>
      );
    case 'morning':
      return <MorningScreen endsAt={pub.endsAt} />;
    case 'discussion':
      return <DiscussionScreen endsAt={pub.endsAt} />;
    case 'vote':
      return priv.vote && pub.voting ? (
        <VotePanel vote={priv.vote} voting={pub.voting} players={pub.players} selfId={selfId} endsAt={pub.endsAt} actions={actions} />
      ) : (
        <Waiting />
      );
    case 'elimination':
      return <EliminationScreen elimination={pub.elimination ?? { playerId: null }} rounds={pub.voteRounds} players={pub.players} />;
    case 'dead':
      return <DeadScreen pub={pub} priv={priv} actions={actions} />;
    case 'gameOver':
      return <GameOverScreen pub={pub} selfId={selfId} />;
    case 'sleep':
      return <SleepScreen />;
    default:
      return <Waiting />;
  }
}
