/** What a scene wants to hear. `lobby`/`day` are 1920s records, `night`/`town`/`mafia` are original waltzes. */
export type MusicMood = 'lobby' | 'day' | 'night' | 'town' | 'mafia';
export const MUSIC_MOODS: readonly MusicMood[] = ['lobby', 'day', 'night', 'town', 'mafia'];

/** One entry of `client/public/music/manifest.json`: the credit, the licence and how to loop the file. */
export interface TrackMeta {
  id: string;
  file: string;
  title: string;
  performer: string;
  year: number;
  kind: 'record' | 'original';
  moods: MusicMood[];
  composers: Array<{ name: string; died: number | null }>;
  source: string;
  licence: string;
  reasoning: string;
  /** Seconds. The encoder pads the start with silence; playback loops between these two points. */
  loopStart: number;
  loopEnd: number;
}

export interface LoadedTrack {
  meta: TrackMeta;
  data: ArrayBuffer;
}

/** Where the engine gets its music. `load` never throws: null means "use the synth bed". */
export interface MusicLibrary {
  load(mood: MusicMood): Promise<LoadedTrack | null>;
  /** The file could not be played (decode error): leave it out from now on. */
  fail?(file: string): void;
}

const str = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function asTrack(raw: unknown): TrackMeta | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const o = raw as Record<string, unknown>;
  const moods = Array.isArray(o.moods) ? o.moods : [];
  if (!str(o.id) || !str(o.file) || !str(o.title) || !str(o.performer) || !num(o.year)) return null;
  if (o.kind !== 'record' && o.kind !== 'original') return null;
  if (moods.length === 0 || !moods.every((m) => MUSIC_MOODS.includes(m as MusicMood))) return null;
  if (!str(o.source) || !str(o.licence) || !str(o.reasoning) || !num(o.loopStart) || !num(o.loopEnd)) return null;
  const composers = (Array.isArray(o.composers) ? o.composers : []).flatMap((c: unknown) => {
    const x = c as Record<string, unknown> | null;
    return x && str(x.name) ? [{ name: x.name, died: num(x.died) ? x.died : null }] : [];
  });
  return { id: o.id, file: o.file, title: o.title, performer: o.performer, year: o.year, kind: o.kind, moods: moods as MusicMood[], composers, source: o.source, licence: o.licence, reasoning: o.reasoning, loopStart: o.loopStart, loopEnd: o.loopEnd };
}

/** Keeps only complete entries, so a half-written manifest can never produce a track without a credit. */
export function parseManifest(json: unknown): TrackMeta[] {
  const list = (json as { tracks?: unknown } | null)?.tracks;
  return Array.isArray(list) ? list.flatMap((t) => asTrack(t) ?? []) : [];
}

/**
 * Loads music over HTTP, lazily: the manifest on first use, then only the file a scene needs. Tracks of the same
 * mood rotate so successive discussions play different records. Failed files are remembered and skipped.
 */
export class HttpMusicLibrary implements MusicLibrary {
  private manifest: Promise<TrackMeta[]> | null = null;
  private files = new Map<string, Promise<ArrayBuffer | null>>();
  private failed = new Set<string>();
  private turn = new Map<MusicMood, number>();

  constructor(
    private readonly base = '/music',
    private readonly fetchFn: typeof fetch = (...a) => fetch(...a),
  ) {}

  fail(file: string): void {
    this.failed.add(file);
  }

  async load(mood: MusicMood): Promise<LoadedTrack | null> {
    try {
      const tracks = (await this.tracks()).filter((t) => t.moods.includes(mood));
      const start = this.turn.get(mood) ?? 0;
      for (let i = 0; i < tracks.length; i++) {
        const meta = tracks[(start + i) % tracks.length]!;
        if (this.failed.has(meta.file)) continue;
        const data = await this.file(meta.file);
        if (!data) continue;
        this.turn.set(mood, (start + i + 1) % tracks.length);
        return { meta, data };
      }
    } catch {
      /* fall through: no music, the synth bed plays */
    }
    return null;
  }

  private tracks(): Promise<TrackMeta[]> {
    this.manifest ??= (async () => {
      try {
        const res = await this.fetchFn(`${this.base}/manifest.json`);
        return res.ok ? parseManifest(await res.json()) : [];
      } catch {
        return [];
      }
    })();
    return this.manifest;
  }

  private file(name: string): Promise<ArrayBuffer | null> {
    let p = this.files.get(name);
    if (!p) {
      p = (async () => {
        try {
          const res = await this.fetchFn(`${this.base}/${name}`);
          if (!res.ok) throw new Error(String(res.status));
          return await res.arrayBuffer();
        } catch {
          this.failed.add(name);
          return null;
        }
      })();
      this.files.set(name, p);
    }
    return p;
  }
}
