'use client';

import { useEffect, useState } from 'react';
import { twMerge } from 'tailwind-merge';

import { snapshot } from './cheats';

const EVERY = 500; // ms between updates: enough to read, no load on the game

// Where the stats go, clear of the readouts (Readouts.js): in a tall frame top left, under the
// score (the powers take the bottom left); in a wide one at the foot of the left column (score,
// level and powers take its top).
const PLACE = { tall: 'left-2 top-20', wide: 'bottom-2 left-2' };

// Debug: frames per second (the page's, from requestAnimationFrame), how many of everything there
// is, and the game's state. Read from the game on a timer, not every frame: it must not slow down
// what it measures.
export function DebugStats({ game, wide }) {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let frames = 0;
    let frame = requestAnimationFrame(function count() {
      frames += 1;
      frame = requestAnimationFrame(count);
    });
    let since = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      setStats({ fps: Math.round((frames * 1000) / (now - since)), ...snapshot(game.current) });
      frames = 0;
      since = now;
    }, EVERY);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer);
    };
  }, [game]);

  if (!stats) return null;
  return (
    <pre data-testid="sky-raid-debug-stats" className={twMerge('pointer-events-none absolute rounded bg-black/60 px-2 py-1 font-mono text-xs leading-tight text-lime-300', wide ? PLACE.wide : PLACE.tall)}>
      {[
        `fps ${stats.fps}`,
        `level ${stats.level} · ${stats.stage} ${stats.stageTime.toFixed(1)} s`,
        `ships sent ${stats.sent}`,
        `boss ${stats.boss}`,
        `health ${stats.health}${stats.shield ? ' +shield' : ''}`,
        `enemies ${stats.enemies} · pickups ${stats.pickups}`,
        `shots ${stats.shots} · theirs ${stats.enemyShots}`,
        `blasts ${stats.blasts}`,
        `seed ${stats.seed}`,
      ].join('\n')}
    </pre>
  );
}
