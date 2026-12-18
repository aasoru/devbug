// Sky Raid's boss, without React or 3D: the ship that closes each level. It comes down from the
// top and stays there, never lower, sliding from side to side; it fires fans of shots down the
// field and, between them, a missile at the player. Ships keep coming no more while it's there,
// and the level only ends when it goes down. One boss, tougher each level: more life, wider and
// more frequent fans, a faster slide.

import { ENEMY_SHOT_SPEED } from './enemies';

export const BOSS = {
  // Its hitbox is an ellipse as wide and as tall as the model, so shots meet the wings too.
  rx: 1.45,
  ry: 0.85,
  hoverY: 5.2, // where it stays (the top of the field is 7)
  enterSpeed: 2.5, // units/s on its way down
  margin: 0.3, // from the sides at the ends of its slide
  fanSpread: 1.1, // rad between a fan's outermost shots
  aimedSpeed: 7, // its missiles, a little faster than its fans: the ones to watch
  firstFan: 1, // s after it stops before its first fan
  firstAimed: 2,
};
export const BOSS_FLASH = 0.08; // s it shows a hit (short: it's hit often)

// How tough the boss of `level` is. Growth stops at the limits, so later levels stay fair.
export function bossRules(level) {
  const n = level - 1;
  return {
    hp: 36 + 12 * n,
    points: 1000 * level,
    sweep: Math.min(0.9, 0.45 + 0.07 * n), // rad/s of its side-to-side swing
    fanEvery: Math.max(1.3, 2.4 - 0.18 * n), // s
    fanShots: Math.min(11, 5 + n),
    aimedEvery: Math.max(0.9, 1.8 - 0.15 * n), // s
  };
}

// The boss of `level`, just above the top of a field `halfH` high.
export function makeBoss(level, halfH) {
  const { hp } = bossRules(level);
  return {
    level,
    x: 0,
    y: halfH + BOSS.ry + 0.5,
    vx: 0,
    hp,
    maxHp: hp,
    entering: true,
    age: 0, // s since it stopped at the top
    flash: 0,
    fanIn: BOSS.firstFan,
    aimedIn: BOSS.firstAimed,
  };
}

// Whether something round (radius r) at o touches the boss.
export const touchingBoss = (boss, o, r) => ((o.x - boss.x) / (BOSS.rx + r)) ** 2 + ((o.y - boss.y) / (BOSS.ry + r)) ** 2 < 1;

// Moves the boss by dt on a field `halfW` wide: down to its place, then side to side across it,
// starting from the middle.
export function moveBoss(boss, dt, halfW) {
  boss.flash = Math.max(0, boss.flash - dt);
  if (boss.entering) {
    boss.y = Math.max(BOSS.hoverY, boss.y - BOSS.enterSpeed * dt);
    if (boss.y === BOSS.hoverY) boss.entering = false;
    return;
  }
  boss.age += dt;
  const { sweep } = bossRules(boss.level);
  const reach = halfW - BOSS.rx - BOSS.margin;
  boss.x = reach * Math.sin(boss.age * sweep);
  boss.vx = reach * sweep * Math.cos(boss.age * sweep); // so the scene can bank it into the slide
}

// Counts down the boss's guns by dt and adds what it fires to `shots`. Nothing while it's still
// on its way down.
export function bossFire(boss, player, dt, shots) {
  if (boss.entering) return;
  const { fanEvery, fanShots, aimedEvery } = bossRules(boss.level);
  const y = boss.y - BOSS.ry;
  boss.fanIn -= dt;
  if (boss.fanIn <= 0) {
    boss.fanIn += fanEvery;
    for (let i = 0; i < fanShots; i++) {
      const angle = -BOSS.fanSpread / 2 + (i * BOSS.fanSpread) / (fanShots - 1); // 0 is straight down
      shots.push({ x: boss.x, y, vx: Math.sin(angle) * ENEMY_SHOT_SPEED, vy: -Math.cos(angle) * ENEMY_SHOT_SPEED, kind: 'shot' });
    }
  }
  boss.aimedIn -= dt;
  if (boss.aimedIn <= 0) {
    boss.aimedIn += aimedEvery;
    const dx = player.x - boss.x;
    const dy = player.y - y;
    const length = Math.hypot(dx, dy) || 1;
    shots.push({ x: boss.x, y, vx: (dx / length) * BOSS.aimedSpeed, vy: (dy / length) * BOSS.aimedSpeed, kind: 'missile' });
  }
}
