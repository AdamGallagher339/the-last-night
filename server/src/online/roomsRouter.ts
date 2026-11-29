import { Router } from 'express';
import { RoomLimitError, type RoomManager } from '../room/RoomManager';
import type { createRateLimiter } from './rateLimit';

/** `POST /api/rooms` (online mode): a new room and the secret that lets one TV control it. */
export function roomsRouter({ manager, limiter }: { manager: RoomManager; limiter: ReturnType<typeof createRateLimiter> }): Router {
  const router = Router();
  router.post('/', (req, res) => {
    res.set('Cache-Control', 'no-store');
    const allowed = limiter.take(req.ip ?? 'unknown');
    if (!allowed.ok) {
      res.set('Retry-After', String(Math.ceil(allowed.retryAfterMs / 1000))).status(429).json({ error: 'Too many new rooms from this network. Try again later.' });
      return;
    }
    try {
      const room = manager.createHosted();
      res.status(201).json({ code: room.code, hostToken: room.hostToken });
    } catch (error) {
      if (!(error instanceof RoomLimitError)) throw error;
      res.status(503).json({ error: 'The server is full right now. Try again in a little while.' });
    }
  });
  return router;
}
