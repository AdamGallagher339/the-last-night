import { useEffect, useState, type ReactNode } from 'react';
import type { ArtSet } from '../art/sceneArt';
import { Frame, type Drift } from '../layers/Frame';
import { Summary } from '../Summary';
import type { SceneProps } from './types';

/** Shared ending shell: the cinematic plays, then (after `summaryDelayMs`) the final summary covers it. */
export function Ending({ sky, set, art, drift = 'pull', children, view, onReturnToLobby, ending, summaryDelayMs }: Pick<SceneProps, 'view' | 'onReturnToLobby' | 'ending' | 'summaryDelayMs'> & { sky: string; set: ArtSet; art: ReactNode; drift?: Drift; children: ReactNode }) {
  const [showSummary, setShowSummary] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setShowSummary(true), summaryDelayMs);
    return () => clearTimeout(id);
  }, [summaryDelayMs]);
  return (
    <Frame sky={sky} set={set} art={art} drift={drift}>
      {children}
      {showSummary && <Summary view={view} onReturnToLobby={onReturnToLobby} ending={ending} />}
    </Frame>
  );
}
