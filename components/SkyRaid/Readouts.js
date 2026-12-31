import { twMerge } from 'tailwind-merge';

import { clock } from '@/components/shooter/language';
import { BossBar } from './BossBar';
import { HealthBar } from './HealthBar';
import { PowerBars } from './PowerBars';

const TEXT = 'pointer-events-none absolute text-sm font-semibold text-white text-shadow-sm text-shadow-black';
// Where everything goes. In a tall frame: a line across the top (score, level and time, health),
// the boss's bar under it, the powers bottom left. In a wide one (useWideFrame), beside the field,
// clear of it: score, level, time and powers in a column on the left; health and the boss's bar
// on the right.
const LAYOUT = {
  tall: {
    left: twMerge(TEXT, 'inset-x-0 top-0 flex items-start justify-between gap-2 p-3'),
    level: 'flex flex-col items-center gap-0.5 text-center',
    boss: 'absolute inset-x-0 top-14',
    powers: 'absolute bottom-3 left-3',
  },
  wide: {
    left: twMerge(TEXT, 'left-0 top-0 flex flex-col items-start gap-1 p-3'),
    right: twMerge(TEXT, 'right-0 top-0 flex flex-col items-end gap-4 p-3'),
    level: 'flex flex-col items-start gap-0.5',
    boss: 'items-end',
    powers: 'mt-4',
  },
};

// The game's readouts: score, level and time (and a note when firing is manual), health (in a
// bubble while the shield is up), the boss's life while it's on and the timed powers the plane
// has, laid out for a tall frame or a wide one. `hud` is what the scene last reported (Scene).
export function Readouts({ t, hud, manualFire, wide }) {
  const { score, health, maxHealth, powers, seconds, level, boss } = hud;
  const layout = wide ? LAYOUT.wide : LAYOUT.tall;
  const scoreLine = <span data-testid="sky-raid-score">{t('score', score)}</span>;
  const levelLine = (
    <span className={layout.level}>
      <span data-testid="sky-raid-level">{t('level', level)} · {clock(seconds)}</span>
      {manualFire && <span className="text-xs font-normal">{t('manualFire')}</span>}
    </span>
  );
  const healthBar = <HealthBar t={t} health={health} max={maxHealth} shielded={powers.shield} />;
  const bossBar = boss.max > 0 && <BossBar t={t} kind={boss.kind} hp={boss.hp} max={boss.max} className={layout.boss} />;
  const powerBars = <PowerBars t={t} powers={powers} className={layout.powers} />;

  return wide ? (
    <>
      <div className={layout.left}>{scoreLine}{levelLine}{powerBars}</div>
      <div className={layout.right}>{healthBar}{bossBar}</div>
    </>
  ) : (
    <>
      <div className={layout.left}>{scoreLine}{levelLine}{healthBar}</div>
      {bossBar}
      {powerBars}
    </>
  );
}
