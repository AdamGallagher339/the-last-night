import type { RoleDefinition } from '@tln/shared';
import { themeFor } from './theme';

/** The private role card. Only ever rendered while revealed; tapping it hides it again. */
export function RoleCard({ role, onHide, hint = 'Tap to hide' }: { role: RoleDefinition; onHide: () => void; hint?: string }) {
  const theme = themeFor(role.id);
  return (
    <div
      role="button"
      tabIndex={0}
      data-testid="role-card"
      data-role={role.id}
      onClick={onHide}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onHide()}
      className={`tln-fadein flex w-full max-w-sm flex-col items-center gap-4 border-2 p-6 text-center ${theme.card}`}
    >
      {theme.glyph}
      <h2 className={`font-display text-ph-xl ${theme.title}`}>{role.name}</h2>
      <div className={`w-full border-t ${theme.rule}`} />
      <Section label="Your objective" text={role.objective} />
      <Section label="Your ability" text={role.ability} />
      <Section label="How to play" text={role.instructions} />
      <p className="mt-1 text-ph-sm italic opacity-60">{hint}</p>
    </div>
  );
}

function Section({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <p className="text-ph-sm uppercase tracking-widest opacity-60">{label}</p>
      <p className="text-ph-md">{text}</p>
    </div>
  );
}
