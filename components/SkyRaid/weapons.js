// Sky Raid's weapons, without React or 3D: what the plane's two guns fire. One is fitted at a
// time, chosen in the hangar (progress.js keeps which ones are owned). Each is good at something
// and pays for it, so none makes the others pointless; upgrades and power-ups work on them all.
//   twin   — two shots straight ahead: the most punch, for whoever lines them up
//   homing — the same shots, but they turn toward the nearest enemy ahead: free to dodge while
//            they hit, at a slower rate, so tough ships and bosses take longer
//   piercing — a bolt from each gun that hits three times as hard (one downs a dart) and goes on
//            through every ship in its way (not through a boss), but much more slowly: made for
//            ships in line, and a miss costs
//   missiles — slow to reload and slow to fly, but where one strikes it bursts, and every ship
//            around is hit as hard: made for ships close together, poor against a boss

import { HALF_H, HALF_W } from '@/components/shooter/field';
import { steer } from '@/components/shooter/steering';
import { onTheGround } from './enemies';

// price in credits (0: every plane has it); rate: how often it fires, next to the twin guns;
// speed: how fast its shots fly, next to theirs; hits: the toughness each of its shots takes off
// what it strikes; pierces: whether they go on through a ship; blast: what a shot that bursts
// takes off every other ship within `radius` (world units, to the ship's edge).
export const WEAPONS = {
  twin: { price: 0, rate: 1, speed: 1, hits: 1, pierces: false, blast: null },
  homing: { price: 800, rate: 0.6, speed: 1, hits: 1, pierces: false, blast: null },
  piercing: { price: 1200, rate: 0.3, speed: 1, hits: 3, pierces: true, blast: null },
  missiles: { price: 1500, rate: 0.25, speed: 0.7, hits: 3, pierces: false, blast: { radius: 1.6, hits: 3 } },
};
export const FIRST_WEAPON = 'twin';

// rad/s. At a shot's speed, a curve about 2.7 units wide: it follows a swinging weaver, but one
// right beside the plane gets away.
const TURN = 6;

const target = { x: 0, y: 0 }; // what a shot is after, worked out each step

// The nearest thing ahead of a homing shot, written into `target`; whether there is any. Never
// anything it has already flown past, or it would circle for ever, nor anything still off the
// field. A boss's standing turrets come before the boss: they shield it (boss.js). What's on the
// ground comes last, when nothing flying is ahead: ships are the danger.
function aim(shot, { enemies, boss }) {
  let nearest = Infinity;
  const consider = (x, y) => {
    if (y <= shot.y || y >= HALF_H || Math.abs(x) >= HALF_W) return;
    const distance = Math.hypot(x - shot.x, y - shot.y);
    if (distance >= nearest) return;
    nearest = distance;
    target.x = x;
    target.y = y;
  };
  for (const enemy of enemies) if (!enemy.down && !onTheGround(enemy)) consider(enemy.x, enemy.y);
  if (boss) {
    let turrets = false;
    for (const { dx, dy, hp } of boss.turrets) {
      if (hp <= 0) continue;
      turrets = true;
      consider(boss.x + dx, boss.y + dy);
    }
    if (!turrets) consider(boss.x, boss.y);
  }
  if (nearest === Infinity) for (const enemy of enemies) if (!enemy.down) consider(enemy.x, enemy.y);
  return nearest < Infinity;
}

// Moves a homing shot by dt, turning toward its target; with none, it flies on as it was.
export function homeIn(shot, game, dt) {
  if (aim(shot, game)) steer(shot, target, TURN * dt);
  shot.x += shot.vx * dt;
  shot.y += shot.vy * dt;
}
