'use client';

import { useRef } from 'react';
import dynamic from 'next/dynamic';
import { Canvas } from '@react-three/fiber';
import { twMerge } from 'tailwind-merge';

import { useFullscreen } from '@/hooks/useFullscreen';
import { Hud } from './Hud';
import { translator } from './i18n';
import { keyAction } from './keys';
import { Scene } from './Scene';
import { useBestScore } from './hooks/useBestScore';
import { FRAMINGS } from './hooks/useFieldCamera';
import { useGameFlow } from './hooks/useGameFlow';
import { useKeyboardControls } from './hooks/useKeyboardControls';
import { usePageHidden } from './hooks/usePageHidden';
import { usePanel } from './hooks/usePanel';
import { useProgress } from './hooks/useProgress';
import { useSettings } from './hooks/useSettings';
import { useSoundEffects } from './hooks/useSoundEffects';
import { useWideFrame } from './hooks/useWideFrame';

// The debug tools (panel, stats, hitboxes), in development only. The build fills in
// NODE_ENV, so in production DEBUG is the constant false: these imports are dead code, and the
// debug chunks are never even built into the site.
const DEBUG = process.env.NODE_ENV === 'development';
const DebugTools = DEBUG ? dynamic(() => import('./debug/DebugTools').then((m) => m.DebugTools), { ssr: false }) : null;
const Hitboxes = DEBUG ? dynamic(() => import('./debug/Hitboxes').then((m) => m.Hitboxes), { ssr: false }) : null;

// On the page the frame is as big as fits below the page's title (about 15rem down) without
// scrolling, so the plane at the bottom is always in sight: bigger on a tall screen, smaller on a
// short one, never less than 20rem (a phone held sideways) nor wider than the page. No standard
// class sizes by the screen's height like that, hence the arbitrary width.
const FRAME = {
  page: 'relative mx-auto aspect-5/7 w-[min(100%,max(20rem,calc((100dvh_-_15rem)*5/7)))] touch-none select-none overflow-hidden rounded-md border bg-slate-950 outline-hidden ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
  fullscreen: 'rounded-none border-0', // the browser already stretches it over the screen
  overlay: 'fixed inset-0 z-50 h-dvh w-full aspect-auto rounded-none border-0', // no Fullscreen API (iPhone)
};

// The game's frame, wiring the game's flow (useGameFlow) to what it's played with and seen in:
// the settings, the player's progress, sound, keys, full screen, the panel open over the menus
// (settings, hangar, debug), the 3D scene and the HUD. It pauses on its own when the tab goes to
// the background or full screen ends: in the browser's full screen Esc only ends it (the page
// never sees that key), and whoever leaves it mid-game probably wants a break.
export default function Game() {
  const container = useRef(null);
  const panels = usePanel();
  const [settings, updateSettings] = useSettings();
  const [progress, changeProgress] = useProgress();
  const [best, recordBest] = useBestScore();
  const sound = useSoundEffects(settings.sound);
  const t = translator(settings.language);
  const flow = useGameFlow({ frameRef: container, settings, updateSettings, progress, changeProgress, sound, recordBest });
  const { game, cheats, phase, hud } = flow;
  const screen = useFullscreen(container, undefined, flow.pauseIfPlaying);
  const wide = useWideFrame(container);
  usePageHidden(flow.pauseIfPlaying);

  const onKey = {
    start: flow.start,
    resume: flow.resume,
    pause: flow.pause,
    nextLevel: flow.nextLevel,
    closePanel: panels.close,
    toggleAutoFire: () => flow.changeSettings({ autoFire: !settings.autoFire }),
    toggleSound: () => flow.changeSettings({ sound: !settings.sound }),
  };
  const keys = useKeyboardControls(container, (key) => {
    const action = keyAction(key, { phase, panel: panels.panel });
    onKey[action]?.();
    return Boolean(action);
  });

  const actions = {
    start: flow.start,
    resume: flow.resume,
    quit: flow.quit,
    nextLevel: flow.nextLevel,
    openSettings: () => panels.open('settings'),
    openHangar: () => panels.open('hangar'),
    buy: flow.buy,
    fitWeapon: flow.fitWeapon,
    repair: flow.repair,
    openDebug: DEBUG ? () => panels.open('debug') : undefined, // the pause menu offers it in development
    closePanel: panels.close,
    changeSettings: flow.changeSettings,
    toggleFullscreen: screen.toggle, // from the settings: focus stays on their switch
  };

  return (
    <div
      ref={container}
      tabIndex={0}
      role="application"
      lang={settings.language}
      aria-label={t('gameLabel')}
      className={twMerge(FRAME.page, screen.fullscreen && FRAME.fullscreen, screen.overlay && FRAME.overlay)}
    >
      {/* The camera's framing follows the frame's shape (useFieldCamera); it starts as a tall one. */}
      <Canvas camera={{ position: FRAMINGS.tall.position, fov: 45 }} dpr={[1, 2]} frameloop={phase === 'playing' ? 'always' : 'demand'}>
        <Scene game={game} playing={phase === 'playing'} level={hud.level} wide={wide} keys={keys} autoFire={settings.autoFire} sound={sound} onChange={flow.onChange} />
        {Hitboxes && <Hitboxes game={game} />}
      </Canvas>
      <Hud
        t={t}
        phase={phase}
        panel={panels.panel}
        settings={settings}
        progress={progress}
        earned={flow.earned}
        startLevel={flow.startLevel}
        hud={hud}
        best={best[settings.difficulty]}
        expanded={screen.expanded}
        wide={wide}
        actions={actions}
        panelButtonRef={panels.buttonRef}
      />
      {DebugTools && (
        <DebugTools game={game} cheatsRef={cheats} changeProgress={changeProgress} wide={wide} open={panels.panel === 'debug'} onClose={panels.close} />
      )}
    </div>
  );
}
