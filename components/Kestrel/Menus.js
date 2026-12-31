import Link from 'next/link';

import { Actions, Title } from '@/components/shooter/Menu';
import { Button, buttonClassName } from '@/components/ui/button';

// Kestrel's screens over the playfield when it isn't being played, but the hangar (Shop.js).
// `settingsRef` and `newPilotRef` go on the buttons that open those panels, so focus comes back to
// them when they close.

// isNew: whether the pilot has nothing to lose yet, so there's no need to offer starting over;
// expanded: whether the game already fills the screen.
export function StartMenu({ t, pilot, isNew, expanded, actions, settingsRef, newPilotRef }) {
  return (
    <>
      <Title>Kestrel</Title>
      {/* Only to a phone held upright, which leaves the game a narrow strip. */}
      <p className="hidden text-sm font-semibold pointer-coarse:portrait:block">{t('turnPhone')}</p>
      {!isNew && <p data-testid="kestrel-pilot" className="text-sm font-semibold">{t('pilot', pilot.credits, pilot.flown)}</p>}
      <Actions className="grid w-full max-w-sm grid-cols-2">
        <Button variant="secondary" onClick={actions.enterHangar}>{t('hangar')}</Button>
        {!expanded && <Button variant="secondary" onClick={actions.toggleFullscreen}>{t('fullScreen')}</Button>}
        <Button variant="secondary" ref={settingsRef} onClick={actions.openSettings}>{t('settings')}</Button>
        {!isNew && <Button variant="secondary" ref={newPilotRef} onClick={actions.openNewPilot}>{t('newPilot')}</Button>}
        <Link href="/" className={buttonClassName({ variant: 'secondary' })}>{t('exit')}</Link>
      </Actions>
      {/* Last, so in a small frame it's this that has to be scrolled to, not the buttons. */}
      <p className="max-w-lg text-sm text-white/80">{t('intro')} {t('introShield')}</p>
    </>
  );
}

// Outside the component, so React calls it once, on opening: the safe answer is the one at hand.
const focusOnOpen = (button) => button?.focus();

export function NewPilot({ t, onStartOver, onKeep }) {
  return (
    <>
      <Title>{t('newPilot')}</Title>
      <p className="max-w-xs text-sm">{t('newPilotWarning')}</p>
      <Actions>
        <Button variant="secondary" ref={focusOnOpen} onClick={onKeep}>{t('keep')}</Button>
        <Button variant="secondary" onClick={onStartOver}>{t('startOver')}</Button>
      </Actions>
    </>
  );
}

export function PauseMenu({ t, actions, settingsRef }) {
  return (
    <>
      <Title>{t('paused')}</Title>
      <Actions>
        <Button variant="secondary" onClick={actions.resume}>{t('resume')}</Button>
        <Button variant="secondary" ref={settingsRef} onClick={actions.openSettings}>{t('settings')}</Button>
        <Button variant="secondary" onClick={actions.toMenu}>{t('abort')}</Button>
      </Actions>
      <p className="text-xs text-white/80">{t('abortInfo')}</p>
    </>
  );
}

// The end of a mission. won: whether it was completed; earned: the credits it brought in, if so.
export function MissionEnd({ t, won, earned, credits, actions }) {
  return (
    <>
      <Title>{won ? t('missionDone') : t('shotDown')}</Title>
      {won
        ? <p data-testid="kestrel-result">{t('earned', earned)} · {t('credits', credits)}</p>
        : <p data-testid="kestrel-result" className="max-w-xs text-sm">{t('shotDownInfo')}</p>}
      <Actions>
        <Button variant="secondary" onClick={actions.enterHangar}>{t('hangar')}</Button>
        <Button variant="secondary" onClick={actions.toMenu}>{t('menu')}</Button>
      </Actions>
    </>
  );
}
