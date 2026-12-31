import { twMerge } from 'tailwind-merge';

import { Meter } from '@/components/shooter/Meter';

// The boss's life while it's on: named (which boss it is), with a bar that empties as it's hit,
// read as the life left. Where it goes is up to the HUD (className).
export function BossBar({ t, kind, hp, max, className }) {
  const name = t('bossName', kind);
  return (
    <div data-testid="sky-raid-boss" className={twMerge('pointer-events-none flex flex-col items-center gap-1 text-xs font-semibold text-white text-shadow-sm text-shadow-black', className)}>
      <span>{name}</span>
      <Meter label={`${t('boss')}: ${name}`} value={hp} max={max} text={t('lifeLeft', Math.ceil((hp / max) * 100))} fill="bg-red-400" className="w-48" />
    </div>
  );
}
