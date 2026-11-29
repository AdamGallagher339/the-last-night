export type TtsState = 'loading' | 'ready' | 'failed';

/** A text-to-speech engine. The real one is Kokoro; tests use a fake. */
export interface TtsEngine {
  /** Identifies model + quantisation; part of the cache key so a model change never serves stale audio. */
  readonly id: string;
  status(): TtsState;
  /** Returns a complete WAV file. */
  synthesize(text: string, voice: string): Promise<Buffer>;
}
