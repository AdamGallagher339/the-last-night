import { describe, expect, it } from 'vitest';
import { EVENTS, NAMESPACES } from './index';

describe('socket contract', () => {
  it('uses separate host and player namespaces', () => {
    expect(NAMESPACES.host).toBe('/host');
    expect(NAMESPACES.player).toBe('/player');
  });
  it('names the device count event', () => {
    expect(EVENTS.devicesCount).toBe('devices:count');
  });
});
