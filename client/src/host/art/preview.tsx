import { createRoot } from 'react-dom/client';
import '../../index.css';
import '../host.css';
import { Murder } from '../scenes/Murder';
import { fixture, NOW } from '../testing/fixtures';
import { MORNING_SCENES, pickScene, type MorningKind, type SceneVariant } from './death/pick';

/**
 * Dev-only page for the TV fit test (`e2e/qa-tv-scenes.spec.ts`): `/art-preview.html?scene=pier` shows one morning scene
 * exactly as the TV would, found by searching for a night whose pick is that scene. It is not in the production build.
 */
const scene = new URLSearchParams(location.search).get('scene') as SceneVariant;
const kind = (Object.keys(MORNING_SCENES) as MorningKind[]).find((k) => (MORNING_SCENES[k] as readonly string[]).includes(scene)) ?? 'killed';
const seed = 'PREVIEW';
const night = Array.from({ length: 12 }, (_, i) => i + 1).find((n) => pickScene(kind, seed, n) === scene) ?? 1;
const morning = kind === 'killed' ? ({ kind, playerId: 'clara' } as const) : ({ kind } as const);
const view = fixture('morning', 5_000, { morning, nightNumber: night });

createRoot(document.getElementById('root')!).render(
  <div className="fixed inset-0 overflow-hidden bg-noir" data-scene-preview={scene}>
    <Murder view={view} step={kind === 'killed' ? 0 : 1} now={NOW} seed={seed} onReturnToLobby={() => {}} summaryDelayMs={0} />
  </div>,
);
