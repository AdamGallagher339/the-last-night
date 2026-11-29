import type { ReactNode } from 'react';

const glyphs: Record<string, ReactNode> = {
  roles: <><rect x="14" y="10" width="36" height="44" rx="3" /><path d="M32 22l8 8-8 12-8-12z" /></>,
  night: <><path d="M44 40a18 18 0 1 1-18-26 14 14 0 0 0 18 26z" /><path d="M46 14l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" /></>,
  helpers: <><path d="M32 12v40M12 32h40" /><circle cx="32" cy="32" r="20" /></>,
  day: <><circle cx="32" cy="32" r="9" /><path d="M32 8v8M32 48v8M8 32h8M48 32h8M15 15l6 6M43 43l6 6M49 15l-6 6M21 43l-6 6" /></>,
  win: <><path d="M20 14h24v14a12 12 0 0 1-24 0z" /><path d="M20 18h-8c0 8 4 12 10 12M44 18h8c0 8-4 12-10 12M32 40v10M22 52h20" /></>,
  timers: <><circle cx="32" cy="34" r="18" /><path d="M32 34V22M32 34l8 5M26 10h12" /></>,
  difficult: <><circle cx="27" cy="27" r="14" /><path d="M37 37l16 16" /></>,
  role: <path d="M10 42h44M18 42c0-14 4-22 14-22s14 8 14 22M19 34h26" />,
};

/** Art Deco line glyph for a rules card; every optional role shares one. */
export function CardGlyph({ id }: { id: string }) {
  const g = glyphs[id] ?? glyphs.role;
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {g}
    </svg>
  );
}
