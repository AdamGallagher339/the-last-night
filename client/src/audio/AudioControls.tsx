import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { KOKORO_VOICES } from '@tln/shared';
import type { Narrator } from '../host/narration/Narrator';
import type { AudioEngine } from './engine';
import type { AudioSettings } from './settings';

/** Engine state as React state. `settings` is replaced (never mutated) on change, so it is a stable snapshot. */
function useEngine(engine: AudioEngine) {
  const subscribe = useCallback((cb: () => void) => engine.subscribe(cb), [engine]);
  const settings = useSyncExternalStore(subscribe, () => engine.settings);
  const state = useSyncExternalStore(subscribe, () => engine.state);
  return { settings, state };
}

const SLIDERS: Array<{ key: 'master' | 'music' | 'sfx'; label: string }> = [
  { key: 'master', label: 'Master' },
  { key: 'music', label: 'Music' },
  { key: 'sfx', label: 'Effects' },
];

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable === true) && (el as HTMLInputElement).type !== 'range';
}

/**
 * Discreet host sound controls, self-contained. They sit in the host tray (top-right, `Host.tsx`) beside the admin menu.
 * Shows "Enable sound" until the browser lets audio run (any first click does it), a small speaker icon that
 * opens master / music / effects sliders and mute, and listens for the M key.
 */
export function AudioControls({ engine, narrator }: { engine: AudioEngine; narrator?: Narrator }) {
  const { settings, state } = useEngine(engine);
  const [open, setOpen] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => narrator?.voices() ?? []);
  const [kokoro, setKokoro] = useState(() => narrator?.kokoroStatus() ?? 'unavailable');
  useEffect(() => {
    if (!narrator) return;
    const refresh = () => {
      setVoices(narrator.voices());
      setKokoro(narrator.kokoroStatus());
    };
    refresh();
    return narrator.subscribe(refresh); // Chrome loads voices late; the Kokoro voice loads in the background
  }, [narrator]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'm' || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      engine.toggleMute();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [engine]);

  // The first click or key press anywhere counts as the user gesture browsers want before playing sound.
  const needsGesture = state === 'suspended';
  useEffect(() => {
    if (!needsGesture) return;
    const enable = () => void engine.enable();
    window.addEventListener('pointerdown', enable);
    window.addEventListener('keydown', enable);
    return () => {
      window.removeEventListener('pointerdown', enable);
      window.removeEventListener('keydown', enable);
    };
  }, [engine, needsGesture]);

  if (state === 'unsupported') return null;

  const set = (patch: Partial<AudioSettings>) => engine.setSettings(patch);
  return (
    <div className="relative flex items-center gap-[0.8vw] font-serif text-cream" data-testid="audio-controls">
      {open && (
        <div data-testid="audio-panel" className="panel absolute right-0 top-full z-50 mt-[0.6vw] flex w-[20vw] min-w-[220px] flex-col gap-[0.6vw] p-[1vw] text-[max(14px,1.15vw)]">
          {SLIDERS.map(({ key, label }) => (
            <label key={key} className="flex items-center justify-between gap-[1vw]">
              <span>{label}</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings[key] * 100)}
                onChange={(e) => set({ [key]: Number(e.target.value) / 100 })}
                className="w-[55%] accent-[#b89b5e]"
                aria-label={label}
              />
            </label>
          ))}
          {narrator && (voices.length > 0 || kokoro !== 'unavailable' || narrator.hasRecorded()) && (
            <>
              <label className="flex items-center justify-between gap-[1vw]">
                <span>Narrator</span>
                <input type="checkbox" data-testid="narrator-toggle" checked={settings.narrator} onChange={(e) => set({ narrator: e.target.checked })} className="h-[1.2em] w-[1.2em] accent-[#b89b5e]" aria-label="Narrator" />
              </label>
              {settings.narrator && (
                <>
                  <label className="flex items-center justify-between gap-[1vw]">
                    <span>Voice</span>
                    <input type="range" min={0} max={100} value={Math.round(settings.narratorVolume * 100)} onChange={(e) => set({ narratorVolume: Number(e.target.value) / 100 })} className="w-[55%] accent-[#b89b5e]" aria-label="Narrator volume" />
                  </label>
                  <select
                    data-testid="narrator-voice"
                    aria-label="Narrator voice"
                    value={settings.voice ?? ''}
                    onChange={(e) => set({ voice: e.target.value || null })}
                    className="w-full border border-gold/40 bg-noir px-[0.4vw] py-[0.2vw] text-cream"
                  >
                    <option value="">Lily (1920s narrator)</option>
                    {kokoro !== 'unavailable' && (
                      <optgroup label="Kokoro (natural)">
                        {KOKORO_VOICES.map((v) => (
                          <option key={v.id} value={`kokoro:${v.id}`}>
                            {v.label}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {voices.length > 0 && (
                      <optgroup label="Browser voices">
                        {voices.map((v) => (
                          <option key={v.name} value={v.name}>
                            {v.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                  {kokoro === 'loading' && (
                    <p data-testid="narrator-loading" className="text-[max(12px,0.95vw)] italic text-cream/60">
                      Narrator voice loading... the browser voice is used until it is ready.
                    </p>
                  )}
                </>
              )}
            </>
          )}
          <button
            type="button"
            data-testid="audio-mute"
            onClick={() => engine.toggleMute()}
            aria-pressed={settings.muted}
            className="mt-[0.3vw] border border-gold/60 px-[1vw] py-[0.2vw] text-gold hover:bg-gold/20"
          >
            {settings.muted ? 'Unmute (M)' : 'Mute (M)'}
          </button>
        </div>
      )}
      <>
        {state === 'suspended' && (
          <button
            type="button"
            data-testid="enable-sound"
            onClick={() => void engine.enable()}
            className="animate-pulse border border-gold/50 bg-noir/70 px-[1vw] py-[0.3vw] text-[max(14px,1.25vw)] italic text-gold hover:bg-gold/20"
          >
            Enable sound
          </button>
        )}
        <button
          type="button"
          data-testid="audio-toggle"
          onClick={() => setOpen((o) => !o)}
          aria-label="Sound settings"
          aria-expanded={open}
          className="flex h-[3vw] min-h-[32px] w-[3vw] min-w-[32px] items-center justify-center rounded-full border border-gold/40 bg-noir/60 text-gold opacity-50 transition-opacity hover:opacity-100 focus-visible:opacity-100"
        >
          <svg viewBox="0 0 24 24" className="h-[60%] w-[60%]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 9v6h4l5 4V5L8 9H4z" />
            {settings.muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" />}
          </svg>
        </button>
      </>
    </div>
  );
}
