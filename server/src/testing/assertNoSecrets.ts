/**
 * Test helper reused by every stage: fails if a payload bound for the host/TV (or any public audience)
 * contains secret-looking keys or values. Extend FORBIDDEN_KEYS when a stage adds new secret fields.
 */
const FORBIDDEN_KEYS = [
  'token',
  'session',
  'socketid',
  'role',
  'mafia',
  'detective',
  'doctor',
  'nightaction',
  'target',
  'clue',
  'secret',
  'chat',
];
const HEX_TOKEN = /^[0-9a-f]{64}$/i;

export function findSecrets(payload: unknown, knownSecrets: readonly string[] = [], path = '$'): string[] {
  const found: string[] = [];
  if (typeof payload === 'string') {
    if (HEX_TOKEN.test(payload)) found.push(`${path}: looks like a session token`);
    for (const s of knownSecrets) if (s && payload.includes(s)) found.push(`${path}: contains a known secret`);
  } else if (Array.isArray(payload)) {
    payload.forEach((v, i) => found.push(...findSecrets(v, knownSecrets, `${path}[${i}]`)));
  } else if (payload && typeof payload === 'object') {
    for (const [k, v] of Object.entries(payload)) {
      if (FORBIDDEN_KEYS.some((f) => k.toLowerCase().includes(f))) found.push(`${path}.${k}: forbidden key`);
      found.push(...findSecrets(v, knownSecrets, `${path}.${k}`));
    }
  }
  return found;
}

export function assertNoSecrets(payload: unknown, knownSecrets: readonly string[] = []): void {
  const found = findSecrets(payload, knownSecrets);
  if (found.length) throw new Error(`Secret data in public payload:\n${found.join('\n')}`);
}
