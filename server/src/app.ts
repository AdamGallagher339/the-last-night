import fs from 'node:fs';
import path from 'node:path';
import QRCode from 'qrcode';
import express, { type Express } from 'express';
import type { ServerInfo } from '@tln/shared';

export interface AppOptions {
  publicHost: string;
  port: number;
  clientDir: string;
}

export function createApp({ publicHost, port, clientDir }: AppOptions): Express {
  const app = express();

  app.get('/api/info', (_req, res) => {
    const info: ServerInfo = { joinBaseUrl: `http://${publicHost}:${port}`, port };
    res.json(info);
  });
  // QR codes are rendered server-side (qrcode, MIT) so the client bundle stays small and works offline.
  app.get('/api/qr', async (req, res) => {
    const text = req.query.text;
    if (typeof text !== 'string' || text.length === 0 || text.length > 500) {
      res.status(400).json({ error: 'text query parameter required (1–500 characters)' });
      return;
    }
    const svg = await QRCode.toString(text, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' });
    res.type('image/svg+xml').send(svg);
  });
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
  return app;
}
