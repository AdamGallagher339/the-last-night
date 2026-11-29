import { useEffect, useRef, useState } from 'react';
import { viewClock, type GamePublicView } from '@tln/shared';
import { onSceneEnter } from '../host/sceneEvents';
import { HttpClipLibrary } from '../host/narration/clipLibrary';
import { spokenFor } from '../host/narration/spokenFor';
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
export function AudioHost({ view, online = false }: { view: GamePublicView | null; online?: boolean }) {
  const [engine] = useState(() => new AudioEngine());
  // Pre-recorded clips work in both modes; the live Kokoro voice (and its loopback host key) exists on the laptop only.
  const [narrator] = useState(() => new Narrator(engine, undefined, undefined, online ? null : new HttpKokoroClient(), new HttpClipLibrary()));
  const viewRef = useRef(view);
  viewRef.current = view;

  useEffect(() => {
    const off = onSceneEnter((scene) => {
      engine.play(cuesFor(scene));
      // The voice reads the TV's lines rewritten for the ear (online: name-free), from the public view only.
      if (viewRef.current) narrator.speak(spokenFor(scene, viewRef.current, online ? 'online' : 'laptop'));
    });
    return () => {
      off();
      narrator.stop();
      engine.dispose();
    };
  }, [engine, narrator, online]);

  const paused = view?.paused ?? false;
  useEffect(() => narrator.setPaused(paused), [narrator, paused]);

  // Back in the lobby (no game view): the lobby record plays (once sound is enabled), nothing else keeps going.
  const inGame = view !== null;
  useEffect(() => {
    if (!inGame) {
      engine.stopAll();
      engine.play({ bed: null, music: 'lobby' });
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
