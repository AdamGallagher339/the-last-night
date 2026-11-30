import type { ReactNode } from 'react';
import { isPortraitId, type PortraitId } from '@tln/shared';
import { Bootlegger, Docker, Flapper, Newsboy, Patrolman, Singer } from './artA';
import { Banker, Bartender, Cabbie, Gardener, Nurse, Preacher, Sailor, Socialite } from './artB';
import { Bust, SKIN } from './Bust';

const ART: Record<PortraitId, () => ReactNode> = {
  flapper: Flapper, newsboy: Newsboy, bootlegger: Bootlegger, singer: Singer, patrolman: Patrolman, docker: Docker,
  socialite: Socialite, bartender: Bartender, preacher: Preacher, cabbie: Cabbie, nurse: Nurse, banker: Banker,
  gardener: Gardener, sailor: Sailor,
};

/** Display names for the picker's accessible labels. */
export const PORTRAIT_LABELS: Record<PortraitId, string> = {
  flapper: 'The Flapper', newsboy: 'The Newsboy', bootlegger: 'The Gent in the Fedora', singer: 'The Jazz Singer',
  patrolman: 'The Patrolman', docker: 'The Dock Worker', socialite: 'The Socialite', bartender: 'The Bartender',
  preacher: 'The Preacher', cabbie: 'The Cab Driver', nurse: 'The Nurse', banker: 'The Banker',
  gardener: 'The Gardener', sailor: 'The Sailor',
};

/** A neutral silhouette for an id the build does not know (e.g. a newer server). */
const Unknown = () => <Bust bg="#2a2a2a" skin={SKIN.deep} cloth="#3a3a3a" />;

/** A 1920s townsperson, drawn as a 5:6 portrait. It says nothing about the player's role. */
export function Portrait({ id, className = '', title }: { id: string | undefined; className?: string; title?: string }) {
  const Art = isPortraitId(id) ? ART[id] : Unknown;
  return (
    <svg
      viewBox="0 0 100 120"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      data-portrait={isPortraitId(id) ? id : 'unknown'}
      preserveAspectRatio="xMidYMid slice"
    >
      <Art />
    </svg>
  );
}
