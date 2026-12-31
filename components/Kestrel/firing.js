// Everything the plane fires in Kestrel, without React or 3D: its weapons (weapons.js), each at
// its own pace, the ray and the bombs, and what they hit. All of it changes the game (engine.js) in place.

import { touching } from '@/components/shooter/bodies';
import { HALF_H } from '@/components/shooter/field';
import { blowUp, hurtEnemy, onField } from './damage';
import { ENEMIES } from './enemies';
import { FULL, REGEN } from './shield';
import { BUILT_IN, canHit, WEAPONS } from './weapons';

export const PLAYER = { radius: 0.4, y: -5 };
export const SHOT_RADIUS = 0.12;
export const BOMB = { damage: 50, every: 3 }; // to everything in sight; s between two

// The nearest thing `weapon` can hit, anywhere on the field, or null.
function nearest(game, weapon) {
  let found = null;
  let closest = Infinity;
  for (const enemy of game.enemies) {
    if (enemy.down || !onField(enemy) || !canHit(weapon, ENEMIES[enemy.type].surface)) continue;
    const distance = Math.hypot(enemy.x - game.player.x, enemy.y - game.player.y);
    if (distance >= closest) continue;
    closest = distance;
    found = enemy;
  }
  return found;
}

// One volley of `weapon`. Returns whether it fired (one that tracks waits for something to aim at).
function volley(game, weapon) {
  const { speed, from, tracks, beam } = WEAPONS[weapon];
  const { x, y } = game.player;
  if (beam) {
    game.beam = beam.lasts;
    return true;
  }
  let heading = Math.PI / 2;
  if (tracks) {
    const target = nearest(game, weapon);
    if (!target) return false;
    heading = Math.atan2(target.y - y, target.x - x);
  }
  for (const across of from) {
    game.shots.push({ x: x + across, y: y + (tracks ? 0 : PLAYER.radius), vx: Math.cos(heading) * speed, vy: Math.sin(heading) * speed, kind: weapon });
  }
  return true;
}

// Every weapon that's on, for a step of dt. Let go, they stay ready, and the shield comes back.
export function fire(game, firing, dt) {
  game.quiet = firing ? 0 : game.quiet + dt;
  if (game.quiet >= REGEN.after && game.energy < FULL) game.energy = Math.min(FULL, game.energy + REGEN.rate * dt);
  for (const weapon of Object.keys(WEAPONS)) {
    const on = weapon === BUILT_IN || (game.weapons.includes(weapon) && (WEAPONS[weapon].always || weapon === game.selected));
    game.cooling[weapon] -= dt;
    let fired = false;
    while (firing && on && game.cooling[weapon] <= 0) { // the fastest ones can fire more than once a step
      if (!volley(game, weapon)) break;
      fired = true;
      game.cooling[weapon] += WEAPONS[weapon].every;
    }
    if (game.cooling[weapon] < 0) game.cooling[weapon] = 0;
    if (fired) game.events.push({ type: 'fire', kind: weapon });
  }
}

// The ray, while it lasts: it burns whatever it can hit from the plane's nose up, all at once.
export function burn(game, dt) {
  if (game.beam <= 0) return;
  const { damage, beam } = WEAPONS.beam;
  const lit = Math.min(dt, game.beam);
  game.beam = Math.max(0, game.beam - dt);
  for (const enemy of game.enemies) {
    const { surface, radius } = ENEMIES[enemy.type];
    if (enemy.down || !canHit('beam', surface) || enemy.y < game.player.y || enemy.y > HALF_H) continue;
    if (Math.abs(enemy.x - game.player.x) < radius + beam.width / 2) hurtEnemy(game, enemy, damage * lit);
  }
}

// A bomb, if there's one ready: it hits everything on the field, on any surface, and wipes out
// the enemies' shots.
export function dropBomb(game) {
  if (game.bombs === 0 || game.bombIn > 0) return;
  game.bombs -= 1;
  game.bombIn = BOMB.every;
  game.enemyShots.length = 0;
  blowUp(game, { x: 0, y: 0 }, 'bomb');
  for (const enemy of game.enemies) if (!enemy.down && onField(enemy)) hurtEnemy(game, enemy, BOMB.damage);
}

export function shootEnemies(game) {
  for (const enemy of game.enemies) {
    const { surface, radius } = ENEMIES[enemy.type];
    for (const shot of game.shots) {
      if (enemy.down) break;
      if (shot.spent || !canHit(shot.kind, surface) || !touching(shot, SHOT_RADIUS, enemy, radius)) continue;
      shot.spent = true;
      hurtEnemy(game, enemy, WEAPONS[shot.kind].damage);
    }
  }
}
