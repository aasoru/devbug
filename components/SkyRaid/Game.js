'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Canvas } from '@react-three/fiber';
import { twMerge } from 'tailwind-merge';

import { useFullscreen } from '@/hooks/useFullscreen';
import { createGame, nextLevel } from './engine';
import { noPowers } from './powerUps';
import { planeFor } from './progress';
import { Hud } from './Hud';
import { translator } from './i18n';
import { keyAction } from './keys';
import { Scene } from './Scene';
import { useBestScore } from './hooks/useBestScore';
import { useCampaign } from './hooks/useCampaign';
import { FRAMINGS } from './hooks/useFieldCamera';
import { useKeyboardControls } from './hooks/useKeyboardControls';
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

// Behind the start menu, a fresh game at the level a game would start at, with the plane the
// hangar's upgrades make: the HUD and the sky show that level, and the scene's reports agree with
// them. cheats: the debug settings, if any (a fixed seed plays the same game every time).
const fresh = (level, plane, cheats = null) => createGame(cheats?.seed ?? Date.now(), { level, plane, cheats });
const newHud = (level, plane) => ({
  score: 0, health: plane.maxHealth, maxHealth: plane.maxHealth, powers: { ...noPowers(), shield: plane.shieldEachLevel }, seconds: 0, level,
  stage: 'wave', stageSeconds: 0, boss: { hp: 0, max: 0, kind: null }, won: false,
});

// On the page the frame is as big as fits below the page's title (about 15rem down) without
// scrolling, so the plane at the bottom is always in sight: bigger on a tall screen, smaller on a
// short one, never less than 20rem (a phone held sideways) nor wider than the page. No standard
// class sizes by the screen's height like that, hence the arbitrary width.
const FRAME = {
  page: 'relative mx-auto aspect-5/7 w-[min(100%,max(20rem,calc((100dvh_-_15rem)*5/7)))] touch-none select-none overflow-hidden rounded-md border bg-slate-950 outline-hidden ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
  fullscreen: 'rounded-none border-0', // the browser already stretches it over the screen
  overlay: 'fixed inset-0 z-50 h-dvh w-full aspect-auto rounded-none border-0', // no Fullscreen API (iPhone)
};

// The game: its state (in a ref — it changes 60 times a second), the phase (menu, playing,
// paused, cleared — a level's boss down, waiting to go on —, over), the panel open over the menus
// (settings, hangar, debug), what the HUD shows (score, health, level, boss…), which only changes
// now and then, and the player's progress (credits, upgrades, levels reached), banked as a level
// is cleared and when a game ends. It pauses on its own when the tab goes to the background or
// full screen ends.
export default function Game() {
  const container = useRef(null);
  const [phase, setPhase] = useState('menu');
  const panels = usePanel();
  const [settings, updateSettings] = useSettings();
  const [progress, changeProgress] = useProgress();
  const plane = planeFor(progress.upgrades);
  const startLevel = Math.min(settings.startLevel, progress.reached); // only levels reached
  const [firstGame] = useState(() => fresh(startLevel, plane)); // made once, not on every render
  const game = useRef(firstGame);
  const [hud, setHud] = useState(() => newHud(startLevel, plane));
  const campaign = useCampaign(game, setHud, changeProgress);
  const cheats = useRef(null); // the debug settings (development only; debug/useCheats.js)
  const [earned, setEarned] = useState(0); // credits the last cleared level brought in
  const [best, recordBest] = useBestScore();
  const sound = useSoundEffects(settings.sound);
  const t = translator(settings.language);

  // Leaving full screen pauses: in the browser's full screen Esc only ends it (the page never
  // sees that key), and whoever leaves it mid-game probably wants a break.
  const screen = useFullscreen(container, undefined, () => setPhase((p) => (p === 'playing' ? 'paused' : p)));
  const wide = useWideFrame(container);

  const play = () => {
    setPhase('playing');
    container.current?.focus();
    sound.unlock(); // a click or key press: the browser lets the game make sound from now on
  };
  // A new game at `level` (or an empty field behind the start menu), with the plane as upgraded.
  const reset = (level = startLevel) => {
    game.current = fresh(level, plane, cheats.current);
    campaign.newGame();
    setHud(newHud(level, plane));
  };
  const start = () => {
    reset();
    play();
  };
  const quit = () => {
    if (phase === 'playing' || phase === 'paused') campaign.bankScore(game.current.score); // nothing earned is lost
    reset();
    setPhase('menu');
    container.current?.focus();
  };
  const changeSettings = (change) => {
    updateSettings(change);
    if (change.sound) sound.unlock();
    if (change.startLevel && phase === 'menu') reset(change.startLevel);
  };
  const goOn = () => {
    nextLevel(game.current);
    play();
  };
  const toggleSound = () => changeSettings({ sound: !settings.sound });

  const onKey = {
    start,
    resume: play,
    pause: () => setPhase('paused'),
    nextLevel: goOn,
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

  const onChange = ({ over, cleared, ...shown }) => {
    setHud(shown);
    if (cleared) {
      const next = shown.level + 1;
      if (next > progress.reached) updateSettings({ startLevel: next }); // the next game starts where this one got to
      setEarned(campaign.bankScore(shown.score, next));
      setPhase('cleared');
    }
    if (over) {
      setPhase('over');
      recordBest(shown.score);
      campaign.bankScore(shown.score);
    }
  };

  const actions = {
    start,
    resume: play,
    quit,
    nextLevel: goOn,
    openSettings: () => panels.open('settings'),
    openHangar: () => panels.open('hangar'),
    buy: (item) => Boolean(campaign.buy(item, phase === 'menu')),
    repair: campaign.repair,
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
      {/* The camera's framing follows the frame's shape (useFieldCamera); it starts as a tall one. */}
      <Canvas camera={{ position: FRAMINGS.tall.position, fov: 45 }} dpr={[1, 2]} frameloop={phase === 'playing' ? 'always' : 'demand'}>
        <Scene game={game} playing={phase === 'playing'} level={hud.level} wide={wide} keys={keys} autoFire={settings.autoFire} sound={sound} onChange={onChange} />
        {Hitboxes && <Hitboxes game={game} />}
      </Canvas>
      <Hud
        t={t}
        phase={phase}
        panel={panels.panel}
        settings={settings}
        progress={progress}
        earned={earned}
        startLevel={startLevel}
        hud={hud}
        best={best}
        expanded={screen.expanded}
        wide={wide}
        actions={actions}
        panelButtonRef={panels.buttonRef}
      />
      {DebugTools && (
        <DebugTools game={game} cheatsRef={cheats} changeProgress={changeProgress} open={panels.panel === 'debug'} onClose={panels.close} />
      )}
    </div>
  );
}
