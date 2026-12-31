import { twMerge } from 'tailwind-merge';

import { POWER_UPS } from './powerUps';
import { POWER_UP_COLORS } from './models/powerUpModels';

// The timed powers the plane has now (where, is up to the HUD: className): each named, with a bar emptying as it wears off
// (a progressbar for screen readers, its value in seconds). The shield isn't timed: it shows as a
// bubble around the health bar (HealthBar). The bars get a new width once a second and slide to
// it linearly over that second, so they empty smoothly without the page redrawing every frame;
// with reduced motion they just step.
// powers: { spread, rapid }, whole seconds left.
function Bar({ t, kind, seconds }) {
  const { lasts } = POWER_UPS[kind];
  return (
    <li className="flex flex-col gap-1">
      <span>{t(kind)}</span>
      <span
        role="progressbar"
        aria-label={t(kind)}
        aria-valuemin={0}
        aria-valuemax={lasts}
        aria-valuenow={seconds}
        aria-valuetext={t('secondsLeft', seconds)}
        className="block h-1.5 w-28 overflow-hidden rounded-full bg-white/25"
      >
        <span
          className="block h-full rounded-full transition-[width] duration-1000 ease-linear motion-reduce:transition-none"
          style={{ width: `${(Math.max(0, seconds - 1) / lasts) * 100}%`, backgroundColor: POWER_UP_COLORS[kind] }}
        />
      </span>
    </li>
  );
}

export function PowerBars({ t, powers, className }) {
  if (!powers.spread && !powers.rapid) return null;
  return (
    <ul data-testid="sky-raid-powers" className={twMerge('pointer-events-none flex flex-col gap-2 text-xs font-semibold text-white text-shadow-sm text-shadow-black', className)}>
      {powers.spread > 0 && <Bar t={t} kind="spread" seconds={powers.spread} />}
      {powers.rapid > 0 && <Bar t={t} kind="rapid" seconds={powers.rapid} />}
    </ul>
  );
}
