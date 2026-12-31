'use client';

import { useId, useState } from 'react';
import { twMerge } from 'tailwind-merge';

import { Button } from '@/components/ui/button';
import { buy, canSell, FOR_SALE, MAX_BOMBS, priceOf, saleValue, sell, stockOf, SUPPLIES } from './pilot';
import { FULL, MAX_EXTRA } from './shield';

const LIMITS = { energy: FULL, extra: MAX_EXTRA, bomb: MAX_BOMBS };
// Outside the component, so React calls it once, on opening (an inline one would run on every render).
const focusFirstControl = (el) => el?.querySelector('button')?.focus();

// One thing on sale: what it is and does, how many the pilot has, and its two buttons. They stay
// put and enabled whatever happens (a disabled one would drop the focus of whoever just pressed
// it): pressing one that can't be says why instead.
function Item({ t, item, has, onBuy, onSell }) {
  const id = useId();
  const name = t('itemName', item);
  const owned = item in LIMITS ? t('outOf', has, LIMITS[item]) : has > 0 && t('owned');
  return (
    <li className={twMerge('flex flex-col gap-2 rounded-md border border-white/20 p-3 text-left', has > 0 && 'border-white/60')}>
      <span id={id} className="flex flex-col">
        <span className="flex justify-between gap-2 font-semibold">
          <span>{name}</span>
          {owned && <span className="text-sm">{owned}</span>}
        </span>
        <span className="text-xs text-white/80">{t('itemInfo', item)}</span>
      </span>
      <span className="flex gap-2">
        <Button variant="secondary" size="sm" className="flex-1" aria-label={t('buyLabel', name, priceOf(item))} aria-describedby={id} onClick={onBuy}>
          {t('buy', priceOf(item))}
        </Button>
        {item !== 'energy' && (
          <Button variant="secondary" size="sm" className="flex-1" aria-label={t('sellLabel', name, saleValue(item))} aria-describedby={id} onClick={onSell}>
            {t('sell', saleValue(item))}
          </Button>
        )}
      </span>
    </li>
  );
}

// The hangar's shop: supplies and weapons, bought and sold back for part of their price, and the way out,
// flying or back to the menu. Only the list scrolls: the credits and what just happened (a
// status line, so screen readers hear it too) are always in sight, and never over a button with
// the focus. Always dark, whatever the site's theme, so its buttons take the dark theme's colours. onGrant: only in development, free credits to try things with.
export function Shop({ t, pilot, changePilot, wide, onTakeOff, onBack, onGrant }) {
  const [said, say] = useState('');

  const purchase = (item) => {
    const name = t('itemName', item);
    if (stockOf(pilot, item).full) say(t('noRoom', name));
    else if (changePilot((p) => buy(p, item))) say(t('bought', name));
    else say(t('short', priceOf(item) - pilot.credits));
  };
  const sale = (item) => {
    const name = t('itemName', item);
    say(canSell(pilot, item) && changePilot((p) => sell(p, item)) ? t('sold', name) : t('noneToSell', name));
  };

  return (
    <div className="dark absolute inset-0 flex flex-col items-center gap-3 bg-black/85 p-4 text-white">
      <div className="text-center">
        <h2 className="text-2xl font-bold">{t('hangar')}</h2>
        <p data-testid="kestrel-credits" className="font-semibold">{t('credits', pilot.credits)}</p>
        <p role="status" data-testid="kestrel-shop-said" className="min-h-5 text-sm">{said}</p>
      </div>
      <ul
        ref={focusFirstControl}
        className={twMerge('grid min-h-0 w-full max-w-sm flex-1 auto-rows-min gap-2 overflow-y-auto p-1', wide && 'max-w-3xl grid-cols-2')}
      >
        {[...Object.keys(SUPPLIES), ...FOR_SALE].map((item) => (
          <Item key={item} t={t} item={item} has={stockOf(pilot, item).has} onBuy={() => purchase(item)} onSell={() => sale(item)} />
        ))}
      </ul>
      <div className="flex w-full max-w-sm flex-wrap justify-center gap-2">
        <Button variant="secondary" className="flex-1" onClick={onBack}>{t('back')}</Button>
        <Button className="flex-1" onClick={onTakeOff}>{t('takeOff')}</Button>
        {onGrant && <Button variant="secondary" size="sm" lang="en" onClick={onGrant}>Debug: +250,000</Button>}
      </div>
    </div>
  );
}
