import Link from 'next/link';

import { Button, buttonClassName } from '@/components/ui/button';

// The panels over the playfield when it isn't being played: the start screen, the pause and the
// end of a game. `settingsRef` goes on the Settings button, so focus comes back to it when the
// settings close.

const Title = ({ children }) => <h2 className="text-2xl font-bold">{children}</h2>;
const Actions = ({ children }) => <div className="flex w-48 flex-col gap-2">{children}</div>;

export function StartMenu({ t, autoFire, onStart, onOpenSettings, settingsRef }) {
  return (
    <>
      <Title>Sky Raid</Title>
      <p className="text-sm text-white/80">{t('intro', autoFire)}</p>
      <Actions>
        <Button variant="secondary" onClick={onStart}>{t('start')}</Button>
        <Button variant="secondary" ref={settingsRef} onClick={onOpenSettings}>{t('settings')}</Button>
        {/* Leaves the game for devbug's home (and so its full screen). */}
        <Link href="/" className={buttonClassName({ variant: 'secondary' })}>{t('exit')}</Link>
      </Actions>
    </>
  );
}

export function PauseMenu({ t, onResume, onOpenSettings, onQuit, settingsRef }) {
  return (
    <>
      <Title>{t('paused')}</Title>
      <Actions>
        <Button variant="secondary" onClick={onResume}>{t('resume')}</Button>
        <Button variant="secondary" ref={settingsRef} onClick={onOpenSettings}>{t('settings')}</Button>
        <Button variant="secondary" onClick={onQuit}>{t('quitToMenu')}</Button>
      </Actions>
    </>
  );
}

export function GameOver({ t, score, best, onStart, onQuit }) {
  return (
    <>
      <Title>{t('gameOver')}</Title>
      <p data-testid="sky-raid-final">{t('score', score)}{best > 0 && ` · ${t('best', best)}`}</p>
      <Actions>
        <Button variant="secondary" onClick={onStart}>{t('playAgain')}</Button>
        <Button variant="secondary" onClick={onQuit}>{t('menu')}</Button>
      </Actions>
    </>
  );
}
