import { Maximize, Minimize, Volume2, VolumeX } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { GameOver, PauseMenu, StartMenu } from './Menus';
import { SettingsPanel } from './SettingsPanel';

const CORNER_BUTTON = 'text-white hover:bg-white/15 hover:text-white';

// What sits over the playfield: score, lives and the powers the plane has now (with the seconds
// left), the menus (start, pause, end, settings) and the sound and full screen buttons. Plain
// HTML, so it's readable, keyboard-friendly and screen-reader friendly. `actions` holds the
// handlers the menus and buttons call.
export function Hud({ t, phase, settingsOpen, settings, score, lives, powers, best, expanded, actions, settingsRef }) {
  const menu = settingsOpen ? (
    <SettingsPanel t={t} settings={settings} onChange={actions.changeSettings} onClose={actions.closeSettings} />
  ) : phase === 'menu' ? (
    <StartMenu t={t} autoFire={settings.autoFire} onStart={actions.start} onOpenSettings={actions.openSettings} settingsRef={settingsRef} />
  ) : phase === 'paused' ? (
    <PauseMenu t={t} onResume={actions.resume} onOpenSettings={actions.openSettings} onQuit={actions.quit} settingsRef={settingsRef} />
  ) : phase === 'over' ? (
    <GameOver t={t} score={score} best={best} onStart={actions.start} onQuit={actions.quit} />
  ) : null;

  const powered = powers.shield || powers.triple > 0 || powers.rapid > 0;

  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 text-sm font-semibold text-white text-shadow-sm text-shadow-black">
        <span data-testid="sky-raid-score">{t('score', score)}</span>
        {phase === 'playing' && !settings.autoFire && <span className="text-xs font-normal">{t('manualFire')}</span>}
        <span data-testid="sky-raid-lives" aria-label={t('lives', lives)}>{'♥'.repeat(lives)}</span>
      </div>
      {powered && (
        <ul data-testid="sky-raid-powers" className="pointer-events-none absolute bottom-3 left-3 flex flex-col gap-1 text-xs font-semibold text-white text-shadow-sm text-shadow-black">
          {powers.shield && <li>{t('shield')}</li>}
          {powers.triple > 0 && <li>{t('triple', powers.triple)}</li>}
          {powers.rapid > 0 && <li>{t('rapid', powers.rapid)}</li>}
        </ul>
      )}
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
