'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';

import { createGame, RULES } from './engine';
import { Hud } from './Hud';
import { Scene } from './Scene';
import { useKeyboardAxes } from './hooks/useKeyboardAxes';

const PAUSE_KEYS = ['p', 'P', 'Escape'];
const START_KEYS = ['Enter', ' '];

// The game: its state (in a ref — it changes 60 times a second), the phase (ready, playing,
// paused, over) and the score / lives shown, which only change on a hit. It pauses on its own
// when the tab goes to the background.
export default function Game() {
  const container = useRef(null);
  const game = useRef(createGame());
  const [phase, setPhase] = useState('ready');
  const [hud, setHud] = useState({ score: 0, lives: RULES.lives });
  const [best, setBest] = useState(0);

  const start = () => {
    game.current = createGame();
    setHud({ score: 0, lives: RULES.lives });
    setPhase('playing');
    container.current?.focus();
  };
  const resume = () => {
    setPhase('playing');
    container.current?.focus();
  };

  const axes = useKeyboardAxes(container, (key) => {
    if (START_KEYS.includes(key) && phase !== 'playing') {
      if (phase === 'paused') resume();
      else start();
      return true;
    }
    if (PAUSE_KEYS.includes(key) && phase === 'playing') {
      setPhase('paused');
      return true;
    }
    if (PAUSE_KEYS.includes(key) && phase === 'paused' && key !== 'Escape') {
      resume();
      return true;
    }
    return false;
  });

  const hide = useEffectEvent(() => { if (phase === 'playing') setPhase('paused'); });
  useEffect(() => {
    const onVisibility = () => { if (document.hidden) hide(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const onChange = ({ score, lives, over }) => {
    setHud({ score, lives });
    if (over) {
      setPhase('over');
      setBest((b) => Math.max(b, score));
    }
  };

  return (
    <div
      ref={container}
      tabIndex={0}
      role="application"
      aria-label="Sky Raid. Arrows or WASD to fly, P to pause."
      className="relative mx-auto aspect-5/7 w-full max-w-md touch-none select-none overflow-hidden rounded-md border bg-slate-950 outline-hidden ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      {/* Seen from behind and above: tilted enough to look 3D (the far end is 81% as wide as the
          near one), back enough for the whole field to fit a 5:7 view. */}
      <Canvas camera={{ position: [0, -6, 19], fov: 45 }} dpr={[1, 2]} frameloop={phase === 'playing' ? 'always' : 'demand'}>
        <Scene game={game} playing={phase === 'playing'} axes={axes} onChange={onChange} />
      </Canvas>
      <Hud phase={phase} score={hud.score} lives={hud.lives} best={best} onStart={start} onResume={resume} />
    </div>
  );
}
