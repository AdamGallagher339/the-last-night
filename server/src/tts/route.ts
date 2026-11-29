import { Router } from 'express';
import { TTS_MAX_CHARS, isKokoroVoice } from '@tln/shared';
import { keysMatch } from '../hostKey';
import { NotReadyError, type TtsService } from './service';

/** Host-only narration audio. Only the TV (which holds the host key) may call it; phones get 403. */
export function ttsRouter({ service, hostKey }: { service: TtsService; hostKey: string }): Router {
  const router = Router();
  router.use((req, res, next) => {
    if (!keysMatch(req.header('x-host-key'), hostKey)) {
      res.status(403).json({ error: 'Host only.' });
      return;
    }
    next();
  });
  router.get('/status', (_req, res) => {
    res.set('Cache-Control', 'no-store').json({ state: service.status() });
  });
  router.get('/', async (req, res) => {
    const { voice, text } = req.query;
    if (!isKokoroVoice(voice) || typeof text !== 'string' || text.trim().length === 0 || text.length > TTS_MAX_CHARS) {
      res.status(400).json({ error: `voice must be an offered voice; text 1-${TTS_MAX_CHARS} characters` });
      return;
    }
    try {
      const wav = await service.render(voice, text);
      res.set('Cache-Control', 'private, max-age=3600').type('audio/wav').send(wav);
    } catch (error) {
      if (!(error instanceof NotReadyError)) console.error('[tts] synthesis failed:', error);
      res.set('Retry-After', service.status() === 'failed' ? '120' : '5').status(503).json({ error: 'Narrator voice not ready.' });
    }
  });
  return router;
}
