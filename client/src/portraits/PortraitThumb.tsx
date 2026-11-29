import { Portrait } from './Portrait';

interface Props {
  id: string | undefined;
  /** Size classes (width and height); the TV passes vw units, phones rem. */
  className?: string;
  /** Greys the portrait out for a player who is no longer in the game. */
  dead?: boolean;
}

/** A small framed portrait to sit beside a name. Decorative: the name next to it is the label. */
export function PortraitThumb({ id, className = 'h-9 w-[1.875rem]', dead }: Props) {
  return (
    <span data-testid="portrait-thumb" className={`inline-block shrink-0 overflow-hidden border border-gold/50 ${dead ? 'opacity-50 grayscale' : ''} ${className}`}>
      <Portrait id={id} className="block h-full w-full" />
    </span>
  );
}
