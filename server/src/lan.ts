import os from 'node:os';

type Interfaces = ReturnType<typeof os.networkInterfaces>;

const VIRTUAL = /vethernet|virtualbox|vbox|vmware|vmnet|wsl|hyper-v|docker|podman|loopback|tailscale|zerotier|bluetooth|tap|tun/i;

function rank(ip: string): number | undefined {
  const [a, b] = ip.split('.').map(Number) as [number, number];
  if (a === 169 && b === 254) return undefined; // link-local
  if (a === 192 && b === 168) return 0;
  if (a === 10) return 1;
  if (a === 172 && b >= 16 && b <= 31) return 2;
  return 3;
}

/** Best private IPv4 for phones to reach this machine, or undefined. Virtual adapters only as a last resort. */
export function lanAddress(interfaces: Interfaces = os.networkInterfaces()): string | undefined {
  const candidates: { ip: string; score: number }[] = [];
  for (const [name, infos] of Object.entries(interfaces)) {
    const virtual = VIRTUAL.test(name);
    for (const info of infos ?? []) {
      if (info.family !== 'IPv4' || info.internal) continue;
      const r = rank(info.address);
      if (r === undefined) continue;
      candidates.push({ ip: info.address, score: r + (virtual ? 10 : 0) });
    }
  }
  candidates.sort((x, y) => x.score - y.score);
  return candidates[0]?.ip;
}
