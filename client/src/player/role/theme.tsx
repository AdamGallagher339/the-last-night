import type { ReactNode } from 'react';

/** Per-role card design: Mafia burgundy/red, Detective gold, Doctor cream, Civilian charcoal; the optional Bodyguard slate-blue, Mayor deep gold, Jester violet. */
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
  bodyguard: {
    card: 'border-[#6f8fa8] bg-gradient-to-b from-[#1f2c38] via-[#141c24] to-noir text-cream shadow-[0_0_40px_rgba(111,143,168,0.35)]',
    title: 'text-[#9fc0d8]',
    rule: 'border-[#6f8fa8]',
    // shield
    glyph: svg(<path d="M32 8l20 8v14c0 12-8 20-20 26C20 50 12 42 12 30V16z" />),
  },
  mayor: {
    card: 'border-gold bg-gradient-to-b from-[#3b2d12] via-[#241a0a] to-noir text-cream shadow-[0_0_40px_rgba(184,155,94,0.45)]',
    title: 'text-gold',
    rule: 'border-gold',
    // sash and star
    glyph: svg(<path d="M32 8l6 14 15 1-11 10 4 15-14-8-14 8 4-15L11 23l15-1z" />),
  },
  jester: {
    card: 'border-[#8a5fb0] bg-gradient-to-b from-[#2d1a3d] via-[#1a1024] to-noir text-cream shadow-[0_0_40px_rgba(138,95,176,0.4)]',
    title: 'text-[#c9a2ea]',
    rule: 'border-[#8a5fb0]',
    // jester cap
    glyph: svg(
      <>
        <path d="M10 46c4-18 8-26 22-32 14 6 18 14 22 32z" />
        <circle cx="10" cy="46" r="3" />
        <circle cx="54" cy="46" r="3" />
        <circle cx="32" cy="14" r="3" />
      </>,
    ),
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
