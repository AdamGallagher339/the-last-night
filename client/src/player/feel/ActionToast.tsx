import { useCallback, useEffect, useRef, useState } from 'react';

const SHOW_MS = 2500;

/** A short confirmation ("Vote cast") held in this phone's own state, so nobody else's screen ever shows it. */
export function useActionToast() {
  const [text, setText] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const clear = useCallback(() => {
    clearTimeout(timer.current);
    setText(null);
  }, []);
  const show = useCallback((message: string) => {
    clearTimeout(timer.current);
    setText(message);
    timer.current = setTimeout(() => setText(null), SHOW_MS);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return { text, show, clear };
}

export function ActionToast({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p
      role="status"
      data-testid="action-toast"
      className="tln-fadein pointer-events-none fixed inset-x-4 bottom-4 z-50 mx-auto max-w-sm border border-gold bg-charcoal/95 p-3 text-center text-ph-md text-cream"
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      {text}
    </p>
  );
}
