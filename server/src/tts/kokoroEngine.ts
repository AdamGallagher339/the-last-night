import path from 'node:path';
import { KOKORO_SPEED } from '@tln/shared';
import type { TtsEngine, TtsState } from './types';

export const MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';
export type Dtype = 'fp32' | 'fp16' | 'q8' | 'q4' | 'q4f16';

interface Generator {
  generate(text: string, o: { voice: string; speed: number }): Promise<{ toWav(): ArrayBuffer }>;
}

/**
 * Kokoro-82M on the CPU via `kokoro-js`. `start()` loads the model in the background (first run downloads it
 * into `modelDir`, later runs work offline). A failure leaves the engine "failed" and the game unaffected.
 */
export class KokoroEngine implements TtsEngine {
  private state: TtsState = 'loading';
  private tts: Generator | null = null;
  readonly id: string;

  constructor(
    private readonly modelDir: string,
    private readonly dtype: Dtype = 'fp32',
  ) {
    this.id = `${MODEL_ID}:${dtype}`;
  }

  status(): TtsState {
    return this.state;
  }

  async start(): Promise<void> {
    try {
      const [{ KokoroTTS }, { env }] = await Promise.all([import('kokoro-js'), import('@huggingface/transformers')]);
      env.cacheDir = path.resolve(this.modelDir);
      this.tts = (await KokoroTTS.from_pretrained(MODEL_ID, { dtype: this.dtype, device: 'cpu' })) as unknown as Generator;
      this.state = 'ready';
    } catch (error) {
      this.state = 'failed';
      console.warn('[tts] narrator voice unavailable (the browser voice is used instead):', error instanceof Error ? error.message : error);
    }
  }

  async synthesize(text: string, voice: string): Promise<Buffer> {
    if (!this.tts) throw new Error('model not loaded');
    const audio = await this.tts.generate(text, { voice, speed: KOKORO_SPEED });
    return Buffer.from(audio.toWav());
  }
}
