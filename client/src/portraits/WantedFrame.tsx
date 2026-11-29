import { Portrait } from './Portrait';

interface Props {
  id: string | undefined;
  name: string;
  /** Width and font-size classes; every inner measure is in em, so the frame scales with its font size. */
  className?: string;
}

/** The eliminated player's portrait on a sepia newspaper "WANTED" bill. Name only: it never shows a role. */
export function WantedFrame({ id, name, className = 'w-48 text-[1rem]' }: Props) {
  return (
    <figure
      data-testid="wanted-frame"
      className={`m-0 -rotate-2 border-[0.2em] border-double border-[#3b291d] bg-[#d9bd88] p-[0.6em] text-[#2a1d14] shadow-[0_0.4em_1.2em_rgba(0,0,0,0.6)] ${className}`}
    >
      <p className="m-0 border-b-[0.12em] border-[#3b291d] pb-[0.1em] text-center font-display text-[1.8em] leading-none tracking-[0.25em]">WANTED</p>
      <div className="my-[0.5em] aspect-[5/6] overflow-hidden border-[0.1em] border-[#3b291d] [filter:sepia(0.85)_contrast(1.1)_brightness(0.95)]">
        <Portrait id={id} className="block h-full w-full" />
      </div>
      <p data-testid="wanted-name" className="m-0 truncate text-center font-display text-[1.3em] leading-tight">
        {name}
      </p>
      <p className="m-0 border-t-[0.1em] border-[#3b291d] pt-[0.2em] text-center text-[0.7em] italic">Voted out by the town of Blackwood</p>
    </figure>
  );
}
