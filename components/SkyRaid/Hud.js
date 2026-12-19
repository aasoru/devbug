import { BossBar } from './BossBar';
import { clock } from './i18n';
import { HealthBar } from './HealthBar';
import { LEVEL_COUNT } from './levels';
import { Hangar } from './Hangar';
import { GameOver, LevelCleared, PauseMenu, StartMenu } from './Menus';
import { PowerBars } from './PowerBars';
import { SettingsPanel } from './SettingsPanel';

const BANNER_FOR = 3; // s the banner shows when a level starts, its boss comes in or goes down, or the game is won

// What sits over the playfield: score, level and time, health (in a bubble while the shield is
// up), the boss's life while it's on, the powers the plane has now (with bars for the time left),
// a banner when a level starts, its boss comes in or goes down, or the game is won, and the menus
// (start, pause, a cleared level, end) and panels (settings, hangar: sound and full screen live
// in the settings, not in the play area). Plain HTML, so it's readable,
// keyboard-friendly and screen-reader friendly. `hud` is what the scene last reported (see
// Scene); `actions` holds the handlers the menus call; `panelButtonRef(name)` goes on the button
// that opens a panel, so focus comes back to it (usePanel).
export function Hud({ t, phase, panel, settings, progress, earned, startLevel, hud, best, expanded, actions, panelButtonRef }) {
  const { score, health, maxHealth, powers, seconds, level, stage, stageSeconds, boss, won } = hud;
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
      reached={`${won ? t('campaignDone', LEVEL_COUNT) : t('level', level)} · ${clock(seconds)}`}
      onStart={actions.start}
      onQuit={actions.quit}
    />
  ) : null;

  const banner = phase === 'playing' && stageSeconds < BANNER_FOR
    ? ({ boss: t('bossArrives'), cleared: t('levelCleared', level), won: t('victory') }[stage] ?? t('level', level))
    : null;

  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 text-sm font-semibold text-white text-shadow-sm text-shadow-black">
        <span data-testid="sky-raid-score">{t('score', score)}</span>
        <span className="flex flex-col items-center gap-0.5 text-center">
          <span data-testid="sky-raid-level">{t('level', level)} · {clock(seconds)}</span>
          {phase === 'playing' && !settings.autoFire && <span className="text-xs font-normal">{t('manualFire')}</span>}
        </span>
        <HealthBar t={t} health={health} max={maxHealth} shielded={powers.shield} />
      </div>
      {/* Always there, so screen readers announce the banner when it changes. */}
      <div role="status" className="pointer-events-none absolute inset-x-0 top-1/3 text-center text-3xl font-bold text-white text-shadow-md text-shadow-black">
        {banner}
      </div>
      {boss.max > 0 && <BossBar t={t} kind={boss.kind} hp={boss.hp} max={boss.max} />}
      <PowerBars t={t} powers={powers} />
      {menu && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 overflow-y-auto bg-black/60 p-6 text-center text-white">
          {menu}
        </div>
      )}
    </>
  );
}
