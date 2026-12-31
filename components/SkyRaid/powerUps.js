// Sky Raid's power-ups, without React or 3D: what a downed enemy may drop, what each power-up
// does once picked up, and how they change the plane's gun. The engine moves the pickups and
// calls these; the scene draws them.
//   spread — two more shots from the guns, fanning out to the sides, for a while
//   rapid  — twice the rate of fire, for a while
//   shield — takes the next hit instead of health, whatever its damage, then goes (a second one
//            while it's up repairs instead: a pickup is never wasted)
//   repair — gives back some health (at full health, points instead)

export const POWER_UPS = {
  spread: { weight: 3, lasts: 10 },
  rapid: { weight: 3, lasts: 10 },
  shield: { weight: 2 },
  repair: { weight: 1 },
};
// The chance a downed enemy drops one: tougher enemies are better worth it; a boss always does.
export const DROP_CHANCE = { dart: 0.06, weaver: 0.1, diver: 0.12, heavy: 0.5, turret: 0.12, depot: 0.12, boss: 1 };
export const PICKUP = { radius: 0.4, fall: 1.5 }; // world units, units/s down the field
export const REPAIR = 30; // health it gives back
export const REPAIR_AT_FULL_POINTS = 1500; // worth a few enemies (enemies.js)
export const RAPID_RATE = 2; // times faster
export const SPREAD_SPEED = 3; // sideways speed of spread's side shots (units/s)
export const SHIELD_GRACE = 1; // s safe after the shield takes a hit, so the next shot doesn't land at once

// The plane's powers at the start: none.
export const noPowers = () => ({ spread: 0, rapid: 0, shield: false }); // s left, s left, on

function pickKind(random) {
  let total = 0;
  for (const { weight } of Object.values(POWER_UPS)) total += weight;
  let roll = random() * total;
  for (const [kind, { weight }] of Object.entries(POWER_UPS)) {
    roll -= weight;
    if (roll < 0) return kind;
  }
  return 'spread'; // only if random() returned exactly 1
}

// What an enemy of `type` downed at x, y leaves behind: a pickup, or null.
export function maybeDrop(type, x, y, random) {
  if (random() >= DROP_CHANCE[type]) return null;
  return { x, y, kind: pickKind(random), age: 0 };
}

// Gives the game the power-up `kind`. Timed ones start over (they don't add up). A shield picked
// up while one is already up works as a repair, and says so (its event is a repair's).
export function collect(game, picked) {
  const kind = picked === 'shield' && game.power.shield ? 'repair' : picked;
  const { lasts } = POWER_UPS[kind];
  if (lasts) game.power[kind] = lasts;
  else if (kind === 'shield') game.power.shield = true;
  else if (game.health < game.plane.maxHealth) game.health = Math.min(game.plane.maxHealth, game.health + REPAIR);
  else game.score += REPAIR_AT_FULL_POINTS;
  game.events.push({ type: 'power', kind });
}

export function wearOff(power, dt) {
  power.spread = Math.max(0, power.spread - dt);
  power.rapid = Math.max(0, power.rapid - dt);
}

export const shotInterval = (power, every) => (power.rapid > 0 ? every / RAPID_RATE : every);

// The shots one trigger pull fires, each { side, vx }: which of the plane's two guns (-1 left,
// 1 right) and its sideways speed. Both guns always fire straight ahead; spread adds a shot from
// each, out to its own side.
const TWIN = [{ side: -1, vx: 0 }, { side: 1, vx: 0 }];
const SPREAD = [...TWIN, { side: -1, vx: -SPREAD_SPEED }, { side: 1, vx: SPREAD_SPEED }];
export const volley = (power) => (power.spread > 0 ? SPREAD : TWIN);
