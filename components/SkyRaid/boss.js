// Sky Raid's bosses, without React or 3D: the ship that closes each level. Whichever it is
// (bossDesigns.js), it comes down from the top and stays there, never lower, sliding from side to
// side and firing its guns (bossWeapons.js). The waves stop while it's there (only its own
// launched ships come), and the level only ends when it goes down.

import { BOSS_DESIGNS, BOSS_ORDER } from './bossDesigns';
import { fireGuns, makeGun } from './bossWeapons';

export const BOSS = {
  enterSpeed: 2.5, // units/s on its way down
  headroom: 0.95, // from the top of the field to the top of its hitbox once it's in place
  margin: 0.3, // from the sides at the ends of its slide
};
export const BOSS_FLASH = 0.08; // s it shows a hit (short: it's hit often)

export const bossKind = (level) => BOSS_ORDER[(level - 1) % BOSS_ORDER.length];
// How many times the order has come round by `level` (0 the first time): how tough its boss is.
export const bossLap = (level) => Math.floor((level - 1) / BOSS_ORDER.length);

// What the boss of `level` is like (of `kind`, if given: debug can bring any boss anywhere).
export function bossRules(level, kind = bossKind(level)) {
  return { kind, points: 3000 * level, ...BOSS_DESIGNS[kind].rules(bossLap(level)) };
}

// The boss of `level` (of `kind`, if given), just above the top of a field `halfH` high. Its
// mounts are its design's (where its guns fire from); its turret mounts get a life of their own,
// which its life counts too, so the HUD's bar empties as they go.
export function makeBoss(level, halfH, kind = bossKind(level)) {
  const { rx, ry, mounts } = BOSS_DESIGNS[kind];
  const turrets = mounts.filter((mount) => mount.part === 'turret');
  const { points, hp, turretHp = 0, sweep, guns } = bossRules(level, kind);
  const armed = guns.map((gun) => makeGun(gun, mounts));
  const life = hp + turretHp * turrets.length;
  return {
    kind,
    level,
    points,
    rx,
    ry,
    sweep,
    hoverY: halfH - BOSS.headroom - ry, // where it stays
    x: 0,
    y: halfH + ry + 0.5,
    vx: 0,
    hp: life,
    maxHp: life,
    entering: true,
    age: 0, // s since it stopped at the top
    flash: 0,
    mounts,
    turrets: turrets.map(({ x, y, r }) => ({ dx: x, dy: y, r, hp: turretHp, flash: 0, down: false })),
    guns: armed,
    beams: armed.flatMap((gun) => gun.beams ?? []),
  };
}

// Whether something round (radius r) at o touches the boss (its hitbox is an ellipse as wide
// and as tall as the model, so shots meet the wings too).
export const touchingBoss = (boss, o, r) => ((o.x - boss.x) / (boss.rx + r)) ** 2 + ((o.y - boss.y) / (boss.ry + r)) ** 2 < 1;

// Whether its core is still shielded: while any of its turrets stands.
export const shielded = (boss) => boss.turrets.some((turret) => turret.hp > 0);

// Moves the boss by dt on a field `halfW` wide: down to its place, then side to side across it,
// starting from the middle.
export function moveBoss(boss, dt, halfW) {
  boss.flash = Math.max(0, boss.flash - dt);
  for (const turret of boss.turrets) turret.flash = Math.max(0, turret.flash - dt);
  if (boss.entering) {
    boss.y = Math.max(boss.hoverY, boss.y - BOSS.enterSpeed * dt);
    if (boss.y === boss.hoverY) boss.entering = false;
    return;
  }
  boss.age += dt;
  const reach = halfW - boss.rx - BOSS.margin;
  boss.x = reach * Math.sin(boss.age * boss.sweep);
  boss.vx = reach * boss.sweep * Math.cos(boss.age * boss.sweep); // so the scene can bank it into the slide
}

// Fires the boss's guns by dt (into the game's shots, enemies and events), `often` times as often
// as they're written (difficulty.js). Nothing while it's still on its way down.
export function bossFire(boss, game, dt, often = 1) {
  if (!boss.entering) fireGuns(boss, game, dt, often);
}

// Whether a standing turret lies ahead of a shot (radius r) coming up from below: straight ahead,
// or anywhere further up for a homing one, which is turning toward it (weapons.js).
// Turrets stand up from the hull, so such a shot flies over the hull to its turret: the shield
// mustn't stop it on the way (the hull's edge is lower down than most turrets).
const turretAhead = (boss, shot, r) =>
  boss.turrets.some((turret) => turret.hp > 0 && shot.y < boss.y + turret.dy && (shot.kind === 'homing' || Math.abs(shot.x - boss.x - turret.dx) < turret.r + r));

// One of the player's shots (radius r) against the boss: a turret it touches loses `hits` of its
// life, else the core does, unless it's shielded. Returns 'hit', 'deflected' or null (a miss, or
// a shot still on its way to a turret).
export function shootBoss(boss, shot, r, hits) {
  for (const turret of boss.turrets) {
    if (turret.hp > 0 && (shot.x - boss.x - turret.dx) ** 2 + (shot.y - boss.y - turret.dy) ** 2 < (turret.r + r) ** 2) {
      const taken = Math.min(hits, turret.hp); // its life counts the turrets': no more than they had
      turret.hp -= taken;
      turret.flash = BOSS_FLASH;
      boss.hp -= taken;
      return 'hit';
    }
  }
  if (!touchingBoss(boss, shot, r)) return null;
  if (shielded(boss)) return turretAhead(boss, shot, r) ? null : 'deflected';
  boss.hp -= hits;
  boss.flash = BOSS_FLASH;
  return 'hit';
}

// The plane flown into the boss: it takes `hits` off its life, unless its shielded core turns the
// ram away (its turrets, out on the hull, aren't rammed). 'hit' or 'deflected'.
export function ramBoss(boss, hits) {
  if (shielded(boss)) return 'deflected';
  boss.hp -= hits;
  boss.flash = BOSS_FLASH;
  return 'hit';
}

// Turrets shot down since the last call, each marked so it's reported only once.
export function turretsDown(boss) {
  const down = boss.turrets.filter((turret) => turret.hp <= 0 && !turret.down);
  for (const turret of down) turret.down = true;
  return down;
}
