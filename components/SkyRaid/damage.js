// Sky Raid's damage, without React or 3D: the plane has a health bar instead of lives, and each
// kind of attack takes its own share of it. The shield (powerUps.js) takes one whole hit instead,
// whatever its damage, and goes. The table grows as new weapons come in.

export const MAX_HEALTH = 100;

export const DAMAGE = {
  shot: 10, // a plain shot: most enemies' and the bosses' light ones
  missile: 20, // a heavy's aimed shot, the bosses' missiles
  laser: 30, // a boss's beam: it gives a warning first
  ram: 25, // flying into an enemy (which takes RAM_HITS too)
  bossRam: 35, // flying into a boss (which takes RAM_HITS too, unless its shield turns it away)
};

// What a ram does to what the plane flies into, enemy or boss: as much as this many shots. Enough
// to down a small enemy, not a heavy; on a boss it shows, but never pays for the plane's damage.
export const RAM_HITS = 4;

// The damage of whatever hits the plane at once (a shot's kind, a ram…): the worst one counts,
// not the sum, so landing in a crowd isn't a sudden end.
export const worst = (...kinds) => Math.max(0, ...kinds.filter(Boolean).map((kind) => DAMAGE[kind]));

// A hit of `damage` on the game: with the shield up, the shield takes it all and goes; otherwise
// it comes off health (never below 0). Returns whether the shield took it.
export function absorb(game, damage) {
  if (game.power.shield) {
    game.power.shield = false;
    return true;
  }
  game.health = Math.max(0, game.health - damage);
  return false;
}
