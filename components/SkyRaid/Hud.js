import { clock } from './i18n';
import { LEVEL_COUNT } from './levels';
import { Hangar } from './Hangar';
import { GameOver, LevelCleared, PauseMenu, StartMenu } from './Menus';
import { Readouts } from './Readouts';
import { SettingsPanel } from './SettingsPanel';

const BANNER_FOR = 3; // s the banner shows when a level starts, its boss comes in or goes down, or the game is won

// What sits over the playfield: the readouts (score, level, health, the boss's life, powers: over
// the field in a tall frame, beside it in a wide one: `wide`), a banner when a level starts, its
// boss comes in or goes down, or the game is won, and the menus (start, pause, a cleared level,
// end) and panels (settings, hangar: sound and full screen live in the settings, not in the play
// area). Plain HTML, so it's readable, keyboard-friendly and screen-reader friendly. `hud` is what the scene last reported (see
// Scene); `actions` holds the handlers the menus call; `panelButtonRef(name)` goes on the button
// that opens a panel, so focus comes back to it (usePanel).
export function Hud({ t, phase, panel, settings, progress, earned, startLevel, hud, best, expanded, wide, actions, panelButtonRef }) {
  const { score, health, maxHealth, seconds, level, stage, stageSeconds, won } = hud;
  const settingsRef = panelButtonRef('settings');
  const hangarRef = panelButtonRef('hangar');
  // The debug panel (development only) draws itself (debug/DebugTools): no menu under it.
  const menu = panel === 'settings' ? (
    <SettingsPanel
      t={t}
      settings={settings}
      onChange={actions.changeSettings}
      fullscreen={expanded}
      onFullscreen={actions.toggleFullscreen}
      onClose={actions.closePanel}
    />
  ) : panel === 'hangar' ? (
    <Hangar
      t={t}
      progress={progress}
      health={phase === 'menu' ? null : health} // before a game the plane is always as good as new
      maxHealth={maxHealth}
      onBuy={actions.buy}
      onFit={actions.fitWeapon}
      onRepair={actions.repair}
      onClose={actions.closePanel}
    />
  ) : panel === 'debug' ? null : phase === 'menu' ? (
    <StartMenu
      t={t}
      autoFire={settings.autoFire}
      best={best}
      credits={progress.credits}
      reached={progress.reached}
      startLevel={startLevel}
      onStartLevel={(level) => actions.changeSettings({ startLevel: level })}
      difficulty={settings.difficulty}
      onDifficulty={(difficulty) => actions.changeSettings({ difficulty })}
      onStart={actions.start}
      onOpenHangar={actions.openHangar}
      onOpenSettings={actions.openSettings}
      hangarRef={hangarRef}
      settingsRef={settingsRef}
    />
  ) : phase === 'paused' ? (
    <PauseMenu
      t={t}
      onResume={actions.resume}
      onOpenSettings={actions.openSettings}
      onOpenDebug={actions.openDebug}
      onQuit={actions.quit}
      settingsRef={settingsRef}
      debugRef={panelButtonRef('debug')}
    />
  ) : phase === 'cleared' ? (
    <LevelCleared
      t={t}
      level={level}
      earned={earned}
      credits={progress.credits}
      onNext={actions.nextLevel}
      onOpenHangar={actions.openHangar}
      onQuit={actions.quit}
      hangarRef={hangarRef}
    />
  ) : phase === 'over' ? (
    <GameOver
      t={t}
      won={won}
      score={score}
      best={best}
      reached={`${t('difficultyName', settings.difficulty)} · ${won ? t('campaignDone', LEVEL_COUNT) : t('level', level)} · ${clock(seconds)}`}
      onStart={actions.start}
      onQuit={actions.quit}
    />
  ) : null;

  const banner = phase === 'playing' && stageSeconds < BANNER_FOR
    ? ({ boss: t('bossArrives'), cleared: t('levelCleared', level), won: t('victory') }[stage] ?? t('level', level))
    : null;

  return (
    <>
      <Readouts t={t} hud={hud} manualFire={phase === 'playing' && !settings.autoFire} wide={wide} />
      {/* Always there, so screen readers announce the banner when it changes. */}
      <div role="status" className="pointer-events-none absolute inset-x-0 top-1/3 text-center text-3xl font-bold text-white text-shadow-md text-shadow-black">
        {banner}
      </div>
      {menu && (
        <div className="absolute inset-0 flex overflow-y-auto bg-black/60 p-6 text-center text-white">
          {/* Centred by its margins, not by the box: when it's too tall it scrolls from its top
              (a centred box would leave its top out of reach). */}
          <div className="m-auto flex max-w-full flex-col items-center gap-4">{menu}</div>
        </div>
      )}
    </>
  );
}
