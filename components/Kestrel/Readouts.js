import { twMerge } from 'tailwind-merge';

import { clock } from '@/components/shooter/language';
import { Meter } from '@/components/shooter/Meter';
import { FlightButton } from './FlightButton';
import { extraBars } from './readings';
import { FULL } from './shield';

const TEXT = 'pointer-events-none absolute text-sm font-semibold text-white text-shadow-sm text-shadow-black';
const LOW = 30; // at or under this, the shield's bar turns red (its width already says how low)

// Where everything goes. In a tall frame: a line across the top (credits and pause, time, shield),
// the boss's bar in the middle under it, the weapon and the bombs in the bottom corners, by the
// thumbs. In a wide one, beside the field: shield and boss on the right, the rest on the left.
const LAYOUT = {
  tall: {
    earned: 'left-0 top-0 p-3',
    time: 'inset-x-0 top-0 p-3 text-center',
    pause: 'left-2 top-10',
    shield: 'right-0 top-0 flex flex-col items-end gap-1 p-3',
    boss: 'inset-x-0 top-10 flex flex-col items-center gap-1',
    weapon: 'bottom-2 left-2',
    bombs: 'bottom-2 right-2',
  },
  wide: {
    earned: 'left-0 top-0 p-3',
    time: 'left-0 top-6 p-3',
    pause: 'left-3 top-16',
    shield: 'right-0 top-0 flex flex-col items-end gap-1 p-3',
    boss: 'right-0 top-16 flex flex-col items-end gap-1 p-3',
    weapon: 'bottom-16 left-3',
    bombs: 'bottom-3 left-3',
  },
};

// The plane's shield: its own energy, and a small bar for each extra one.
function Shield({ t, energy, extra, className }) {
  const bars = extraBars(extra);
  const text = t('outOf', energy, FULL);
  return (
    <div data-testid="kestrel-shield" className={className}>
      <span className="text-xs">{t('shield')}</span>
      <Meter
        label={t('shield')}
        value={energy}
        max={FULL}
        text={bars.length > 0 ? `${text}, ${t('extraShields', bars.length)}` : text}
        fill={energy <= LOW ? 'bg-red-400' : 'bg-emerald-400'}
        className="w-24"
      />
      {bars.length > 0 && (
        <span aria-hidden="true" className="flex gap-1">
          {bars.map((full, i) => (
            <span key={i} className="h-1.5 w-4 overflow-hidden rounded-full bg-white/25">
              <span className="block h-full bg-sky-300" style={{ width: `${full}%` }} />
            </span>
          ))}
        </span>
      )}
    </div>
  );
}

// The game's readouts and, while `playing`, its buttons (change weapon, bomb, pause: the keys do the
// same). `hud` is what the scene last reported (readings.js).
export function Readouts({ t, hud, playing, wide, actions }) {
  const layout = wide ? LAYOUT.wide : LAYOUT.tall;
  const at = (place) => twMerge(TEXT, layout[place]);
  const weapon = t('itemName', hud.selected ?? 'guns');
  return (
    <>
      <div data-testid="kestrel-earned" className={at('earned')}>{t('earnedNow', hud.earned)}</div>
      <div data-testid="kestrel-time" className={at('time')}>{clock(hud.seconds)}</div>
      <Shield t={t} energy={hud.energy} extra={hud.extra} className={at('shield')} />
      {hud.bossLife > 0 && (
        <div data-testid="kestrel-boss" className={at('boss')}>
          <span className="text-xs">{t('boss')}</span>
          <Meter label={t('boss')} value={hud.bossLife} max={100} text={t('lifeLeft', hud.bossLife)} fill="bg-red-400" className="w-40" />
        </div>
      )}
      {playing && (
        <>
          <FlightButton onPress={actions.pause} className={twMerge('absolute', layout.pause)}>{t('pause')}</FlightButton>
          <FlightButton onPress={actions.nextWeapon} aria-label={t('changeWeapon', weapon)} className={twMerge('absolute', layout.weapon)}>{weapon}</FlightButton>
          <FlightButton onPress={actions.bomb} className={twMerge('absolute', layout.bombs)}>{t('bombs', hud.bombs)}</FlightButton>
        </>
      )}
    </>
  );
}
