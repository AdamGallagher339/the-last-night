import { canVibrate } from './prefs';

/** Same on every phone that can vibrate; absent where it cannot (iOS Safari). */
export function VibrateToggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  if (!canVibrate()) return null;
  return (
    <label className="mt-2 flex min-h-[48px] cursor-pointer items-center justify-center gap-3 text-ph-sm text-cream/60">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="h-6 w-6 accent-[#c9a227]" />
      Vibrate on phase changes
    </label>
  );
}
