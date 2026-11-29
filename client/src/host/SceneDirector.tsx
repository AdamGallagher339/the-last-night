import { useEffect, useRef, type ComponentType } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { viewClock, type GamePublicView } from '@tln/shared';
import './host.css';
import { PausedOverlay } from './PausedOverlay';
import { emitSceneEnter } from './sceneEvents';
import { sceneFor, type SceneId } from './sceneFor';
import { Detective } from './scenes/Detective';
import { Discussion } from './scenes/Discussion';
import { Doctor } from './scenes/Doctor';
import { Elimination } from './scenes/Elimination';
import { JesterVictory } from './scenes/JesterVictory';
import { Intro } from './scenes/Intro';
import { Mafia } from './scenes/Mafia';
import { MafiaVictory } from './scenes/MafiaVictory';
import { Murder } from './scenes/Murder';
import { Nightfall } from './scenes/Nightfall';
import { Sleeping } from './scenes/Sleeping';
import { StoryEnds } from './scenes/StoryEnds';
import { Sunrise } from './scenes/Sunrise';
import { TownVictory } from './scenes/TownVictory';
import type { SceneProps } from './scenes/types';
import { Voting } from './scenes/Voting';
import { Watch } from './scenes/Watch';
import { MayorBanner } from './MayorBanner';
import { useNow } from './useNow';

const SCENES: Record<SceneId, ComponentType<SceneProps>> = {
  intro: Intro,
  nightfall: Nightfall,
  sleeping: Sleeping,
  mafia: Mafia,
  doctor: Doctor,
  detective: Detective,
  watch: Watch,
  sunrise: Sunrise,
  murder: Murder,
  discussion: Discussion,
  voting: Voting,
  elimination: Elimination,
  townVictory: TownVictory,
  mafiaVictory: MafiaVictory,
  jesterVictory: JesterVictory,
  storyEnds: StoryEnds,
};

export interface SceneDirectorProps {
  view: GamePublicView;
  onReturnToLobby: () => void;
  ending?: SceneProps['ending'];
  /** Override the clock (tests). */
  now?: number;
  summaryDelayMs?: number;
  /** The room code, so a reload shows the same morning scene. */
  seed?: string;
}

/** Maps the public view to a scene and cross-fades between scenes. Public data only. */
export function SceneDirector({ view, onReturnToLobby, ending, now, summaryDelayMs = 9_000, seed }: SceneDirectorProps) {
  const tick = useNow(250);
  const clock = viewClock(view, now ?? tick); // frozen at the pause moment while paused: countdown and beats stop
  const scene = sceneFor(view, clock);

  // Audio seam (Stage 6): announce each new scene/beat once.
  const last = useRef<string>('');
  useEffect(() => {
    const key = `${scene.id}:${scene.step}`;
    if (key === last.current) return;
    last.current = key;
    emitSceneEnter(scene);
  }, [scene]);

  const Scene = SCENES[scene.id];
  return (
    <MotionConfig reducedMotion="user">
      <PausedOverlay view={view} />
      <MayorBanner view={view} />
      <div className="fixed inset-0 z-10 overflow-hidden bg-noir">
        {/* mode=wait: the outgoing scene fades fully out before the next scene's text fades in. */}
        <AnimatePresence mode="wait">
          <motion.div
            key={scene.id}
            data-testid="scene"
            data-scene={scene.id}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.6 } }}
            transition={{ duration: 0.9 }}
          >
            <Scene view={view} step={scene.step} now={clock} seed={seed} onReturnToLobby={onReturnToLobby} ending={ending} summaryDelayMs={summaryDelayMs} />
          </motion.div>
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
