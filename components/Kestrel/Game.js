'use client';

import { useRef } from 'react';
import { Canvas } from '@react-three/fiber';

import { useFullscreen } from '@/hooks/useFullscreen';
import { frameClasses } from '@/components/shooter/frame';
import { OVERHEAD } from '@/components/shooter/framing';
import { useKeyboardControls } from '@/components/shooter/hooks/useKeyboardControls';
import { usePageHidden } from '@/components/shooter/hooks/usePageHidden';
import { usePanel } from '@/components/shooter/hooks/usePanel';
import { useSoundEffects } from '@/components/shooter/hooks/useSoundEffects';
import { useWideFrame } from '@/components/shooter/hooks/useWideFrame';
import { Hud } from './Hud';
import { translator } from './i18n';
import { keyAction } from './keys';
import { Scene } from './Scene';
import { soundFor, SOUNDS } from './sounds';
import { useGameFlow } from './hooks/useGameFlow';
import { usePilot } from './hooks/usePilot';
import { useSettings } from './hooks/useSettings';

const DEBUG = process.env.NODE_ENV === 'development'; // the constant false in production: what it guards isn't built
const SOUND = { sounds: SOUNDS, soundFor };

// The game's frame, wiring the mission's flow (useGameFlow) to what it's played with and seen in:
// the pilot, the settings, sound, keys, full screen, the 3D scene and the HUD. It pauses on its own
// when the tab goes to the background or full screen ends.
export default function Game() {
  const container = useRef(null);
  const panels = usePanel();
  const [settings, updateSettings] = useSettings();
  const [pilot, changePilot] = usePilot();
  const sound = useSoundEffects(settings.sound, SOUND);
  const flow = useGameFlow({ frameRef: container, pilot, changePilot, sound });
  const { phase } = flow;
  const screen = useFullscreen(container, undefined, flow.pauseIfPlaying);
  const wide = useWideFrame(container);
  const t = translator(settings.language);
  usePageHidden(flow.pauseIfPlaying);

  const changeSettings = (change) => {
    updateSettings(change);
    if (change.sound) sound.unlock();
  };
  const actions = {
    enterHangar: flow.enterHangar,
    toMenu: flow.toMenu,
    takeOff: flow.takeOff,
    resume: flow.resume,
    pause: flow.pause,
    nextWeapon: flow.nextWeapon,
    previousWeapon: flow.previousWeapon,
    bomb: flow.bomb,
    startOver: () => {
      flow.startOver();
      panels.close();
      container.current?.focus(); // the button that opened the panel is gone: there's nothing to start over now
    },
    openSettings: () => panels.open('settings'),
    openNewPilot: () => panels.open('newPilot'),
    closePanel: panels.close,
    changeSettings,
    toggleAutoFire: () => changeSettings({ autoFire: !settings.autoFire }),
    toggleSound: () => changeSettings({ sound: !settings.sound }),
    toggleFullscreen: screen.toggle,
    grant: DEBUG ? () => changePilot((p) => ({ ...p, credits: p.credits + 250_000 })) : undefined,
  };
  const keys = useKeyboardControls(container, (key) => {
    const action = keyAction(key, { phase, panel: panels.panel });
    if (action) actions[action]();
    return Boolean(action);
  });

  return (
    <div ref={container} tabIndex={0} role="application" lang={settings.language} aria-label={t('gameLabel')} className={frameClasses(screen)}>
      <Canvas camera={{ position: OVERHEAD.tall.position, fov: 45 }} dpr={[1, 2]} frameloop={phase === 'playing' ? 'always' : 'demand'}>
        <Scene game={flow.game} takeOrders={flow.takeOrders} playing={phase === 'playing'} wide={wide} keys={keys} autoFire={settings.autoFire} sound={sound} onChange={flow.onChange} />
      </Canvas>
      <Hud
        t={t}
        phase={phase}
        panel={panels.panel}
        settings={settings}
        pilot={pilot}
        changePilot={changePilot}
        hud={flow.hud}
        expanded={screen.expanded}
        wide={wide}
        actions={actions}
        panelButtonRef={panels.buttonRef}
      />
    </div>
  );
}
