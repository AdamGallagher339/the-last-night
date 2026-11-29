/** Online mode: the room this TV controls. The token is a secret: it lives in localStorage and the `#host=` fragment only. */
export interface HostRoom {
  code: string;
  hostToken: string;
}

const KEY = 'tln.host';
const CODE = /^[A-Z0-9]{4,12}$/;
const TOKEN = /^[0-9a-f]{64}$/;
const valid = (r: unknown): r is HostRoom =>
  typeof r === 'object' && r !== null && CODE.test(String((r as HostRoom).code)) && TOKEN.test(String((r as HostRoom).hostToken));

/** Fragment (not query) so the token is never sent to a server or written to a log. */
export const hostLink = (origin: string, room: HostRoom) => `${origin}/host#host=${room.code}.${room.hostToken}`;

export function parseHostFragment(hash: string): HostRoom | null {
  const m = /^#host=([^.]+)\.(.+)$/.exec(hash);
  const room = m ? { code: m[1]!, hostToken: m[2]! } : null;
  return valid(room) ? room : null;
}

export function loadRoom(): HostRoom | null {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return valid(parsed) ? { code: parsed.code, hostToken: parsed.hostToken } : null;
  } catch {
    return null;
  }
}

export function saveRoom(room: HostRoom): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(room));
  } catch {
    /* storage blocked: the room simply is not remembered across reloads */
  }
}

export function clearRoom(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export async function createRoom(doFetch: typeof fetch = (...a) => fetch(...a)): Promise<HostRoom> {
  const res = await doFetch('/api/rooms', { method: 'POST' });
  const body = (await res.json().catch(() => ({}))) as Partial<HostRoom> & { error?: string };
  if (!res.ok || !valid(body)) throw new Error(body.error ?? 'Could not create a room. Try again.');
  return { code: body.code, hostToken: body.hostToken };
}
