'use client';

import { useRef, useState } from 'react';

import { createGame, nextLevel } from '../engine';
import { noPowers } from '../powerUps';
import { planeFor } from '../progress';
import { useCampaign } from './useCampaign';

// Behind the start menu, a fresh game at the level a game would start at, with the plane the
// hangar's upgrades make: the HUD and the sky show that level, and the scene's reports agree with
// them. cheats: the debug settings, if any (a fixed seed plays the same game every time).
const fresh = (level, difficulty, plane, cheats = null) => createGame(cheats?.seed ?? Date.now(), { level, difficulty, plane, cheats });
const newHud = (level, plane) => ({
  score: 0, health: plane.maxHealth, maxHealth: plane.maxHealth, powers: { ...noPowers(), shield: plane.shieldEachLevel }, seconds: 0, level,
  stage: 'wave', stageSeconds: 0, boss: { hp: 0, max: 0, kind: null }, won: false,
});

// A game from the start menu to its end: its state (in a ref — it changes 60 times a second), the
// phase (menu, playing, paused, cleared — a level's boss down, waiting to go on —, over), what the
// HUD shows (score, health, level, boss…), which only changes now and then, and the moves between
// them. The player's progress (credits, upgrades, levels reached) is banked as a level is cleared
// and when a game ends, so nothing earned is lost.
//   frameRef   — the game's frame, which takes the focus as play starts
//   settings, updateSettings — useSettings'
//   progress, changeProgress — useProgress'
//   sound — useSoundEffects'; recordBest — useBestScore's
// Returns the game's ref, the debug's cheats ref, phase, hud, earned (credits the last cleared
// level brought in), startLevel, the moves (start, resume, pause, pauseIfPlaying, quit,
// nextLevel), changeSettings (the settings' change, and what it means for the game), buy, fitWeapon
// and repair (the hangar's), and onChange (for the scene's reports).
export function useGameFlow({ frameRef, settings, updateSettings, progress, changeProgress, sound, recordBest }) {
  const [phase, setPhase] = useState('menu');
  const plane = planeFor(progress);
  const startLevel = Math.min(settings.startLevel, progress.reached); // only levels reached
  const [firstGame] = useState(() => fresh(startLevel, settings.difficulty, plane)); // made once, not on every render
  const game = useRef(firstGame);
  const [hud, setHud] = useState(() => newHud(startLevel, plane));
  const campaign = useCampaign(game, setHud, changeProgress);
  const cheats = useRef(null); // the debug settings (development only; debug/useCheats.js)
  const [earned, setEarned] = useState(0);

  const resume = () => {
    setPhase('playing');
    frameRef.current?.focus();
    sound.unlock(); // a click or key press: the browser lets the game make sound from now on
  };
  // A new game at `level` in `difficulty` (or an empty field behind the start menu), with the
  // plane as upgraded.
  const reset = ({ level = startLevel, difficulty = settings.difficulty } = {}) => {
    game.current = fresh(level, difficulty, plane, cheats.current);
    campaign.newGame();
    setHud(newHud(level, plane));
  };
  const start = () => {
    reset();
    resume();
  };
  const quit = () => {
    if (phase === 'playing' || phase === 'paused') campaign.bankScore(game.current.score); // nothing earned is lost
    reset();
    setPhase('menu');
    frameRef.current?.focus();
  };
  const changeSettings = (change) => {
    updateSettings(change);
    if (change.sound) sound.unlock();
    // The start screen's pickers: the game waiting behind it is made again with the change.
    if ((change.startLevel || change.difficulty) && phase === 'menu') reset({ level: change.startLevel, difficulty: change.difficulty });
  };
  const goOn = () => {
    nextLevel(game.current);
    resume();
  };

  // What the scene reports when it changes: shown on the HUD; a cleared level or the end move
  // the game on.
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
      recordBest(shown.score, game.current.difficulty);
      campaign.bankScore(shown.score);
    }
  };

  return {
    game,
    cheats,
    phase,
    hud,
    earned,
    startLevel,
    start,
    resume,
    pause: () => setPhase('paused'),
    // For what happens to the game from outside: the tab hidden, full screen left.
    pauseIfPlaying: () => setPhase((p) => (p === 'playing' ? 'paused' : p)),
    quit,
    nextLevel: goOn,
    changeSettings,
    buy: (item) => campaign.buy(item, phase === 'menu'),
    fitWeapon: (weapon) => campaign.fitWeapon(weapon, phase === 'menu'),
    repair: campaign.repair,
    onChange,
  };
}
