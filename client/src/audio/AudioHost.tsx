import { useEffect, useRef, useState } from 'react';
import { viewClock, type GamePublicView } from '@tln/shared';
import { onSceneEnter } from '../host/sceneEvents';
import { narrationFor } from '../host/narration/narrationFor';
import { HttpKokoroClient } from '../host/narration/kokoroClient';
import { Narrator } from '../host/narration/Narrator';
import { useNow } from '../host/useNow';
import { AudioControls } from './AudioControls';
import { countdownCue, cuesFor } from './cues';
import { AudioEngine } from './engine';

/** Ticks for the last ten seconds of a vote and the closing bell. Rendered only during vote phases. */
function CountdownTicks({ engine, view }: { engine: AudioEngine; view: GamePublicView }) {
  const now = useNow(250);
  const last = useRef<number | null>(null);
  const seconds = view.endsAt === null ? null : Math.max(0, Math.ceil((view.endsAt - viewClock(view, now)) / 1000)); // frozen while paused
  useEffect(() => {
    if (seconds === null || seconds === last.current) return;
    last.current = seconds;
    const cue = countdownCue(view.phase, seconds);
    if (cue) engine.sting(cue);
  }, [engine, seconds, view.phase]);
  return null;
}

/**
 * Host-only sound: turns scene entries into cues and owns the engine and its controls. Mount it before
 * `SceneDirector` so it is subscribed when the first scene announces itself. The game never depends on it.
 */
export function AudioHost({ view }: { view: GamePublicView | null }) {
  const [engine] = useState(() => new AudioEngine());
  const [narrator] = useState(() => new Narrator(engine, undefined, undefined, new HttpKokoroClient()));
  const viewRef = useRef(view);
  viewRef.current = view;

  useEffect(() => {
    const off = onSceneEnter((scene) => {
      engine.play(cuesFor(scene));
      // The voice reads exactly the lines the TV shows, from the public view only.
      if (viewRef.current) narrator.speak(narrationFor(scene, viewRef.current));
    });
    return () => {
      off();
      narrator.stop();
      engine.dispose();
    };
  }, [engine, narrator]);

  const paused = view?.paused ?? false;
  useEffect(() => narrator.setPaused(paused), [narrator, paused]);

  // Back in the lobby (no game view): nothing should keep playing.
  const inGame = view !== null;
  useEffect(() => {
    if (!inGame) {
      engine.stopAll();
      narrator.stop();
    }
  }, [engine, narrator, inGame]);

  return (
    <>
      {view && (view.phase === 'voting' || view.phase === 'runoff') && <CountdownTicks engine={engine} view={view} />}
      <AudioControls engine={engine} narrator={narrator} />
    </>
  );
}
