import { Maximize, Minimize, Volume2, VolumeX } from 'lucide-react';
import { twMerge } from 'tailwind-merge';

import { Button } from '@/components/ui/button';
import { clock } from './i18n';
import { LEVEL_LENGTH } from './levels';
import { GameOver, PauseMenu, StartMenu } from './Menus';
import { PowerBars } from './PowerBars';
import { SettingsPanel } from './SettingsPanel';

const CORNER_BUTTON = 'text-white hover:bg-white/15 hover:text-white';
const BANNER_FOR = 3; // s the "Level N" banner shows when a level starts

// What sits over the playfield: score, level and time, lives (in a bubble while the shield is up:
// it guards them), the powers the plane has now (with
// bars for the time left), a banner when a level starts, the menus (start, pause, end, settings) and the sound and full screen buttons. Plain
// HTML, so it's readable, keyboard-friendly and screen-reader friendly. `actions` holds the
// handlers the menus and buttons call.
export function Hud({ t, phase, settingsOpen, settings, score, lives, powers, seconds, level, best, expanded, actions, settingsRef }) {
  const menu = settingsOpen ? (
    <SettingsPanel t={t} settings={settings} onChange={actions.changeSettings} onClose={actions.closeSettings} />
  ) : phase === 'menu' ? (
    <StartMenu
      t={t}
      autoFire={settings.autoFire}
      best={best}
      startLevel={settings.startLevel}
      onStartLevel={(startLevel) => actions.changeSettings({ startLevel })}
      onStart={actions.start}
      onOpenSettings={actions.openSettings}
      settingsRef={settingsRef}
    />
  ) : phase === 'paused' ? (
    <PauseMenu t={t} onResume={actions.resume} onOpenSettings={actions.openSettings} onQuit={actions.quit} settingsRef={settingsRef} />
  ) : phase === 'over' ? (
    <GameOver t={t} score={score} best={best} reached={`${t('level', level)} · ${clock(seconds)}`} onStart={actions.start} onQuit={actions.quit} />
  ) : null;

  // Levels change every LEVEL_LENGTH s from the start, whichever level the game started at.
  const banner = phase === 'playing' && seconds % LEVEL_LENGTH < BANNER_FOR;

  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 text-sm font-semibold text-white text-shadow-sm text-shadow-black">
        <span data-testid="sky-raid-score">{t('score', score)}</span>
        <span className="flex flex-col items-center gap-0.5 text-center">
          <span data-testid="sky-raid-level">{t('level', level)} · {clock(seconds)}</span>
          {phase === 'playing' && !settings.autoFire && <span className="text-xs font-normal">{t('manualFire')}</span>}
        </span>
        <span
          data-testid="sky-raid-lives"
          aria-label={powers.shield ? `${t('lives', lives)}, ${t('shielded')}` : t('lives', lives)}
          className={twMerge('rounded-full px-2 py-0.5 ring-2 ring-transparent transition-shadow motion-reduce:transition-none',
            powers.shield && 'bg-sky-400/20 shadow-md shadow-sky-400/60 ring-sky-300')}
        >
          {'♥'.repeat(lives)}
        </span>
      </div>
      {/* Always there, so screen readers announce the banner when a level starts. */}
      <div role="status" className="pointer-events-none absolute inset-x-0 top-1/3 text-center text-3xl font-bold text-white text-shadow-md text-shadow-black">
        {banner && t('level', level)}
      </div>
      <PowerBars t={t} powers={powers} />
      {menu && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 overflow-y-auto bg-black/60 p-6 text-center text-white">
          {menu}
        </div>
      )}
      {/* After the menus, so it stays on top of them: both work paused or playing. */}
      <div className="absolute bottom-2 right-2 flex gap-1">
        <Button variant="ghost" size="icon" aria-label={t('sound')} aria-pressed={settings.sound} onClick={actions.toggleSound} className={CORNER_BUTTON}>
          {settings.sound ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
        </Button>
        <Button variant="ghost" size="icon" aria-label={expanded ? t('exitFullScreen') : t('fullScreen')} onClick={actions.toggleFullscreen} className={CORNER_BUTTON}>
          {expanded ? <Minimize aria-hidden /> : <Maximize aria-hidden />}
        </Button>
      </div>
    </>
  );
}
