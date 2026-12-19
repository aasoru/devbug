import Link from 'next/link';

import { Button, buttonClassName } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { LEVEL_COUNT } from './levels';

// The panels over the playfield when it isn't being played: the start screen, the pause and the
// end of a game. `settingsRef` goes on the Settings button, so focus comes back to it when the
// settings close. The level picker takes the dark theme's colours, like the settings' controls
// (the panel is dark whatever the site's theme).

const Title = ({ children }) => <h2 className="text-2xl font-bold">{children}</h2>;
const Actions = ({ children }) => <div className="flex w-48 flex-col gap-2">{children}</div>;

export function StartMenu({ t, autoFire, best, startLevel, onStartLevel, onStart, onOpenSettings, settingsRef }) {
  const levels = Array.from({ length: LEVEL_COUNT }, (_, i) => ({ value: String(i + 1), label: t('level', i + 1) }));
  return (
    <>
      <Title>Sky Raid</Title>
      <p className="text-sm text-white/80">{t('intro', autoFire)}</p>
      {best > 0 && <p data-testid="sky-raid-best" className="text-sm font-semibold">{t('best', best)}</p>}
      <Actions>
        <div className="dark mb-1 text-left text-foreground">
          <Select label={t('startLevel')} value={String(startLevel)} onChange={(value) => onStartLevel(Number(value))} options={levels} />
        </div>
        <Button variant="secondary" onClick={onStart}>{t('start')}</Button>
        <Button variant="secondary" ref={settingsRef} onClick={onOpenSettings}>{t('settings')}</Button>
        {/* Leaves the game for devbug's home (and so its full screen). */}
        <Link href="/" className={buttonClassName({ variant: 'secondary' })}>{t('exit')}</Link>
      </Actions>
    </>
  );
}

// onOpenDebug: only in development (the debug tools never reach the site); it's English only,
// like the panel it opens.
export function PauseMenu({ t, onResume, onOpenSettings, onOpenDebug, onQuit, settingsRef, debugRef }) {
  return (
    <>
      <Title>{t('paused')}</Title>
      <Actions>
        <Button variant="secondary" onClick={onResume}>{t('resume')}</Button>
        <Button variant="secondary" ref={settingsRef} onClick={onOpenSettings}>{t('settings')}</Button>
        {onOpenDebug && <Button variant="secondary" ref={debugRef} onClick={onOpenDebug} lang="en">Debug</Button>}
        <Button variant="secondary" onClick={onQuit}>{t('quitToMenu')}</Button>
      </Actions>
    </>
  );
}

// won: whether it ended by beating the last level; reached: how far it got ("Level 3 · 2:14").
export function GameOver({ t, won, score, best, reached, onStart, onQuit }) {
  return (
    <>
      <Title>{won ? t('victory') : t('gameOver')}</Title>
      <p data-testid="sky-raid-final">{t('score', score)}{best > 0 && ` · ${t('best', best)}`}</p>
      <p className="text-sm text-white/80">{reached}</p>
      <Actions>
        <Button variant="secondary" onClick={onStart}>{t('playAgain')}</Button>
        <Button variant="secondary" onClick={onQuit}>{t('menu')}</Button>
      </Actions>
    </>
  );
}
