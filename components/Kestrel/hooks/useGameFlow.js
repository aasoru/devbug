'use client';

import { useRef, useState } from 'react';

import { createGame } from '../engine';
import { debrief, newPilot } from '../pilot';
import { read } from '../readings';

const NO_ORDERS = { select: 0, bomb: false };

// A mission from the hangar and back: the game's state (in a ref: it changes 60 times a second), the
// screen (phase: menu, hangar, playing, paused, debrief — the mission's done —, over — shot down) and
// what the HUD shows (readings.js), which only changes now and then. The pilot only changes when
// a mission is completed: aborted or shot down, it's as if it had never taken off.
//   frameRef — the game's frame, which takes the focus as the screen changes, so its keys work
//   pilot, changePilot — usePilot's; sound — useSoundEffects'
// Returns the game's ref, takeOrders() (what the player has asked for since it was last called:
// the scene passes it on to the game), phase, hud and the moves between screens.
export function useGameFlow({ frameRef, pilot, changePilot, sound }) {
  const [phase, setPhase] = useState('menu');
  const [firstGame] = useState(() => createGame(1, pilot)); // behind the menu; made once, not on every render
  const game = useRef(firstGame);
  const [hud, setHud] = useState(() => read(firstGame));
  const orders = useRef(NO_ORDERS);

  const go = (next) => {
    setPhase(next);
    frameRef.current?.focus();
  };
  const prepare = (flyer = pilot) => {
    game.current = createGame(Date.now(), flyer);
    orders.current = NO_ORDERS;
    setHud(read(game.current));
  };
  const play = () => {
    go('playing');
    sound.unlock(); // a click or key press: the browser lets the game make sound from now on
  };
  const order = (change) => {
    if (phase !== 'playing') return;
    orders.current = { ...orders.current, ...change };
    frameRef.current?.focus(); // back from the HUD's button, or Space would press it again instead of firing
  };

  return {
    game,
    takeOrders: () => {
      const given = orders.current;
      orders.current = NO_ORDERS;
      return given;
    },
    phase,
    hud,
    enterHangar: () => go('hangar'),
    toMenu: () => {
      prepare();
      go('menu');
    },
    takeOff: () => {
      prepare();
      play();
    },
    resume: play,
    pause: () => go('paused'),
    // For what happens to the game from outside: the tab hidden, full screen left.
    pauseIfPlaying: () => setPhase((p) => (p === 'playing' ? 'paused' : p)),
    nextWeapon: () => order({ select: 1 }),
    previousWeapon: () => order({ select: -1 }),
    bomb: () => order({ bomb: true }),
    startOver: () => prepare(changePilot(newPilot)),
    // What the scene reports when it changes: shown on the HUD; the end moves the game on.
    onChange: (readings) => {
      setHud(readings);
      if (!readings.over) return;
      if (readings.won) changePilot((p) => debrief(p, game.current));
      setPhase(readings.won ? 'debrief' : 'over');
    },
  };
}
