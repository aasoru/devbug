import { describe, it, expect } from 'vitest';
import { DAMAGE } from '@/components/SkyRaid/damage';
import { DIFFICULTIES } from '@/components/SkyRaid/difficulty';
import { createGame, RULES, stepGame } from '@/components/SkyRaid/engine';
import { enemyAt, ENEMY_TYPES } from '@/components/SkyRaid/enemies';
import { depthScale, sink } from '@/components/SkyRaid/perspective';
import { GROUND_SPEED } from '@/components/SkyRaid/terrain';
import { homeIn } from '@/components/SkyRaid/weapons';
import { schedule } from '@/components/SkyRaid/waves';

const middle = () => 0.5;
const field = (difficulty = 'easy') => Object.assign(createGame(1, { difficulty }), { waves: [{ at: Infinity }], nextShot: Infinity });
const put = (game, type, x, y, more) => {
  const enemy = Object.assign(enemyAt(type, middle, x, y), more);
  game.enemies.push(enemy);
  return enemy;
};
const run = (game, seconds) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) stepGame(game, {}, 1 / 60);
};

describe('Sky Raid targets on the ground', () => {
  it('pass by with the ground, at the same speed in every difficulty, and keep their distances', () => {
    for (const [name, { speed }] of Object.entries(DIFFICULTIES)) {
      const game = field(name);
      const depot = put(game, 'depot', 3, 5);
      run(game, 1);
      expect(5 - depot.y, name).toBeCloseTo(GROUND_SPEED, 6);
      expect(depot.x).toBe(3);
      const [first, second] = schedule([{ at: 0, formation: 'column', type: 'depot', count: 2, gap: 2 }], speed);
      expect((second.at - first.at) * GROUND_SPEED, name).toBeCloseTo(2, 9);
    }
  });

  it('the plane flies over them: no crash, for either', () => {
    const game = field();
    const { x, y } = game.player;
    const targets = ['turret', 'depot'].map((type) => put(game, type, x, y));
    run(game, 0.2);
    expect(game.health).toBe(game.plane.maxHealth);
    for (const target of targets) expect(target.hp).toBe(ENEMY_TYPES[target.type].hp);
  });

  it('a shot hits them like a ship: down, they score and blow up', () => {
    const game = field();
    const depot = put(game, 'depot', 0, 3, { hp: 1 });
    game.shots.push({ x: depot.x, y: depot.y, vx: 0, vy: RULES.shotSpeed, kind: 'twin' });
    stepGame(game, {}, 1 / 60);
    expect(game.enemies).toHaveLength(0);
    expect(game.score).toBe(ENEMY_TYPES.depot.points);
    expect(game.blasts.map((b) => b.kind)).toEqual(['depot']);
  });

  it('a turret follows the plane and fires a plain shot at it, out of its muzzle', () => {
    const game = field();
    Object.assign(game.player, { x: 3, y: -4 });
    const turret = put(game, 'turret', -1, 3, { fireIn: 0 });
    stepGame(game, {}, 1 / 60);
    const [shot] = game.enemyShots;
    expect(shot.kind).toBe('shot');
    const toPlane = Math.atan2(game.player.y - turret.y, game.player.x - turret.x);
    expect(turret.aim).toBeCloseTo(toPlane, 1);
    expect(Math.atan2(shot.vy, shot.vx)).toBeCloseTo(toPlane, 1);
    expect(Math.hypot(shot.x - turret.x, shot.y - turret.y)).toBeCloseTo(ENEMY_TYPES.turret.radius, 6);
    run(game, 2); // standing still, the plane is hit
    expect(game.health).toBe(game.plane.maxHealth - DAMAGE.shot);
  });

  it('once it has gone by it holds its fire; were the plane to drop back, it fires once, not what it saved up', () => {
    const game = field();
    Object.assign(game.player, { x: 0, y: 5 });
    put(game, 'turret', -1, 0, { fireIn: 0 });
    run(game, 3);
    expect(game.enemyShots).toHaveLength(0);
    Object.assign(game.player, { x: 4, y: -6.4 });
    run(game, 0.2);
    expect(game.enemyShots).toHaveLength(1);
  });

  it('homing shots go for ships first, and for the ground when nothing flies ahead', () => {
    const near = enemyAt('depot', middle, -3, 1);
    const ship = enemyAt('dart', middle, 3, 5);
    const turn = (enemies) => {
      const shot = { x: 0, y: -3, vx: 0, vy: RULES.shotSpeed, kind: 'homing' };
      homeIn(shot, { enemies, boss: null }, 1 / 60);
      return Math.sign(shot.vx);
    };
    expect(turn([near, ship])).toBe(1);
    expect(turn([near])).toBe(-1);
  });

  it('drawn deeper, a target stays at the same spot and size on screen', () => {
    const camera = { x: 0, y: -6, z: 19 };
    const seen = (x, y, z) => [(x - camera.x) / (camera.z - z), (y - camera.y) / (camera.z - z)]; // its line of sight
    for (const [x, y] of [[4, 6], [-3, -7], [0, 0]]) {
      const drawn = sink(x, y, -3.2, camera, {});
      const [sx, sy] = seen(drawn.x, drawn.y, -3.2);
      expect(sx).toBeCloseTo(seen(x, y, 0)[0], 12);
      expect(sy).toBeCloseTo(seen(x, y, 0)[1], 12);
      expect(drawn.scale / (camera.z + 3.2)).toBeCloseTo(1 / camera.z, 12);
    }
    expect(depthScale(19, 0)).toBe(1);
  });
});
