import { Component, type ErrorInfo, type ReactNode } from 'react';

const KEY = 'tln.autoReloadedAt';
const LOOP_GUARD_MS = 30_000;

/** True if this tab already auto-reloaded very recently. Unknown (storage blocked) counts as yes: never risk a loop. */
function reloadedRecently(): boolean {
  try {
    const at = Number(sessionStorage.getItem(KEY));
    return Number.isFinite(at) && at > 0 && Date.now() - at < LOOP_GUARD_MS;
  } catch {
    return true;
  }
}
function markReloaded(): boolean {
  try {
    sessionStorage.setItem(KEY, String(Date.now()));
    return true;
  } catch {
    return false;
  }
}

interface Props {
  children: ReactNode;
  /** Defaults to a page reload; injected by tests. */
  reload?: () => void;
  delayMs?: number;
}

/**
 * Catches render errors so the TV or a phone never shows a blank page. Shows an in-theme recovery screen and
 * reloads once on its own (the socket then resumes the session); if that fails again within 30 s it waits
 * for the user's button instead of looping.
 */
export class ErrorBoundary extends Component<Props, { failed: boolean; auto: boolean }> {
  state = { failed: false, auto: false };
  private timer: ReturnType<typeof setTimeout> | undefined;

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ui] render failed:', error, info.componentStack);
    if (reloadedRecently() || !markReloaded()) return;
    this.setState({ auto: true });
    this.timer = setTimeout(this.reload, this.props.delayMs ?? 2500);
  }

  componentWillUnmount() {
    clearTimeout(this.timer);
  }

  private reload = () => (this.props.reload ?? (() => window.location.reload()))();

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main role="alert" data-testid="error-boundary" className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
        <h1 className="font-display text-ph-xl">THE LAST NIGHT</h1>
        <p className="panel max-w-md p-6 text-ph-md italic text-blood">Something went wrong — {this.state.auto ? 'reloading…' : 'please reload.'}</p>
        <button type="button" data-testid="error-reload" onClick={this.reload} className="border-2 border-gold px-6 py-2 text-ph-md text-gold hover:bg-gold/20">
          Reload now
        </button>
      </main>
    );
  }
}
