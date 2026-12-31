import Link from 'next/link';

import { Button, buttonClassName } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { DIFFICULTIES } from './difficulty';

// The panels over the playfield when it isn't being played: the start screen, the pause, a
// cleared level and the end of a game. `settingsRef` and `hangarRef` go on the buttons that open
// those panels, so focus comes back to them when they close. The start screen's pickers take the
// dark theme's colours, like the settings' controls (the panel is dark whatever the site's theme).

const Title = ({ children }) => <h2 className="text-2xl font-bold">{children}</h2>;
const Actions = ({ children }) => <div className="flex w-48 flex-col gap-2">{children}</div>;

// reached: the furthest level unlocked (the picker offers those); credits: the player's, if any;
// best: the record in the difficulty picked.
export function StartMenu({ t, autoFire, best, credits, reached, startLevel, onStartLevel, difficulty, onDifficulty, onStart, onOpenHangar, onOpenSettings, hangarRef, settingsRef }) {
  const levels = Array.from({ length: reached }, (_, i) => ({ value: String(i + 1), label: t('level', i + 1) }));
  const difficulties = Object.keys(DIFFICULTIES).map((value) => ({ value, label: t('difficultyName', value) }));
  return (
    <>
      <Title>Sky Raid</Title>
      <p className="text-sm text-white/80">{t('intro', autoFire)}</p>
      {(best > 0 || credits > 0) && (
        <p className="text-sm font-semibold">
          {best > 0 && <span data-testid="sky-raid-best">{t('best', best)}</span>}
          {best > 0 && credits > 0 && ' · '}
          {credits > 0 && <span data-testid="sky-raid-credits">{t('credits', credits)}</span>}
        </p>
      )}
      {/* Side by side: the screen is no taller for the second one (a phone held sideways is short). */}
      <div className="dark grid w-64 grid-cols-2 gap-2 text-left text-foreground">
        <Select label={t('startLevel')} value={String(startLevel)} onChange={(value) => onStartLevel(Number(value))} options={levels} />
        <Select label={t('difficulty')} value={difficulty} onChange={onDifficulty} options={difficulties} />
      </div>
      <Actions>
        <Button variant="secondary" onClick={onStart}>{t('start')}</Button>
        <Button variant="secondary" ref={hangarRef} onClick={onOpenHangar}>{t('hangar')}</Button>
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

// A level's boss is down: what it earned, and on to the next level, or the hangar first.
// earned: the credits the level brought in; credits: the player's now.
export function LevelCleared({ t, level, earned, credits, onNext, onOpenHangar, onQuit, hangarRef }) {
  return (
    <>
      <Title>{t('levelCleared', level)}</Title>
      <p data-testid="sky-raid-earned">{t('earned', earned)} · {t('credits', credits)}</p>
      <Actions>
        <Button variant="secondary" onClick={onNext}>{t('nextLevel')}</Button>
        <Button variant="secondary" ref={hangarRef} onClick={onOpenHangar}>{t('hangar')}</Button>
        <Button variant="secondary" onClick={onQuit}>{t('quitToMenu')}</Button>
      </Actions>
    </>
  );
}

// won: whether it ended by beating the last level; reached: how far it got, and in which
// difficulty ("Normal · Level 3 · 2:14"); best: the record in it.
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
