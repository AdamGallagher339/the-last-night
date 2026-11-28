import type { SceneState } from './sceneFor';

/**
 * Audio seam for Stage 6: the director emits when the scene (or beat inside it) changes.
 * Subscribers get the new scene; there is no sound in this stage.
 */
export type SceneEnterHandler = (scene: SceneState) => void;

const handlers = new Set<SceneEnterHandler>();

/** Subscribe to scene entries. Returns the unsubscribe function. */
export function onSceneEnter(handler: SceneEnterHandler): () => void {
  handlers.add(handler);
  return () => void handlers.delete(handler);
}

export function emitSceneEnter(scene: SceneState): void {
  for (const h of [...handlers]) h(scene);
}
