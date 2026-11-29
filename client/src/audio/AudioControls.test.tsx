import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AudioControls } from './AudioControls';
import { AudioEngine, type Voices } from './engine';

function fakeContext() {
  const param = () => ({ value: 1, setTargetAtTime: vi.fn(), setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), cancelScheduledValues: vi.fn() });
  const gain = () => ({ gain: param(), connect: vi.fn(), disconnect: vi.fn() });
  const ctx = {
    state: 'suspended' as 'suspended' | 'running',
    currentTime: 0,
    destination: {},
    createGain: gain,
    resume: vi.fn(async () => void (ctx.state = 'running')),
    close: vi.fn(async () => undefined),
    addEventListener: vi.fn(),
  };
  return ctx;
}

const voices = { beds: {}, stings: {} } as unknown as Voices;
const engineWith = (ctx: ReturnType<typeof fakeContext> | null) => new AudioEngine({ createContext: () => ctx as never, voices, storage: null });

describe('AudioControls', () => {
  it('offers "Enable sound" while the context is suspended; one click resumes and hides it', async () => {
    const ctx = fakeContext();
    render(<AudioControls engine={engineWith(ctx)} />);
    const btn = screen.getByTestId('enable-sound');
    await act(async () => void fireEvent.click(btn));
    expect(ctx.resume).toHaveBeenCalled();
    expect(screen.queryByTestId('enable-sound')).not.toBeInTheDocument();
  });

  it('any first click on the page also enables sound', async () => {
    const ctx = fakeContext();
    render(<AudioControls engine={engineWith(ctx)} />);
    await act(async () => void fireEvent.pointerDown(document.body));
    expect(ctx.resume).toHaveBeenCalled();
  });

  it('renders nothing when the browser has no audio at all (no dead buttons)', () => {
    const { container } = render(<AudioControls engine={engineWith(null)} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('keeps the panel closed until the icon is clicked, then edits the volumes', () => {
    const engine = engineWith(fakeContext());
    render(<AudioControls engine={engine} />);
    expect(screen.queryByTestId('audio-panel')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('audio-toggle'));
    fireEvent.change(screen.getByLabelText('Master'), { target: { value: '40' } });
    fireEvent.change(screen.getByLabelText('Music'), { target: { value: '25' } });
    fireEvent.change(screen.getByLabelText('Effects'), { target: { value: '90' } });
    expect(engine.settings).toMatchObject({ master: 0.4, music: 0.25, sfx: 0.9 });
  });

  it('mute button and the M key toggle mute, except while typing', () => {
    const engine = engineWith(fakeContext());
    render(
      <>
        <input data-testid="field" />
        <AudioControls engine={engine} />
      </>,
    );
    fireEvent.keyDown(window, { key: 'm' });
    expect(engine.settings.muted).toBe(true);
    fireEvent.keyDown(screen.getByTestId('field'), { key: 'm' });
    expect(engine.settings.muted).toBe(true);
    fireEvent.click(screen.getByTestId('audio-toggle'));
    fireEvent.click(screen.getByTestId('audio-mute'));
    expect(engine.settings.muted).toBe(false);
  });
});

describe('AudioControls narrator voices', () => {
  const narratorWith = (status: 'loading' | 'ready' | 'unavailable') => {
    let cb = () => undefined as void;
    const narrator = {
      voices: () => [{ name: 'Aria Online (Natural)' }],
      kokoroStatus: () => status,
      subscribe: (f: () => void) => ((cb = f), () => undefined),
    };
    return { narrator: narrator as never, cb: () => cb() };
  };

  it('offers Kokoro voices in their own group, plus browser voices, and a loading hint while the model loads', async () => {
    const { narrator } = narratorWith('loading');
    render(<AudioControls engine={engineWith(fakeContext())} narrator={narrator} />);
    await act(async () => void fireEvent.click(screen.getByTestId('audio-toggle')));
    const select = screen.getByTestId('narrator-voice') as HTMLSelectElement;
    const values = [...select.options].map((o) => o.value);
    expect(values).toEqual(['', 'kokoro:bf_lily', 'kokoro:bf_emma', 'kokoro:bf_isabella', 'kokoro:af_heart', 'kokoro:af_bella', 'Aria Online (Natural)']);
    expect(select.querySelectorAll('optgroup')).toHaveLength(2);
    expect(screen.getByTestId('narrator-loading')).toBeInTheDocument();
  });

  it('online with no browser voices, the recorded Lily narrator still gets its controls', async () => {
    const narrator = { voices: () => [], kokoroStatus: () => 'unavailable', hasRecorded: () => true, subscribe: () => () => undefined };
    render(<AudioControls engine={engineWith(fakeContext())} narrator={narrator as never} />);
    await act(async () => void fireEvent.click(screen.getByTestId('audio-toggle')));
    const select = screen.getByTestId('narrator-voice') as HTMLSelectElement;
    expect([...select.options].map((o) => [o.value, o.textContent])).toEqual([['', 'Lily (1920s narrator)']]);
  });

  it('hides Kokoro voices and the hint when the server voice is unavailable', async () => {
    const { narrator } = narratorWith('unavailable');
    render(<AudioControls engine={engineWith(fakeContext())} narrator={narrator} />);
    await act(async () => void fireEvent.click(screen.getByTestId('audio-toggle')));
    const select = screen.getByTestId('narrator-voice') as HTMLSelectElement;
    expect([...select.options].map((o) => o.value)).toEqual(['', 'Aria Online (Natural)']);
    expect(screen.queryByTestId('narrator-loading')).toBeNull();
  });
});
