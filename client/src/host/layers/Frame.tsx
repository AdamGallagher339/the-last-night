import type { ReactNode } from 'react';
import '../art/art.css';
import type { ArtSet } from '../art/sceneArt';
import { Grain, LightLeak, Scrim, Vignette } from '../art/Cinematic';

export type Drift = 'push' | 'pan' | 'pull';

export interface FrameProps {
  /** CSS background of the sky (see `SKY`). */
  sky: string;
  /** Which art set this scene uses (see `ART_FOR_SCENE`). */
  set: ArtSet;
  art?: ReactNode;
  children?: ReactNode;
  /** Slow camera move on the art. */
  drift?: Drift;
  /** Strength of the dark wash behind the text; 0 turns it off. */
  scrim?: number;
}

/**
 * Common scene shell: sky, art on a slowly moving camera with a tiny film-gate weave, a text scrim, vignette,
 * film grain and a light leak as the scene opens. Everything animates transform/opacity only.
 */
export function Frame({ sky, set, art, children, drift = 'push', scrim = 0.45 }: FrameProps) {
  return (
    <div className="tv-art absolute inset-0 overflow-hidden" data-art={set} style={{ background: sky }}>
      <div className="art-weave absolute inset-0">
        <div className={`art-cam art-${drift} absolute inset-0`}>{art}</div>
      </div>
      {scrim > 0 && <Scrim strength={scrim} />}
      <Vignette />
      <Grain />
      <LightLeak />
      <div className="relative z-40 flex h-full w-full flex-col items-center justify-center px-[6vw] text-center">{children}</div>
    </div>
  );
}
