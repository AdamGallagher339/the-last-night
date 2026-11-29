import { ROLE_TOGGLES, getRole, rolesFit, type GameSettings, type RoleToggle } from '@tln/shared';
import { tableSize } from './settingsText';

/** One short rule per optional role, shown beside its switch. Rules only: never who holds the role. */
export const TOGGLE_RULES: Record<RoleToggle, string> = {
  bodyguard: 'Guards one player each night and dies in their place if the Mafia strike. Adds a night turn the screen never explains.',
  mayor: 'Once, by day, may reveal themself to the whole town. Their vote then counts double.',
  jester: 'Wins alone if the town votes them out. Counts for neither Mafia nor town.',
};

interface Props {
  settings: GameSettings;
  guests: number;
  min: number;
  disabled: boolean;
  onChange: (patch: Partial<GameSettings>) => void;
}

/** The three opt-in roles (off by default) and whether this table is big enough to seat them. */
export function RoleToggles({ settings, guests, min, disabled, onChange }: Props) {
  const n = tableSize(guests, min);
  const fit = rolesFit(n, settings);
  return (
    <li className="flex flex-col gap-[0.6vw] border-t border-gold/30 pt-[0.8vw]" data-testid="role-toggles">
      <p className="text-[2vw] leading-tight">Extra roles</p>
      <ul className="flex flex-col gap-[0.6vw]">
        {ROLE_TOGGLES.map((key) => {
          const on = settings[key];
          return (
            <li key={key} className="flex items-center justify-between gap-[1.5vw]">
              <div>
                <p className="text-[1.8vw] leading-tight text-gold">{getRole(key).name}</p>
                <p className="text-[1.3vw] italic text-cream/70">{TOGGLE_RULES[key]}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={getRole(key).name}
                data-testid={`toggle-${key}`}
                disabled={disabled}
                onClick={() => onChange({ [key]: !on })}
                className={`min-w-[8vw] border-2 border-gold/70 px-[1.2vw] py-[0.3vw] font-display text-[2vw] leading-tight disabled:opacity-30 ${on ? 'bg-gold text-noir' : 'text-cream/80 enabled:hover:bg-gold/20'}`}
              >
                {on ? 'On' : 'Off'}
              </button>
            </li>
          );
        })}
      </ul>
      {!fit.ok && (
        <p data-testid="settings-roles-fit" role="alert" className="text-[1.5vw] italic text-[#e0584f]">
          {fit.message}
        </p>
      )}
    </li>
  );
}
