// What Kestrel's HUD shows, read from the game, without React: plain values that only change now
// and then, so React only works when one does (Scene.js compares them every frame).

import { boss } from './engine';
import { ENEMIES } from './enemies';
import { FULL } from './shield';

const NOTICE_FOR = 3; // s a notice stays up

function notice({ stage, time, bossAt, lost }) {
  if (stage === 'won') return 'won';
  if (lost && time - lost.at < NOTICE_FOR) return 'weaponLost';
  return stage === 'boss' && time - bossAt < NOTICE_FOR ? 'boss' : null;
}

// Fills `out` (reused every frame) with the game's readings.
export function read(game, out = {}) {
  out.earned = game.earned;
  out.seconds = Math.floor(game.time);
  out.energy = Math.ceil(game.energy);
  out.extra = Math.ceil(game.extra);
  out.bombs = game.bombs;
  out.selected = game.selected;
  out.arms = game.weapons.length; // how many weapons are left
  out.bossLife = Math.ceil(((boss(game)?.hp ?? 0) / ENEMIES.boss.hp) * 100); // %
  out.notice = notice(game);
  out.lost = game.lost?.weapon ?? null;
  out.over = game.over;
  out.won = game.won;
  return out;
}

export const same = (a, b) => Object.keys(a).every((key) => a[key] === b[key]);

// The extra shields, for the row of small bars under the plane's own: how full each is, in %.
export const extraBars = (extra) => Array.from({ length: Math.ceil(extra / FULL) }, (_, i) => Math.min(FULL, extra - i * FULL));
