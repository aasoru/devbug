'use client';

import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { owns, priceOf, repairCost, UPGRADES } from './progress';
import { WEAPONS } from './weapons';

// Outside the component, so React calls it once, on opening (see SettingsPanel).
const focusFirstControl = (el) => el?.querySelector('button')?.focus();

// What each upgrade does, for its row.
const INFO = {
  armor: (t) => t('armorInfo', UPGRADES.armor.step),
  firepower: (t) => t('firepowerInfo', Math.round(UPGRADES.firepower.step * 100)),
  shield: (t) => t('shieldUpgradeInfo'),
};

// One thing on sale: its name and what it does, and a button. The button stays put and enabled
// whatever happens (a disabled one would drop the focus of whoever just pressed it): pressing it
// when it can't be bought says why instead. Its name is what it does ("Buy · 700"), the row's
// text describes it.
function Item({ name, info, steps, action, onPress }) {
  const id = useId();
  return (
    <li className="flex items-center justify-between gap-3 text-left">
      <span id={id} className="flex flex-col">
        <span className="font-semibold">{name}</span>
        <span className="text-xs text-white/80">{steps ? `${steps} · ${info}` : info}</span>
      </span>
      <Button variant="secondary" size="sm" aria-describedby={id} onClick={onPress}>{action}</Button>
    </li>
  );
}

// The hangar: the player's credits, the upgrades for sale (each in steps), between levels a repair
// of the plane (health: its health now, null before a game, when it's always full), and the
// weapons: one is fitted, and buying one fits it.
// onBuy(item), onFit(weapon) and onRepair() return whether it went through. What happened is said in a status
// line, so screen readers hear it too. A dialog like the settings: focus moves in, Esc or Back
// closes it.
export function Hangar({ t, progress, health, maxHealth, onBuy, onFit, onRepair, onClose }) {
  const [said, say] = useState('');
  const short = (price) => say(t('short', price - progress.credits));

  const buy = (item) => {
    const price = priceOf(progress, item);
    if (price === null) say(t('maxed'));
    else if (onBuy(item)) say(t('bought', t(`${item}Upgrade`)));
    else short(price);
  };
  const fit = (weapon) => {
    if (onFit(weapon)) say(t('nowFitted', t('weaponName', weapon)));
    else short(WEAPONS[weapon].price);
  };
  const cost = health === null ? 0 : repairCost(health, maxHealth);
  const repair = () => {
    if (cost === 0) say(t('fullHealth'));
    else if (onRepair()) say(t('repaired'));
    else short(cost);
  };

  return (
    <>
      <h2 className="text-2xl font-bold">{t('hangar')}</h2>
      <p data-testid="sky-raid-credits" className="font-semibold">{t('credits', progress.credits)}</p>
      <ul ref={focusFirstControl} className="flex w-72 max-w-full flex-col gap-3">
        {Object.keys(UPGRADES).map((item) => {
          const price = priceOf(progress, item);
          return (
            <Item
              key={item}
              name={t(`${item}Upgrade`)}
              info={INFO[item](t)}
              steps={t('outOf', progress.upgrades[item], UPGRADES[item].prices.length)}
              action={price === null ? t('maxed') : t('buy', price)}
              onPress={() => buy(item)}
            />
          );
        })}
        {health !== null && (
          <Item
            name={t('repairPlane')}
            info={t('outOf', health, maxHealth)}
            action={cost === 0 ? t('fullHealth') : t('repairFor', cost)}
            onPress={repair}
          />
        )}
      </ul>
      <h3 className="font-semibold">{t('weapons')}</h3>
      <ul className="flex w-72 max-w-full flex-col gap-3">
        {Object.entries(WEAPONS).map(([weapon, { price }]) => (
          <Item
            key={weapon}
            name={t('weaponName', weapon)}
            info={t('weaponInfo', weapon)}
            action={weapon === progress.weapon ? t('fitted') : owns(progress, weapon) ? t('fit') : t('buy', price)}
            onPress={() => fit(weapon)}
          />
        ))}
      </ul>
      <p role="status" data-testid="sky-raid-hangar-said" className="min-h-5 text-sm">{said}</p>
      <Button variant="secondary" className="w-48" onClick={onClose}>{t('back')}</Button>
    </>
  );
}
