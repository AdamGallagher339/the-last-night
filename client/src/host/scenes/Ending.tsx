import { useEffect, useState, type ReactNode } from 'react';
import { Summary } from '../Summary';
import { Frame } from '../layers/Frame';
import type { SceneProps } from './types';

/** Shared ending shell: the cinematic plays, then (after `summaryDelayMs`) the final summary covers it. */
export function Ending({ sky, art, children, view, onReturnToLobby, summaryDelayMs }: Pick<SceneProps, 'view' | 'onReturnToLobby' | 'summaryDelayMs'> & { sky: string; art: ReactNode; children: ReactNode }) {
  const [showSummary, setShowSummary] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setShowSummary(true), summaryDelayMs);
    return () => clearTimeout(id);
  }, [summaryDelayMs]);
  return (
    <Frame sky={sky} art={art} smoke>
      {children}
      {showSummary && <Summary view={view} onReturnToLobby={onReturnToLobby} />}
    </Frame>
  );
}
