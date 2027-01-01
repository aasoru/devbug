'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ConeGeometry, CylinderGeometry, Object3D, SphereGeometry } from 'three';

import { Backdrop } from './Backdrop';
import { Beams } from './Beams';
import { BossShip } from './BossShip';
import { EnemyFleet } from './EnemyFleet';
import { Explosions } from './Explosions';
import { Lighting } from './Lighting';
import { Pickups } from './Pickups';
import { RULES, stepGame } from './engine';
import { showInstances } from './instances';
import { shakeAt } from './shake';
import { useFieldCamera } from './hooks/useFieldCamera';
import { usePointerTarget } from './hooks/usePointerTarget';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import { PlayerShip } from './models/PlayerShip';

const MAX_SHOTS = 128;
const BOLT = { radius: 0.06, length: 1.3 };
const ROCKET = { radius: 0.17, length: 0.75 };
const MAX_BANK = 0.6; // rad (~35°): how far the plane rolls into a turn at full sideways speed

// Every shot is one instance of a single mesh: one draw, whatever their number, and
// no React work per frame — their positions are written straight into the instance matrices.
function Swarm({ ref, geometry, color, emissive, max }) {
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, max]} frustumCulled={false}>
      <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={0.6} />
    </instancedMesh>
  );
}

const dummy = new Object3D();
// The shots of one `kind`, the plane's or the enemies', each pointing where it flies (a missile, or
// a homing shot, reads as one).
const placeShots = (mesh, shots, kind) => {
  let n = 0;
  for (const shot of shots) {
    if (shot.kind !== kind || n >= mesh.instanceMatrix.count) continue;
    dummy.position.set(shot.x, shot.y, 0);
    dummy.rotation.set(0, 0, Math.atan2(shot.vy, shot.vx) - Math.PI / 2); // the cone's tip is +y
    dummy.updateMatrix();
    mesh.setMatrixAt(n++, dummy.matrix);
  }
  dummy.rotation.set(0, 0, 0);
  showInstances(mesh, n);
};

// What the game is told each frame (one object, reused).
const input = { x: 0, y: 0, target: null, fire: false };

// The playfield, drawn from the game state every frame. While `playing`, it also steps the game
// with the keys (`keys`: { x, y, fire }) or the pointer, firing on its own if `autoFire`; plays
// the step's sounds (sound.play) and reports score / health / powers / level, its stage and the
// boss's life and kind / time / end (onChange) only when they change (times by the whole second, as the
// HUD shows them). `level` sets the backdrop: its sky, or its land (terrain.js). `wide`: the frame
// is wide (useWideFrame), which the camera's framing follows.
export function Scene({ game, playing, level, wide, keys, autoFire, sound, onChange }) {
  useFieldCamera(wide);
  const plane = useRef(null);
  // For the plane's jets, shield bubble and hit effects: s since the shield last broke and since
  // damage last got through (game time: they freeze with the game).
  const status = useRef({ throttle: 0, shield: false, since: { shieldDown: Infinity, hit: Infinity }, game: null });
  const fleet = useRef(null);
  const boss = useRef(null);
  const beams = useRef(null);
  const blasts = useRef(null);
  const pickups = useRef(null);
  const shots = useRef(null);
  const homing = useRef(null);
  const bolts = useRef(null);
  const rockets = useRef(null);
  const enemyShots = useRef(null);
  const missiles = useRef(null);
  const pointer = usePointerTarget(playing);
  const calm = usePrefersReducedMotion();
  const last = useRef(null);

  const shotGeometry = useMemo(() => new SphereGeometry(RULES.shotRadius, 8, 8), []);
  // Longer and orange: worth more damage than a plain shot (damage.js), so it must look it.
  const missileGeometry = useMemo(() => new ConeGeometry(RULES.shotRadius, RULES.shotRadius * 5, 8), []);

  // The plane's homing shots: small darts, so the curve they fly can be seen.
  const homingGeometry = useMemo(() => new ConeGeometry(RULES.shotRadius, RULES.shotRadius * 4, 8), []);
  // Its piercing bolts: long and thin, the tip where the shot is, so it's seen to strike when it does.
  const boltGeometry = useMemo(() => new CylinderGeometry(BOLT.radius, BOLT.radius, BOLT.length, 8).translate(0, -BOLT.length / 2, 0), []);
  // Its missiles: the biggest of its shots, as they're the ones that burst.
  const rocketGeometry = useMemo(() => new ConeGeometry(ROCKET.radius, ROCKET.length, 8), []);

  useFrame(({ camera }, delta) => {
    const g = game.current;
    // The last input used wins: a key drops the pointer's target (the mouse takes over again
    // when it moves), so letting go of the key doesn't send the plane back to the mouse.
    if (keys.current.x || keys.current.y) pointer.forget();
    if (playing) {
      input.x = keys.current.x;
      input.y = keys.current.y;
      input.target = pointer.target.current;
      input.fire = autoFire || keys.current.fire || pointer.pressed.current;
      stepGame(g, input, delta * (g.cheats?.speed ?? 1)); // a debug session can slow it down or speed it up
    }
    const { since } = status.current;
    if (status.current.game !== g) { // a new game: nothing has happened in it yet
      status.current.game = g;
      for (const key in since) since[key] = Infinity;
    }
    if (playing) {
      for (const key in since) since[key] += Math.min(delta * (g.cheats?.speed ?? 1), RULES.maxStep);
      for (const event of g.events) {
        sound.play(event);
        if (event.type in since) since[event.type] = 0;
      }
    }
    // Shaken for a moment after damage gets through (shake.js; the shield's bubble shows its hits instead).
    const hurt = since.hit;
    const shake = shakeAt(hurt, calm);
    plane.current.position.set(g.player.x + shake.x, g.player.y + shake.y, 0);
    // Rolls into the turn: right wing down when flying right (the velocity is already eased).
    plane.current.rotation.y = (g.player.vx / RULES.playerSpeed) * MAX_BANK + shake.roll;
    status.current.throttle = g.player.vy / RULES.playerSpeed;
    status.current.shield = g.power.shield;
    // Gone once it's down; blinks while it's safe after damage got through (not after the shield held).
    plane.current.visible = g.wreck === 0 && (hurt >= RULES.invulnerableFor || Math.floor(hurt * 10) % 2 === 0);
    fleet.current.draw(g.enemies, camera);
    boss.current.draw(g.boss, calm);
    beams.current.draw(g.boss, calm, g.time);
    blasts.current.draw(g.blasts, calm);
    pickups.current.draw(g.pickups, calm);
    placeShots(shots.current, g.shots, 'twin');
    placeShots(homing.current, g.shots, 'homing');
    placeShots(bolts.current, g.shots, 'piercing');
    placeShots(rockets.current, g.shots, 'missiles');
    placeShots(enemyShots.current, g.enemyShots, 'shot');
    placeShots(missiles.current, g.enemyShots, 'missile');
    const spread = Math.ceil(g.power.spread);
    const rapid = Math.ceil(g.power.rapid);
    const { shield } = g.power;
    const health = Math.ceil(g.health);
    const seconds = Math.floor(g.time);
    const stageSeconds = Math.floor(g.stageTime);
    const bossHp = g.boss?.hp ?? 0;
    const bossKind = g.boss?.kind ?? null;
    const seen = last.current;
    if (!seen || g.score !== seen.score || health !== seen.health || g.plane.maxHealth !== seen.maxHealth
      || g.over !== seen.over || g.won !== seen.won || g.cleared !== seen.cleared
      || seconds !== seen.seconds || g.level !== seen.level || g.stage !== seen.stage || stageSeconds !== seen.stageSeconds
      || bossHp !== seen.boss.hp || bossKind !== seen.boss.kind || spread !== seen.powers.spread || rapid !== seen.powers.rapid || shield !== seen.powers.shield) {
      last.current = {
        score: g.score,
        health,
        maxHealth: g.plane.maxHealth,
        over: g.over,
        won: g.won,
        cleared: g.cleared,
        seconds,
        level: g.level,
        stage: g.stage,
        stageSeconds,
        boss: { hp: bossHp, max: g.boss?.maxHp ?? 0, kind: bossKind },
        powers: { spread, rapid, shield },
      };
      onChange(last.current);
    }
  });

  return (
    <>
      <Lighting />
      <Backdrop game={game} playing={playing} calm={calm} level={level} />
      <PlayerShip ref={plane} calm={calm} status={status} />
      <EnemyFleet ref={fleet} />
      <BossShip ref={boss} />
      <Beams ref={beams} />
      <Pickups ref={pickups} />
      <Explosions ref={blasts} />
      <Swarm ref={shots} geometry={shotGeometry} color="#fde047" emissive="#facc15" max={MAX_SHOTS} />
      <Swarm ref={homing} geometry={homingGeometry} color="#5eead4" emissive="#2dd4bf" max={MAX_SHOTS} />
      <Swarm ref={bolts} geometry={boltGeometry} color="#bfdbfe" emissive="#60a5fa" max={MAX_SHOTS} />
      <Swarm ref={rockets} geometry={rocketGeometry} color="#d9f99d" emissive="#84cc16" max={MAX_SHOTS} />
      <Swarm ref={enemyShots} geometry={shotGeometry} color="#f472b6" emissive="#db2777" max={MAX_SHOTS} />
      <Swarm ref={missiles} geometry={missileGeometry} color="#fb923c" emissive="#ea580c" max={MAX_SHOTS} />
    </>
  );
}
