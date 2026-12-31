import { MenuLayer } from '@/components/shooter/Menu';
import { SettingsPanel } from '@/components/shooter/SettingsPanel';
import { MissionEnd, NewPilot, PauseMenu, StartMenu } from './Menus';
import { newPilot } from './pilot';
import { Readouts } from './Readouts';
import { Shop } from './Shop';

const isNew = (pilot) => JSON.stringify(pilot) === JSON.stringify(newPilot());

// What sits over the playfield: the readouts and buttons, a notice when something big happens (the boss
// comes in, a weapon is lost), and the screen the game is in (phase) or the panel open over it.
// Plain HTML, so it's readable, keyboard-friendly and screen-reader friendly. `actions` holds the
// handlers; `panelButtonRef(name)` goes on the button that opens a panel, so focus comes back to it.
export function Hud({ t, phase, panel, settings, pilot, changePilot, hud, expanded, wide, actions, panelButtonRef }) {
  const playing = phase === 'playing';
  const settingsRef = panelButtonRef('settings');
  const menu = panel === 'settings' ? (
    <SettingsPanel t={t} settings={settings} onChange={actions.changeSettings} fullscreen={expanded} onFullscreen={actions.toggleFullscreen} onClose={actions.closePanel} />
  ) : panel === 'newPilot' ? (
    <NewPilot t={t} onStartOver={actions.startOver} onKeep={actions.closePanel} />
  ) : phase === 'menu' ? (
    <StartMenu t={t} pilot={pilot} isNew={isNew(pilot)} actions={actions} settingsRef={settingsRef} newPilotRef={panelButtonRef('newPilot')} />
  ) : phase === 'paused' ? (
    <PauseMenu t={t} actions={actions} settingsRef={settingsRef} />
  ) : phase === 'debrief' || phase === 'over' ? (
    <MissionEnd t={t} won={phase === 'debrief'} earned={hud.earned} credits={pilot.credits} actions={actions} />
  ) : null;

  return (
    <>
      {(playing || phase === 'paused') && <Readouts t={t} hud={hud} playing={playing} wide={wide} actions={actions} />}
      {/* Always there, so screen readers announce the notice when it changes. */}
      <div role="status" className="pointer-events-none absolute inset-x-0 top-1/3 px-4 text-center text-2xl font-bold text-white text-shadow-md text-shadow-black">
        {playing && hud.notice && t('notice', hud.notice, hud.lost && t('itemName', hud.lost))}
      </div>
      {menu && <MenuLayer>{menu}</MenuLayer>}
      {phase === 'hangar' && (
        <Shop t={t} pilot={pilot} changePilot={changePilot} wide={wide} onTakeOff={actions.takeOff} onBack={actions.toMenu} onGrant={actions.grant} />
      )}
    </>
  );
}
