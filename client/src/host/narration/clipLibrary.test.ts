import { describe, expect, it, vi } from 'vitest';
import { STATIC_SPOKEN_LINES, clipKey } from '@tln/shared';
import manifest from '../../../public/narration/manifest.json';
import { HttpClipLibrary } from './clipLibrary';

describe('committed narration clips', () => {
  it('has a clip in the manifest for every static spoken line (run `npm run narration:render` after changing narration text)', () => {
    const missing = STATIC_SPOKEN_LINES.filter((t) => !(manifest.clips as Record<string, string>)[clipKey(manifest.voice, manifest.speed, t)]);
    expect(missing).toEqual([]);
  });
});

describe('HttpClipLibrary', () => {
  const man = { voice: 'bf_lily', speed: 0.85, clips: { [clipKey('bf_lily', 0.85, 'One.')]: 'a.mp3' } };
  const make = () => {
    const doFetch = vi.fn(async (url: string) => (url.endsWith('manifest.json') ? Response.json(man) : url.endsWith('a.mp3') ? new Response(new ArrayBuffer(7)) : new Response('no', { status: 404 })));
    return { doFetch, lib: new HttpClipLibrary(doFetch as never) };
  };

  it('fetches the clip for a recorded line from /narration/', async () => {
    const { lib, doFetch } = make();
    expect((await lib.fetch('One.', 'bf_lily'))?.byteLength).toBe(7);
    expect(doFetch).toHaveBeenCalledWith('/narration/a.mp3', expect.anything());
    expect(doFetch.mock.calls.every(([u]) => !String(u).includes('host-key'))).toBe(true);
  });

  it('is null for unrecorded text, another voice, or a missing manifest', async () => {
    const { lib } = make();
    expect(await lib.fetch('Two.', 'bf_lily')).toBeNull();
    expect(await lib.fetch('One.', 'bf_emma')).toBeNull();
    const none = new HttpClipLibrary((async () => new Response('x', { status: 404 })) as never);
    expect(await none.fetch('One.', 'bf_lily')).toBeNull();
    expect(none.hasRecorded).toBe(false);
  });
});
