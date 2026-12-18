'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { twMerge } from 'tailwind-merge';

import { useFullscreen } from '@/hooks/useFullscreen';
import { createGame, RULES } from './engine';
import { noPowers } from './powerUps';
import { Hud } from './Hud';
import { translator } from './i18n';
import { keyAction } from './keys';
import { Scene } from './Scene';
import { useBestScore } from './hooks/useBestScore';
import { useKeyboardControls } from './hooks/useKeyboardControls';
import { useSettings } from './hooks/useSettings';
import { useSoundEffects } from './hooks/useSoundEffects';

// Behind the start menu, a fresh game at the level a game would start at: the HUD and the sky
// show that level, and the scene's reports agree with them.
const fresh = (level) => createGame(Date.now(), { level });
const newHud = (level) => ({ score: 0, lives: RULES.lives, powers: noPowers(), seconds: 0, level });

const FRAME = {
  page: 'relative mx-auto aspect-5/7 w-full max-w-md touch-none select-none overflow-hidden rounded-md border bg-slate-950 outline-hidden ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
  fullscreen: 'rounded-none border-0', // the browser already stretches it over the screen
  overlay: 'fixed inset-0 z-50 h-dvh max-w-none aspect-auto rounded-none border-0', // no Fullscreen API (iPhone)
};

// The game: its state (in a ref — it changes 60 times a second), the phase (menu, playing,
// paused, over), the settings panel, and the score / lives shown, which only change on a hit. It
// pauses on its own when the tab goes to the background or full screen ends.
export default function Game() {
  const container = useRef(null);
  const [phase, setPhase] = useState('menu');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, updateSettings] = useSettings();
  const [firstGame] = useState(() => fresh(settings.startLevel)); // made once, not on every render
  const game = useRef(firstGame);
  const [hud, setHud] = useState(() => newHud(settings.startLevel));
  const [best, recordBest] = useBestScore();
  const sound = useSoundEffects(settings.sound);
  const t = translator(settings.language);

  // Leaving full screen pauses: in the browser's full screen Esc only ends it (the page never
  // sees that key), and whoever leaves it mid-game probably wants a break.
  const screen = useFullscreen(container, undefined, () => setPhase((p) => (p === 'playing' ? 'paused' : p)));

  // Closing the settings puts focus back on the Settings button that opened them.
  const returnFocus = useRef(false);
  const settingsRef = (button) => {
    if (button && returnFocus.current) {
      returnFocus.current = false;
      button.focus();
    }
  };

  const play = () => {
    setPhase('playing');
    container.current?.focus();
    sound.unlock(); // a click or key press: the browser lets the game make sound from now on
  };
  const start = () => {
    game.current = fresh(settings.startLevel);
    setHud(newHud(settings.startLevel));
    play();
  };
  const quit = () => {
    game.current = fresh(settings.startLevel); // an empty field behind the start menu
    setHud(newHud(settings.startLevel));
    setPhase('menu');
    container.current?.focus();
  };
  const changeSettings = (change) => {
    updateSettings(change);
    if (change.sound) sound.unlock();
    if (change.startLevel && phase === 'menu') {
      game.current = fresh(change.startLevel);
      setHud(newHud(change.startLevel));
    }
  };
  const closeSettings = () => {
    returnFocus.current = true;
    setSettingsOpen(false);
  };
  const toggleSound = () => changeSettings({ sound: !settings.sound });
  const toggleFullscreen = () => {
    screen.toggle();
    container.current?.focus(); // the keys keep working, and Enter / Space don't press the button again
  };

  const onKey = {
    start,
    resume: play,
    pause: () => setPhase('paused'),
    closeSettings,
    toggleAutoFire: () => changeSettings({ autoFire: !settings.autoFire }),
    toggleSound,
  };
  const keys = useKeyboardControls(container, (key) => {
    const action = keyAction(key, { phase, settingsOpen });
    onKey[action]?.();
    return Boolean(action);
  });

  const hide = useEffectEvent(() => { if (phase === 'playing') setPhase('paused'); });
  useEffect(() => {
    const onVisibility = () => { if (document.hidden) hide(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const onChange = ({ score, lives, over, powers, seconds, level }) => {
    setHud({ score, lives, powers, seconds, level });
    if (over) {
      setPhase('over');
      recordBest(score);
    }
  };

  const actions = {
    start,
    resume: play,
    quit,
    openSettings: () => setSettingsOpen(true),
    closeSettings,
    changeSettings,
    toggleSound,
    toggleFullscreen,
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
      </Canvas>
      <Hud
        t={t}
        phase={phase}
        settingsOpen={settingsOpen}
        settings={settings}
        score={hud.score}
        lives={hud.lives}
        powers={hud.powers}
        seconds={hud.seconds}
        level={hud.level}
        best={best}
        expanded={screen.expanded}
        actions={actions}
        settingsRef={settingsRef}
      />
    </div>
  );
}
