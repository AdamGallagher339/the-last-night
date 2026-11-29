import fs from 'node:fs';
import path from 'node:path';
import QRCode from 'qrcode';
import express, { type ErrorRequestHandler, type Express } from 'express';
import type { ServerInfo } from '@tln/shared';
import { isLoopback } from './hostKey';
import { ttsRouter, type TtsService } from './tts';
import { NotReadyError } from './tts/service';
import type { RoomManager } from './room/RoomManager';
import { roomsRouter } from './online/roomsRouter';
import type { createRateLimiter } from './online/rateLimit';

export interface AppOptions {
  publicHost: string;
  port: number;
  clientDir: string;
  /** Secret that authorises /host sockets; only ever served to loopback callers. */
  hostKey: string;
  /** Narrator voice (Kokoro). Optional: without it /api/tts answers 503 and the TV uses the browser voice. */
  tts?: TtsService;
  /** Online (hosted) mode: public URL, room creation and no loopback host key. Omit for the laptop. */
  online?: { manager: RoomManager; limiter: ReturnType<typeof createRateLimiter>; baseUrl: string };
}

const unavailableTts: TtsService = { status: () => 'failed', cached: () => null, render: () => Promise.reject(new NotReadyError('off')) };

export function createApp({ publicHost, port, clientDir, hostKey, tts, online }: AppOptions): Express {
  const app = express();
  if (online) app.set('trust proxy', 1); // one proxy (Render) in front: the room rate limit needs the real client IP

  app.get('/api/info', (_req, res) => {
    const info: ServerInfo = online
      ? { joinBaseUrl: online.baseUrl, port, mode: 'online' }
      : { joinBaseUrl: `http://${publicHost}:${port}`, port };
    res.json(info);
  });
  // The TV is plugged into the laptop, so only the laptop itself may fetch the host key (phones get 403).
  app.get('/api/host-key', (req, res) => {
    if (online || !isLoopback(req.socket.remoteAddress)) {
      res.status(403).json({ error: 'The host screen must be opened on the laptop running the game.' });
      return;
    }
    res.set('Cache-Control', 'no-store').json({ hostKey });
  });
  // QR codes are rendered server-side (qrcode, MIT) so the client bundle stays small and works offline.
  app.get('/api/qr', async (req, res, next) => {
    const text = req.query.text;
    if (typeof text !== 'string' || text.length === 0 || text.length > 500) {
      res.status(400).json({ error: 'text query parameter required (1-500 characters)' });
      return;
    }
    try {
      const svg = await QRCode.toString(text, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' });
      res.type('image/svg+xml').send(svg);
    } catch (error) {
      next(error);
    }
  });
  if (online) app.use('/api/rooms', roomsRouter(online));
  app.use('/api/tts', ttsRouter({ service: tts ?? unavailableTts, hostKey }));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'not found' }));

  app.use(express.static(clientDir));
  app.use((req, res) => {
    const index = path.join(clientDir, 'index.html');
    if (req.method !== 'GET' || req.path.startsWith('/socket.io') || !fs.existsSync(index)) {
      res.status(404).send('Client not built. Run `npm run build` first.');
      return;
    }
    res.sendFile(index);
  });
  // Last: anything a route throws or passes to next(err) ends here as a generic 500 (details go to the log only).
  const onError: ErrorRequestHandler = (error, _req, res, next) => {
    console.error('[http] request failed:', error);
    if (res.headersSent) return next(error);
    const bad = error?.status === 400 || error?.statusCode === 400;
    res.status(bad ? 400 : 500).json({ error: bad ? 'Bad request.' : 'Something went wrong.' });
  };
  app.use(onError);
  return app;
}
