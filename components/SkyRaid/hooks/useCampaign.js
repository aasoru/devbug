'use client';

import { useRef } from 'react';

import { bank, buy, creditsFor, planeFor, repairCost, spend } from '../progress';

// What the games and the hangar do to the player's progress: a game's score banked as credits,
// upgrades bought, the plane repaired. `gameRef` is the game's ref; `setHud` updates what the HUD
// shows when the hangar changes the plane (the scene isn't drawing then, so it can't report it);
// `changeProgress` is useProgress's.
export function useCampaign(gameRef, setHud, changeProgress) {
  const banked = useRef(0); // the part of this game's score already turned into credits

  // A new game: none of its score is banked yet.
  const newGame = () => {
    banked.current = 0;
  };

  // Turns the score made since the last time into credits, and records the level reached.
  // Returns the credits banked.
  const bankScore = (score, reached) => {
    const credits = creditsFor(score) - creditsFor(banked.current);
    banked.current = score;
    changeProgress((p) => bank(p, credits, reached));
    return credits;
  };

  // Buys the next step of `item` and refits the plane at once. Between levels, more armor is room
  // to repair into and the shield comes with the next level; before a game (`beforeGame`), the plane
  // is as good as new. Returns the new progress, or null if it couldn't be bought.
  const buyUpgrade = (item, beforeGame) => {
    const next = changeProgress((p) => buy(p, item));
    if (!next) return null;
    const g = gameRef.current;
    g.plane = planeFor(next.upgrades);
    if (beforeGame) {
      g.health = g.plane.maxHealth;
      g.power.shield = g.plane.shieldEachLevel;
    }
    setHud((h) => ({ ...h, health: g.health, maxHealth: g.plane.maxHealth, powers: { ...h.powers, shield: g.power.shield } }));
    return next;
  };

  // Mends the plane to full, for credits. Returns whether it could be paid for.
  const repair = () => {
    const g = gameRef.current;
    if (!changeProgress((p) => spend(p, repairCost(g.health, g.plane.maxHealth)))) return false;
    g.health = g.plane.maxHealth;
    setHud((h) => ({ ...h, health: g.health }));
    return true;
  };

  return { newGame, bankScore, buy: buyUpgrade, repair };
}
