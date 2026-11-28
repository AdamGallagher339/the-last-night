import type { ReactNode } from 'react';

/** Per-role card design: Mafia burgundy/red, Detective gold, Doctor cream, Civilian charcoal. */
export interface RoleTheme {
  card: string;
  title: string;
  rule: string;
  glyph: ReactNode;
}

const svg = (children: ReactNode) => (
  <svg viewBox="0 0 64 64" className="h-16 w-16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);

export const ROLE_THEMES: Record<string, RoleTheme> = {
  mafia: {
    card: 'border-blood bg-gradient-to-b from-burgundy via-[#3a0f19] to-noir text-cream shadow-[0_0_40px_rgba(122,20,20,0.5)]',
    title: 'text-[#e0584f]',
    rule: 'border-blood',
    // fedora
    glyph: svg(
      <>
        <path d="M10 42h44" />
        <path d="M18 42c0-14 4-22 14-22s14 8 14 22" />
        <path d="M19 34h26" />
      </>,
    ),
  },
  detective: {
    card: 'border-gold bg-gradient-to-b from-brown via-[#1d140d] to-noir text-cream shadow-[0_0_40px_rgba(184,155,94,0.35)]',
    title: 'text-gold',
    rule: 'border-gold',
    // magnifying glass
    glyph: svg(
      <>
        <circle cx="27" cy="27" r="14" />
        <path d="M37 37l16 16" />
      </>,
    ),
  },
  doctor: {
    card: 'border-cream bg-gradient-to-b from-cream to-[#cfc3a6] text-noir shadow-[0_0_40px_rgba(236,227,207,0.35)]',
    title: 'text-burgundy',
    rule: 'border-noir/40',
    // cross
    glyph: svg(<path d="M26 10h12v16h16v12H38v16H26V38H10V26h16z" />),
  },
  civilian: {
    card: 'border-cream/30 bg-gradient-to-b from-charcoal to-noir text-cream shadow-[0_0_30px_rgba(0,0,0,0.6)]',
    title: 'text-cream',
    rule: 'border-cream/30',
    // street lamp
    glyph: svg(
      <>
        <path d="M32 54V24M24 54h16" />
        <path d="M22 24h20l-4-12H26z" />
      </>,
    ),
  },
};

export const themeFor = (roleId: string): RoleTheme => ROLE_THEMES[roleId] ?? ROLE_THEMES.civilian!;
