import type { NetworkInterfaceInfo } from 'node:os';
import { describe, expect, it } from 'vitest';
import { lanAddress } from './lan';

const nic = (address: string, internal = false, family: 'IPv4' | 'IPv6' = 'IPv4'): NetworkInterfaceInfo =>
  ({ address, family, internal, netmask: '255.255.255.0', mac: '00:00:00:00:00:00', cidr: null }) as NetworkInterfaceInfo;

describe('lanAddress', () => {
  it('prefers 192.168 over 10.x over 172.16-31', () => {
    expect(lanAddress({ a: [nic('172.20.1.5')], b: [nic('10.0.0.7')], c: [nic('192.168.1.20')] })).toBe('192.168.1.20');
    expect(lanAddress({ a: [nic('172.20.1.5')], b: [nic('10.0.0.7')] })).toBe('10.0.0.7');
    expect(lanAddress({ a: [nic('172.20.1.5')] })).toBe('172.20.1.5');
  });
  it('skips virtual adapters', () => {
    expect(
      lanAddress({
        'vEthernet (WSL)': [nic('172.28.0.1')],
        'VirtualBox Host-Only Network': [nic('192.168.56.1')],
        'Wi-Fi': [nic('192.168.1.42')],
      }),
    ).toBe('192.168.1.42');
  });
  it('skips loopback, IPv6 and link-local', () => {
    expect(lanAddress({ lo: [nic('127.0.0.1', true)], x: [nic('fe80::1', false, 'IPv6')], y: [nic('169.254.3.4')], z: [nic('192.168.0.9')] })).toBe('192.168.0.9');
  });
  it('falls back to a virtual adapter if nothing else exists, then to undefined', () => {
    expect(lanAddress({ 'vEthernet (WSL)': [nic('172.28.0.1')] })).toBe('172.28.0.1');
    expect(lanAddress({ lo: [nic('127.0.0.1', true)] })).toBeUndefined();
  });
});
