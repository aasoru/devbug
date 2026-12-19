'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Canvas } from '@react-three/fiber';
import { twMerge } from 'tailwind-merge';

import { useFullscreen } from '@/hooks/useFullscreen';
import { MAX_HEALTH } from './damage';
import { createGame } from './engine';
import { noPowers } from './powerUps';
import { Hud } from './Hud';
import { translator } from './i18n';
import { keyAction } from './keys';
import { Scene } from './Scene';
import { useBestScore } from './hooks/useBestScore';
import { useKeyboardControls } from './hooks/useKeyboardControls';
import { usePanel } from './hooks/usePanel';
import { useSettings } from './hooks/useSettings';
import { useSoundEffects } from './hooks/useSoundEffects';

// The debug tools (panel, stats, hitboxes), in development only. The build fills in
// NODE_ENV, so in production DEBUG is the constant false: these imports are dead code, and the
// debug chunks are never even built into the site.
const DEBUG = process.env.NODE_ENV === 'development';
const DebugTools = DEBUG ? dynamic(() => import('./debug/DebugTools').then((m) => m.DebugTools), { ssr: false }) : null;
const Hitboxes = DEBUG ? dynamic(() => import('./debug/Hitboxes').then((m) => m.Hitboxes), { ssr: false }) : null;

// Behind the start menu, a fresh game at the level a game would start at: the HUD and the sky
// show that level, and the scene's reports agree with them. cheats: the debug settings, if any
// (a fixed seed plays the same game every time).
const fresh = (level, cheats = null) => createGame(cheats?.seed ?? Date.now(), { level, cheats });
const newHud = (level) => ({
  score: 0, health: MAX_HEALTH, powers: noPowers(), seconds: 0, level, stage: 'wave', stageSeconds: 0, boss: { hp: 0, max: 0, kind: null }, won: false,
});

const FRAME = {
  page: 'relative mx-auto aspect-5/7 w-full max-w-md touch-none select-none overflow-hidden rounded-md border bg-slate-950 outline-hidden ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
  fullscreen: 'rounded-none border-0', // the browser already stretches it over the screen
  overlay: 'fixed inset-0 z-50 h-dvh max-w-none aspect-auto rounded-none border-0', // no Fullscreen API (iPhone)
};

// The game: its state (in a ref — it changes 60 times a second), the phase (menu, playing,
// paused, over), the panel open over the menus (settings, debug), and what the HUD shows (score,
// health, level, boss…), which only changes now and then. It pauses on its own when the tab goes
// to the background or full screen ends.
export default function Game() {
  const container = useRef(null);
  const [phase, setPhase] = useState('menu');
  const panels = usePanel();
  const [settings, updateSettings] = useSettings();
  const [firstGame] = useState(() => fresh(settings.startLevel)); // made once, not on every render
  const game = useRef(firstGame);
  const cheats = useRef(null); // the debug settings (development only; debug/useCheats.js)
  const [hud, setHud] = useState(() => newHud(settings.startLevel));
  const [best, recordBest] = useBestScore();
  const sound = useSoundEffects(settings.sound);
  const t = translator(settings.language);

  // Leaving full screen pauses: in the browser's full screen Esc only ends it (the page never
  // sees that key), and whoever leaves it mid-game probably wants a break.
  const screen = useFullscreen(container, undefined, () => setPhase((p) => (p === 'playing' ? 'paused' : p)));

  const play = () => {
    setPhase('playing');
    container.current?.focus();
    sound.unlock(); // a click or key press: the browser lets the game make sound from now on
  };
  const start = () => {
    game.current = fresh(settings.startLevel, cheats.current);
    setHud(newHud(settings.startLevel));
    play();
  };
  const quit = () => {
    game.current = fresh(settings.startLevel, cheats.current); // an empty field behind the start menu
    setHud(newHud(settings.startLevel));
    setPhase('menu');
    container.current?.focus();
  };
  const changeSettings = (change) => {
    updateSettings(change);
    if (change.sound) sound.unlock();
    if (change.startLevel && phase === 'menu') {
      game.current = fresh(change.startLevel, cheats.current);
      setHud(newHud(change.startLevel));
    }
  };
  const toggleSound = () => changeSettings({ sound: !settings.sound });

  const onKey = {
    start,
    resume: play,
    pause: () => setPhase('paused'),
    closePanel: panels.close,
    toggleAutoFire: () => changeSettings({ autoFire: !settings.autoFire }),
    toggleSound,
  };
  const keys = useKeyboardControls(container, (key) => {
    const action = keyAction(key, { phase, panel: panels.panel });
    onKey[action]?.();
    return Boolean(action);
  });

  const hide = useEffectEvent(() => { if (phase === 'playing') setPhase('paused'); });
  useEffect(() => {
    const onVisibility = () => { if (document.hidden) hide(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const onChange = ({ over, ...shown }) => {
    setHud(shown);
    if (over) {
      setPhase('over');
      recordBest(shown.score);
    }
  };

  const actions = {
    start,
    resume: play,
    quit,
    openSettings: () => panels.open('settings'),
    openDebug: DEBUG ? () => panels.open('debug') : undefined, // the pause menu offers it in development
    closePanel: panels.close,
    changeSettings,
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
      {/* Seen from behind and above: tilted enough to look 3D (the far end is 81% as wide as the
          near one), back enough for the whole field to fit a 5:7 view. */}
      <Canvas camera={{ position: [0, -6, 19], fov: 45 }} dpr={[1, 2]} frameloop={phase === 'playing' ? 'always' : 'demand'}>
        <Scene game={game} playing={phase === 'playing'} level={hud.level} keys={keys} autoFire={settings.autoFire} sound={sound} onChange={onChange} />
        {Hitboxes && <Hitboxes game={game} />}
      </Canvas>
      <Hud
        t={t}
        phase={phase}
        panel={panels.panel}
        settings={settings}
        hud={hud}
        best={best}
        expanded={screen.expanded}
        actions={actions}
        panelButtonRef={panels.buttonRef}
      />
      {DebugTools && <DebugTools game={game} cheatsRef={cheats} open={panels.panel === 'debug'} onClose={panels.close} />}
    </div>
  );
}
