import { describe, expect, it } from 'vitest';
import { loadConfig } from './config';

describe('mode detection', () => {
  it('is local by default', () => {
    const c = loadConfig({ PUBLIC_HOST: '192.168.1.5', PORT: '3000' });
    expect(c.mode).toBe('local');
    expect(c.joinBaseUrl).toBe('http://192.168.1.5:3000');
    expect(c.ttsEnabled).toBe(true);
  });
  it('is online with TLN_MODE=online or on Render', () => {
    expect(loadConfig({ TLN_MODE: 'online' }).mode).toBe('online');
    expect(loadConfig({ RENDER: 'true' }).mode).toBe('online');
    expect(loadConfig({ TLN_MODE: 'local', PUBLIC_HOST: 'x' }).mode).toBe('local');
  });
  it('online join base URL: PUBLIC_URL, then RENDER_EXTERNAL_URL, trailing slash removed', () => {
    expect(loadConfig({ TLN_MODE: 'online', PUBLIC_URL: 'https://a.example/', RENDER_EXTERNAL_URL: 'https://b.example' }).joinBaseUrl).toBe('https://a.example');
    expect(loadConfig({ RENDER: 'true', RENDER_EXTERNAL_URL: 'https://b.onrender.com' }).joinBaseUrl).toBe('https://b.onrender.com');
  });
  it('online without any URL falls back to localhost on the port', () => {
    expect(loadConfig({ TLN_MODE: 'online', PORT: '3300' }).joinBaseUrl).toBe('http://localhost:3300');
  });
  it('local mode ignores PUBLIC_URL', () => {
    expect(loadConfig({ PUBLIC_URL: 'https://a.example', PUBLIC_HOST: '10.0.0.2', PORT: '3000' }).joinBaseUrl).toBe('http://10.0.0.2:3000');
  });
  it('narrator voice: on locally, off online unless TLN_TTS says otherwise', () => {
    expect(loadConfig({ TLN_MODE: 'online' }).ttsEnabled).toBe(false);
    expect(loadConfig({ TLN_MODE: 'online', TLN_TTS: 'on' }).ttsEnabled).toBe(true);
    expect(loadConfig({ TLN_TTS: 'off' }).ttsEnabled).toBe(false);
  });
});
