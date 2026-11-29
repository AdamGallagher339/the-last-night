import { STATIC_NARRATION_LINES, toSpeech } from '@tln/shared';
import type { TtsService } from './service';

/** Pre-render every fixed narration line so the first game has no waiting. Serial, skips cached lines, never throws. */
export async function warmUp(service: TtsService, voice: string): Promise<void> {
  try {
    for (const text of new Set(STATIC_NARRATION_LINES.map(toSpeech))) {
      if (service.status() === 'failed') return;
      if (service.cached(voice, text)) continue;
      await service.render(voice, text);
    }
  } catch (error) {
    console.warn('[tts] warm-up stopped:', error instanceof Error ? error.message : error);
  }
}
