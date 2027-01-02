import { describe, it, expect } from 'vitest';
import { BOSS, bossKind, bossLap, bossRules, makeBoss, touchingBoss } from '@/components/SkyRaid/boss';
import { BOSS_DESIGNS, BOSS_ORDER } from '@/components/SkyRaid/bossDesigns';
import { fireGuns, MISSILE_SPEED } from '@/components/SkyRaid/bossWeapons';
import { DAMAGE, MAX_HEALTH, RAM_HITS } from '@/components/SkyRaid/damage';
import { bossArrives, createGame, RULES, stepGame } from '@/components/SkyRaid/engine';
import { FIELD } from '@/components/SkyRaid/field';
import { KIT_PARTS } from '@/components/shooter/models/kit';

const run = (game, seconds) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) stepGame(game, {}, 1 / 60);
  return game;
};
// Steps until `done` (at most `limit` s), gathering the events on the way.
const until = (game, done, limit = 20) => {
  const events = [];
  for (let i = 0; i < limit * 60 && !done(game); i++) {
    stepGame(game, {}, 1 / 60);
    events.push(...game.events);
  }
  return events;
};
// A game whose boss (the level's, or `kind`) has just come in, the player out of the way and
// unable to lose (it must not end).
const withBoss = (level = 1, kind) => {
  const game = Object.assign(createGame(3, { level }), { health: 1e6 });
  game.player.x = -4.4;
  bossArrives(game, kind);
  return game;
};
// Every enemy shot fired while stepping `seconds` (even those gone by the end).
const firedIn = (game, seconds) => {
  const seen = new Set();
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    stepGame(game, {}, 1 / 60);
    for (const shot of game.enemyShots) seen.add(shot);
  }
  return [...seen];
};
// The boss already at its place, nothing else on the field.
const settled = (level = 1, kind) => {
  const game = withBoss(level, kind);
  until(game, (g) => !g.boss.entering);
  game.enemies.length = 0;
  game.enemyShots.length = 0;
  return game;
};
const shoot = (game, x, y) => game.shots.push({ x, y, vx: 0, vy: RULES.shotSpeed, kind: 'twin' });
// Fires one shot straight up from well below the boss at x (as the player would) and steps until
// it's gone: spent on the boss, or past it.
const fireFromBelow = (game, x) => {
  const shot = { x, y: game.boss.y - 4, vx: 0, vy: RULES.shotSpeed, kind: 'twin' };
  game.shots.push(shot);
  until(game, (g) => !g.shots.includes(shot), 2);
};

describe('Sky Raid bosses', () => {
  it('come in order, one per level, and round again tougher', () => {
    expect([1, 2, 3, 4, 5].map(bossKind)).toEqual(BOSS_ORDER);
    expect(bossKind(6)).toBe('gunship');
    expect(bossKind(12)).toBe('laser');
    expect([1, 5, 6, 11].map(bossLap)).toEqual([0, 0, 1, 2]);
    expect(new Set(BOSS_ORDER)).toEqual(new Set(Object.keys(BOSS_DESIGNS))); // every design has its turn
  });

  it('each one gets tougher every lap, within limits', () => {
    for (const kind of BOSS_ORDER) {
      for (let lap = 1; lap <= 20; lap++) {
        const before = BOSS_DESIGNS[kind].rules(lap - 1);
        const now = BOSS_DESIGNS[kind].rules(lap);
        expect(now.hp, kind).toBeGreaterThan(before.hp);
        expect(now.sweep, kind).toBeGreaterThanOrEqual(before.sweep);
        now.guns.forEach((gun, i) => {
          expect(gun.every, `${kind} ${gun.type}`).toBeLessThanOrEqual(before.guns[i].every);
          if (gun.type === 'beam') expect(gun.every).toBeGreaterThan(gun.warn + gun.lasts); // one beam at a time
          if (gun.type === 'fan') expect(gun.shots).toBeLessThanOrEqual(9); // a fan stays dodgeable
        });
      }
    }
    expect(bossRules(100).points).toBe(300_000);
  });

  it('the first boss is gentle: little life, small fans far apart', () => {
    const { hp, guns } = bossRules(1);
    expect(hp).toBe(48); // 24 volleys: the plane fires two shots at a time
    expect(guns.find((g) => g.type === 'fan')).toMatchObject({ shots: 3, every: 3.2 });
    expect(guns.find((g) => g.type === 'missiles')).toMatchObject({ every: 2.6 });
  });

  it('the level’s boss comes in after its waves, and no more come while it is on', () => {
    const game = Object.assign(createGame(3), { health: 1e9 });
    const events = until(game, (g) => g.boss, 150);
    expect(game.nextWave).toBe(game.waves.length);
    expect(game.stage).toBe('boss');
    expect(game.boss).toMatchObject({ level: 1, kind: 'gunship' });
    expect(events).toContainEqual({ type: 'boss' });
    const before = new Set(game.enemies);
    run(game, 20);
    expect(game.enemies.filter((e) => !before.has(e))).toHaveLength(0);
  });

  it('every boss comes down to the top of the field and stays there, sliding from side to side within it', () => {
    for (const kind of BOSS_ORDER) {
      const game = withBoss(1, kind);
      const xs = [];
      let lowest = Infinity;
      for (let i = 0; i < 40 * 60; i++) {
        stepGame(game, {}, 1 / 60);
        lowest = Math.min(lowest, game.boss.y);
        if (!game.boss.entering) xs.push(game.boss.x);
      }
      expect(lowest, kind).toBe(game.boss.hoverY); // never lower
      expect(game.boss.hoverY + game.boss.ry, kind).toBeCloseTo(FIELD.height / 2 - BOSS.headroom, 6);
      expect(Math.max(...xs) + game.boss.rx, kind).toBeLessThanOrEqual(FIELD.width / 2);
      expect(Math.min(...xs) - game.boss.rx, kind).toBeGreaterThanOrEqual(-FIELD.width / 2);
      expect(Math.max(...xs) - Math.min(...xs), kind).toBeGreaterThan(1); // it really slides
    }
  });

  it('no boss fires on its way down', () => {
    for (const kind of BOSS_ORDER) {
      const game = withBoss(6, kind);
      const events = until(game, (g) => !g.boss.entering);
      expect(game.enemyShots.filter((s) => s.y > 0), kind).toHaveLength(0);
      expect(events.filter((e) => e.type === 'charge'), kind).toHaveLength(0);
    }
  });

  it('the gunship fires fans down the field and two missiles straight ahead', () => {
    const game = withBoss();
    game.player.x = 3; // off to one side: the missiles don't follow
    until(game, (g) => !g.boss.entering);
    game.enemies.length = 0;
    game.enemyShots.length = 0;
    const [fan, missiles] = bossRules(1).guns;
    run(game, fan.first + 0.05);
    expect(game.enemyShots).toHaveLength(fan.shots);
    expect(game.enemyShots.every((s) => s.vy < 0 && s.kind === 'shot')).toBe(true); // plain shots, all down the field…
    expect(new Set(game.enemyShots.map((s) => Math.round(s.vx * 100))).size).toBe(fan.shots); // …each its own way
    game.enemyShots.length = 0;
    until(game, (g) => g.enemyShots.some((s) => s.kind === 'missile'));
    expect(game.boss.age).toBeCloseTo(missiles.first, 1);
    const fired = game.enemyShots.filter((s) => s.kind === 'missile');
    expect(fired).toHaveLength(2); // both at once…
    for (const missile of fired) expect(missile).toMatchObject({ vx: 0, vy: -MISSILE_SPEED }); // …straight down
    const launchers = BOSS_DESIGNS.gunship.mounts.filter((m) => m.part === missiles.from).map((m) => m.x);
    const offsets = fired.map((m) => m.x - game.boss.x).sort((a, b) => a - b);
    launchers.sort((a, b) => a - b).forEach((x, i) => expect(offsets[i]).toBeCloseTo(x, 6)); // one from each launcher
  });

  it('every gun fires from parts its boss has mounted, and every part comes from the kit', () => {
    for (const kind of BOSS_ORDER) {
      const { mounts, rules } = BOSS_DESIGNS[kind];
      const parts = new Set(mounts.map((m) => m.part));
      for (const part of parts) expect(KIT_PARTS, `${kind}: ${part}`).toContain(part);
      for (const lap of [0, 1, 5]) for (const gun of rules(lap).guns) expect(parts.has(gun.from), `${kind}: ${gun.type} from ${gun.from}`).toBe(true);
      for (const m of mounts) { // on the boss, within its hitbox's reach
        expect(Math.abs(m.x), `${kind}: ${m.part}`).toBeLessThanOrEqual(BOSS_DESIGNS[kind].rx);
        expect(Math.abs(m.y), `${kind}: ${m.part}`).toBeLessThanOrEqual(BOSS_DESIGNS[kind].ry);
      }
    }
  });

  it('every shot and beam starts on a mount of the part its gun names', () => {
    for (const kind of BOSS_ORDER) {
      const boss = makeBoss(1, FIELD.halfH, kind);
      Object.assign(boss, { x: 1, y: 5 });
      for (const gun of boss.guns) {
        const game = { enemyShots: [], enemies: [], events: [], player: { x: -2, y: -5 }, random: Math.random };
        const at = boss.mounts.filter((m) => m.part === gun.from);
        boss.guns = [gun];
        gun.in = 0;
        for (let i = 0; i < 160; i++) fireGuns(boss, game, 0.05); // long enough for its mounts to take turns
        const from = game.enemyShots.map((s) => [s.x - boss.x, s.y - boss.y]);
        if (gun.type === 'beam') from.push(...gun.beams.map((b) => [b.x - boss.x, b.top - boss.y]));
        if (gun.type !== 'launch') expect(from.length, `${kind}: ${gun.type}`).toBeGreaterThan(0);
        for (const [x, y] of from) {
          expect(at.some((m) => Math.hypot(m.x - x, m.y - y) < 1e-9), `${kind}: ${gun.type} at ${x}, ${y}`).toBe(true);
        }
        // Guns with several mounts use them all.
        if (gun.type !== 'launch') expect(new Set(from.map(([x]) => x)).size, `${kind}: ${gun.type}`).toBe(new Set(at.map((m) => m.x)).size);
      }
    }
  });

  it('the laser warns first, harmless, then fires a beam that follows it and hurts what is under it', () => {
    const game = settled(1, 'laser');
    game.health = MAX_HEALTH;
    game.boss.guns = game.boss.guns.filter((g) => g.type === 'beam'); // only the beam
    const beam = game.boss.beams[0];
    expect(until(game, () => beam.phase === 'warn')).toContainEqual({ type: 'charge' });
    // Right under the warning line: nothing happens…
    while (beam.phase === 'warn') {
      game.player.x = beam.x;
      stepGame(game, {}, 1 / 60);
      if (beam.phase === 'warn') expect(game.health).toBe(MAX_HEALTH);
    }
    expect(game.events).toContainEqual({ type: 'laser' }); // …until it fires
    // Firing: it slides with the boss, and hurts.
    run(game, 0.2);
    expect(beam.x).toBeCloseTo(game.boss.x, 6);
    expect(game.health).toBe(MAX_HEALTH - DAMAGE.laser);
  });

  it('out of the beam’s way, the laser does no harm with it', () => {
    const game = settled(1, 'laser');
    game.health = MAX_HEALTH;
    game.boss.guns = game.boss.guns.filter((g) => g.type === 'beam');
    const beam = game.boss.beams[0];
    until(game, () => beam.phase === 'fire');
    while (beam.phase === 'fire') {
      game.player.x = beam.x + beam.width / 2 + RULES.playerRadius + 0.05;
      stepGame(game, {}, 1 / 60);
    }
    expect(game.health).toBe(MAX_HEALTH);
  });

  it('the carrier sprays a spiral all round and launches ships from its bays', () => {
    const game = settled(1, 'carrier');
    const [spiral, launch] = bossRules(1, 'carrier').guns;
    run(game, spiral.first + spiral.lasts);
    const angles = game.enemyShots.map((s) => Math.atan2(s.vy, s.vx));
    expect(game.enemyShots.length).toBeGreaterThan(10);
    expect(angles.some((a) => a > 0) && angles.some((a) => a < 0)).toBe(true); // up and down: all round
    expect(game.enemies).toHaveLength(0);
    run(game, launch.first - spiral.first - spiral.lasts + 0.05);
    expect(game.enemies.map((e) => e.type)).toEqual(['dart', 'dart']);
    const bays = game.enemies.map((e) => e.x - game.boss.x).sort((a, b) => a - b);
    expect(bays[0]).toBeCloseTo(-1.1, 1);
    expect(bays[1]).toBeCloseTo(1.1, 1);
  });

  it('the fortress’s core turns shots away until its turrets are down, and every turret can be shot from below', () => {
    const game = settled(1, 'fortress');
    const { boss } = game;
    boss.guns.length = 0; // a quiet field
    boss.sweep = 0; // and a still boss, so a shot's column stays on its target
    const { hp, turretHp } = bossRules(1, 'fortress');
    expect(boss.maxHp).toBe(hp + 4 * turretHp);
    fireFromBelow(game, boss.x); // the core, between the turrets
    expect(boss.hp).toBe(boss.maxHp);
    expect(game.events).toContainEqual({ type: 'deflected' });
    expect(game.shots).toHaveLength(0); // it's spent all the same

    // Every turret can be shot from below, the wing ones too: shots fly over the hull to them.
    for (const turret of boss.turrets) {
      for (let i = 0; i < turretHp; i++) fireFromBelow(game, boss.x + turret.dx);
      expect(turret.hp).toBe(0);
    }
    expect(boss.hp).toBe(hp);
    fireFromBelow(game, boss.x);
    expect(boss.hp).toBe(hp - 1); // the core at last
  });

  it('a fortress turret going down blows up, and the core shows its hits', () => {
    const game = settled(1, 'fortress');
    const { boss } = game;
    boss.guns.length = 0;
    boss.turrets[0].hp = 1;
    shoot(game, boss.x + boss.turrets[0].dx, boss.y + boss.turrets[0].dy);
    stepGame(game, {}, 1 / 60);
    expect(game.events).toContainEqual({ type: 'blast', kind: 'heavy' });
    for (const turret of boss.turrets) turret.hp = 0;
    shoot(game, boss.x, boss.y);
    stepGame(game, {}, 1 / 60);
    expect(game.events).toContainEqual({ type: 'armor' });
  });

  it('the fortress’s turrets fire at the player, one after another, and only while they stand', () => {
    const game = settled(1, 'fortress');
    const { boss } = game;
    boss.guns = boss.guns.filter((g) => g.type === 'turrets');
    const origins = new Set();
    const seen = new Set();
    for (let i = 0; i < 4 * 60; i++) {
      stepGame(game, {}, 1 / 60);
      for (const shot of game.enemyShots.filter((s) => !seen.has(s))) { // just fired: still at its muzzle
        seen.add(shot);
        origins.add(boss.turrets.findIndex((t) => Math.hypot(shot.x - boss.x - t.dx, shot.y - boss.y - t.dy) < 0.01));
        const toPlayer = Math.atan2(game.player.y - shot.y, game.player.x - shot.x);
        expect(Math.atan2(shot.vy, shot.vx)).toBeCloseTo(toPlayer, 6);
      }
    }
    expect(origins).toEqual(new Set([0, 1, 2, 3]));
    for (const turret of boss.turrets) turret.hp = 0;
    game.enemyShots.length = 0;
    run(game, 3);
    expect(game.enemyShots).toHaveLength(0);
  });

  it('the behemoth fires bursts at the player, missiles and a beam, and has the most life', () => {
    const game = settled(1, 'behemoth');
    const beam = bossRules(1, 'behemoth').guns.find((g) => g.type === 'beam');
    const fired = firedIn(game, beam.first + beam.warn + 0.1);
    expect(game.boss.beams[0].phase).toBe('fire');
    expect(fired.filter((s) => s.kind === 'missile').length).toBeGreaterThanOrEqual(2);
    expect(fired.filter((s) => s.kind === 'shot').length).toBeGreaterThanOrEqual(3);
    const others = BOSS_ORDER.filter((k) => k !== 'behemoth').map((k) => makeBoss(1, 7, k).maxHp);
    expect(game.boss.maxHp).toBeGreaterThan(Math.max(...others));
  });

  it('wears down hit by hit; a volley of several shots still makes one sound', () => {
    const game = settled();
    const { hp } = game.boss;
    for (const dx of [-0.5, 0, 0.5]) shoot(game, game.boss.x + dx, game.boss.y);
    stepGame(game, {}, 1 / 60);
    expect(game.boss.hp).toBe(hp - 3);
    expect(game.events.filter((e) => e.type === 'armor')).toHaveLength(1);
    expect(game.boss.flash).toBeGreaterThan(0);
    // Its wings count: a shot near the tip hits, one past it doesn't.
    expect(touchingBoss(game.boss, { x: game.boss.x + game.boss.rx - 0.1, y: game.boss.y }, RULES.shotRadius)).toBe(true);
    expect(touchingBoss(game.boss, { x: game.boss.x + game.boss.rx + 0.3, y: game.boss.y }, RULES.shotRadius)).toBe(false);
  });

  it('down, it scores, blows up, leaves a power-up, and its level is cleared', () => {
    const game = settled(2);
    const score = game.score;
    const { x, y } = game.boss;
    game.boss.hp = 1;
    shoot(game, x, y);
    stepGame(game, {}, 1 / 60);
    expect(game.boss).toBeNull();
    expect(game.score).toBe(score + bossRules(2).points);
    expect(game.events).toContainEqual({ type: 'blast', kind: 'boss' });
    expect(game.blasts.some((b) => b.kind === 'boss')).toBe(true);
    expect(game.pickups).toHaveLength(1);
    expect(game).toMatchObject({ level: 2, stage: 'cleared' });
  });

  it('flying into it hurts both: the plane a lot, the boss a little (as much as a few shots)', () => {
    const game = settled();
    const { health } = game;
    const { hp } = game.boss;
    Object.assign(game.player, { x: game.boss.x, y: game.boss.y - game.boss.ry - 0.2 });
    game.boss.guns.length = 0; // only the ramming counts
    stepGame(game, {}, 1 / 60);
    expect(game.health).toBe(health - DAMAGE.bossRam);
    expect(game.boss.hp).toBe(hp - RAM_HITS);
    expect(game.boss.flash).toBeGreaterThan(0);
    stepGame(game, {}, 1 / 60); // still touching, but the plane is safe for a moment: no second ram
    expect(game.boss.hp).toBe(hp - RAM_HITS);
  });

  it('a ram can finish a boss off; a shielded fortress turns it away', () => {
    const game = settled();
    game.boss.guns.length = 0;
    game.boss.hp = RAM_HITS;
    const { points } = game.boss;
    Object.assign(game.player, { x: game.boss.x, y: game.boss.y - game.boss.ry - 0.2 });
    stepGame(game, {}, 1 / 60);
    expect(game.boss).toBeNull();
    expect(game.stage).toBe('cleared');
    expect(game.score).toBe(points);

    const fortress = settled(1, 'fortress');
    fortress.boss.guns.length = 0;
    fortress.boss.sweep = 0;
    const { hp } = fortress.boss;
    const { health } = fortress;
    Object.assign(fortress.player, { x: fortress.boss.x, y: fortress.boss.y - fortress.boss.ry - 0.2 });
    stepGame(fortress, {}, 1 / 60);
    expect(fortress.health).toBe(health - DAMAGE.bossRam); // the plane still pays
    expect(fortress.boss.hp).toBe(hp);
  });

  it('a new boss starts above the field, at full life', () => {
    for (const kind of BOSS_ORDER) {
      const boss = makeBoss(3, FIELD.height / 2, kind);
      expect(boss.y - boss.ry, kind).toBeGreaterThan(FIELD.height / 2);
      expect(boss.hp, kind).toBe(boss.maxHp);
      expect(boss.entering, kind).toBe(true);
    }
    expect(makeBoss(3, FIELD.height / 2).kind).toBe('carrier'); // the level's, unless told
  });
});
