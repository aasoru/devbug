import { twMerge } from 'tailwind-merge';

import { Meter } from '@/components/shooter/Meter';

const LOW = 30; // at or under this, the bar turns red (its width already says how low)

// The plane's health: a bar, read as "70 of 100" (max: its full bar, more with the
// hangar's armor). With the shield up, a blue bubble wraps it (the shield guards it: it takes the
// next hit), and it's read as "…, shielded".
export function HealthBar({ t, health, max, shielded }) {
  const text = t('outOf', health, max);
  return (
    <span
      data-testid="sky-raid-health"
      className={twMerge(
        'rounded-full px-2 py-1.5 ring-2 ring-transparent transition-shadow motion-reduce:transition-none',
        shielded && 'bg-sky-400/20 shadow-md shadow-sky-400/60 ring-sky-300',
      )}
    >
      <Meter
        label={t('health')}
        value={health}
        max={max}
        text={shielded ? `${text}, ${t('shielded')}` : text}
        fill={health <= LOW ? 'bg-red-400' : 'bg-emerald-400'}
        className="w-24"
      />
    </span>
  );
}
