// Sky Raid's boss weapons, without React or 3D: the attack patterns every boss is built from
// (bossDesigns.js). A gun is one pattern with its own timer: every `every` seconds (the first
// time after `first`) it starts, and some keep going for a while after that. A boss fires all of
// its guns at once, so patterns overlap. Each gun fires from the boss's mounts of the part it
// names (`from`: bossDesigns.js), so its shots come out of something that can be seen.
//   fan      — light shots spread down the field, from each of its mounts
//   missiles — one straight down from each mount
//   aimed    — light shots at the player in a quick burst, its mounts taking turns
//   spiral   — a turning spray of shots all round, for a while
//   launch   — a small enemy out of each mount (a bay)
//   beam     — a laser straight down from each mount: a thin warning line first, then the beam,
//              which slides with the boss
//   turrets  — its turrets (the fortress's) fire at the player, one after another, while they stand

import { ENEMY_SHOT_SPEED, enemyAt } from './enemies';

export const MISSILE_SPEED = 7; // a little faster than light shots: the ones to watch
const SPIRAL_SPEED = ENEMY_SHOT_SPEED * 0.75; // slower: a pattern to weave through, not a wall

// The mounts a gun fires from.
const muzzles = (boss, gun) => boss.mounts.filter((mount) => mount.part === gun.from);

function aimedShot(game, x, y, speed) {
  const { player } = game;
  const dx = player.x - x;
  const dy = player.y - y;
  const length = Math.hypot(dx, dy) || 1;
  game.enemyShots.push({ x, y, vx: (dx / length) * speed, vy: (dy / length) * speed, kind: 'shot' });
}

// What each pattern does when its timer runs out (start), and, for those that last, on every
// step while they do (step). Both are given the gun, the boss, the game and dt.
const PATTERNS = {
  fan: {
    start(gun, boss, game) {
      for (const { x, y } of muzzles(boss, gun)) {
        for (let i = 0; i < gun.shots; i++) {
          const angle = -gun.spread / 2 + (i * gun.spread) / (gun.shots - 1); // 0 is straight down
          game.enemyShots.push({
            x: boss.x + x, y: boss.y + y, vx: Math.sin(angle) * ENEMY_SHOT_SPEED, vy: -Math.cos(angle) * ENEMY_SHOT_SPEED, kind: 'shot',
          });
        }
      }
    },
  },
  missiles: {
    // Straight down, not at the player: the threat is the boss's slide carrying them across.
    start(gun, boss, game) {
      for (const { x, y } of muzzles(boss, gun)) game.enemyShots.push({ x: boss.x + x, y: boss.y + y, vx: 0, vy: -MISSILE_SPEED, kind: 'missile' });
    },
  },
  aimed: {
    start(gun) {
      gun.left = gun.burst;
      gun.next = 0;
    },
    step(gun, boss, game, dt) {
      gun.next -= dt;
      const from = muzzles(boss, gun);
      while (gun.left > 0 && gun.next <= 0) {
        const { x, y } = from[gun.nextMuzzle++ % from.length];
        aimedShot(game, boss.x + x, boss.y + y, ENEMY_SHOT_SPEED);
        gun.left -= 1;
        gun.next += gun.gap;
      }
    },
  },
  spiral: {
    start(gun) {
      gun.left = gun.lasts;
      gun.next = 0;
    },
    step(gun, boss, game, dt) {
      if (gun.left <= 0) return;
      gun.left -= dt;
      gun.next -= dt;
      const from = muzzles(boss, gun);
      while (gun.next <= 0) {
        for (const { x, y } of from) {
          for (let arm = 0; arm < gun.arms; arm++) {
            const angle = gun.angle + (arm * 2 * Math.PI) / gun.arms;
            game.enemyShots.push({ x: boss.x + x, y: boss.y + y, vx: Math.sin(angle) * SPIRAL_SPEED, vy: -Math.cos(angle) * SPIRAL_SPEED, kind: 'shot' });
          }
        }
        gun.angle += gun.turn;
        gun.next += gun.rate;
      }
    },
  },
  launch: {
    start(gun, boss, game) {
      muzzles(boss, gun).forEach(({ x, y }, i) => game.enemies.push(enemyAt(gun.types[i % gun.types.length], game.random, boss.x + x, boss.y + y)));
    },
  },
  beam: {
    start(gun, boss, game) {
      gun.phase = 'warn';
      gun.left = gun.warn;
      game.events.push({ type: 'charge' });
    },
    step(gun, boss, game, dt) {
      if (gun.phase) {
        gun.left -= dt;
        if (gun.left <= 0 && gun.phase === 'warn') {
          gun.phase = 'fire';
          gun.left += gun.lasts;
          game.events.push({ type: 'laser' });
        } else if (gun.left <= 0) {
          gun.phase = null;
        }
      }
      for (const beam of gun.beams) {
        beam.phase = gun.phase;
        beam.x = boss.x + beam.dx;
        beam.top = boss.y + beam.dy;
      }
    },
  },
  turrets: {
    start(gun, boss, game) {
      const standing = boss.turrets.filter((turret) => turret.hp > 0);
      if (!standing.length) return;
      const turret = standing[gun.nextMuzzle++ % standing.length];
      aimedShot(game, boss.x + turret.dx, boss.y + turret.dy, ENEMY_SHOT_SPEED);
    },
  },
};

// A gun's working state from its spec ({ type, from, every, first, …what its pattern needs }) on
// a boss with `mounts`. A beam gun has a beam for each of its mounts, kept on it (and listed on
// the boss) so the engine and the scene can read them. `nextMuzzle`: whose turn it is next, for
// the guns whose mounts (or turrets) take turns.
export function makeGun(spec, mounts) {
  const gun = { ...spec, in: spec.first ?? spec.every, left: 0, next: 0, angle: 0, phase: null, nextMuzzle: 0 };
  if (spec.type === 'beam') {
    gun.beams = mounts.filter((mount) => mount.part === spec.from).map(({ x, y }) => ({ dx: x, dy: y, x: 0, top: 0, width: spec.width, phase: null }));
  }
  return gun;
}

// How long one attack of a gun lasts: a beam's warning and fire, a spiral, a burst. 0 for the rest.
const attackLasts = ({ warn = 0, lasts = 0, burst = 0, gap = 0 }) => warn + lasts + burst * gap;

// s from one attack of a gun to the next, firing `often` times as often: the rest between them
// shrinks, never the attack (a laser would start again before it ended, and its warning is what
// makes it fair). Launched ships keep their own time: more of them would be more points and credits.
export function interval(gun, often) {
  if (gun.type === 'launch') return gun.every;
  const busy = Math.min(attackLasts(gun), gun.every);
  return busy + (gun.every - busy) / often;
}

// Counts down each of the boss's guns by dt, starts those that are due (`often` times as often as
// they're written) and keeps going those that last. Its shots go into game.enemyShots, launched ships into game.enemies, and what's worth
// a sound (a beam charging, firing) into game.events.
export function fireGuns(boss, game, dt, often = 1) {
  for (const gun of boss.guns) {
    const pattern = PATTERNS[gun.type];
    gun.in -= dt;
    if (gun.in <= 0) {
      gun.in += interval(gun, often);
      pattern.start(gun, boss, game);
    }
    pattern.step?.(gun, boss, game, dt);
  }
}

// A beam that's firing (not just warning) and touching something round (radius r) at o, if any.
// The beam runs from the boss's nose straight down, off the bottom of the field.
export const beamOn = (boss, o, r) => boss.beams.find((b) => b.phase === 'fire' && Math.abs(o.x - b.x) < b.width / 2 + r && o.y < b.top);
