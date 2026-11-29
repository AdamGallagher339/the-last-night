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

describe('AudioControls narrator', () => {
  const narratorWith = (status: 'loading' | 'ready' | 'unavailable') => ({
    kokoroStatus: () => status,
    hasRecorded: () => true,
    subscribe: () => () => undefined,
  });

  it('offers no voice choice (the narrator is always Lily) and shows a loading hint while the live voice loads', async () => {
    render(<AudioControls engine={engineWith(fakeContext())} narrator={narratorWith('loading') as never} />);
    await act(async () => void fireEvent.click(screen.getByTestId('audio-toggle')));
    expect(screen.getByTestId('narrator-toggle')).toBeInTheDocument();
    expect(screen.queryByTestId('narrator-voice')).toBeNull();
    expect(screen.getByTestId('narrator-loading')).toBeInTheDocument();
  });

  it('online (no live voice) the recorded narrator still gets its controls, without the hint', async () => {
    render(<AudioControls engine={engineWith(fakeContext())} narrator={narratorWith('unavailable') as never} />);
    await act(async () => void fireEvent.click(screen.getByTestId('audio-toggle')));
    expect(screen.getByTestId('narrator-toggle')).toBeInTheDocument();
    expect(screen.queryByTestId('narrator-voice')).toBeNull();
    expect(screen.queryByTestId('narrator-loading')).toBeNull();
  });
});
