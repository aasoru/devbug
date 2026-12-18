import { Meter } from './Meter';

// The boss's life while it's on, top centre under the score line: named, with a bar that empties
// as it's hit, read as the life left.
export function BossBar({ t, hp, max }) {
  return (
    <div data-testid="sky-raid-boss" className="pointer-events-none absolute inset-x-0 top-14 flex flex-col items-center gap-1 text-xs font-semibold text-white text-shadow-sm text-shadow-black">
      <span>{t('boss')}</span>
      <Meter label={t('boss')} value={hp} max={max} text={t('lifeLeft', Math.ceil((hp / max) * 100))} fill="bg-red-400" className="w-48" />
    </div>
  );
}
