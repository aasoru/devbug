'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Object3D, SphereGeometry } from 'three';

import { Backdrop } from './Backdrop';
import { EnemyFleet } from './EnemyFleet';
import { Explosions } from './Explosions';
import { Pickups } from './Pickups';
import { RULES, stepGame } from './engine';
import { usePointerTarget } from './hooks/usePointerTarget';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import { PlayerShip } from './models/PlayerShip';

const MAX_SHOTS = 128;
const MAX_BANK = 0.6; // rad (~35°): how far the plane rolls into a turn at full sideways speed
// A hit shakes the plane for a moment, hard at first and dying out (drawn only: the hitbox stays).
const SHAKE = { for: 0.45, amount: 0.18, roll: 0.35 }; // s, world units, rad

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
const place = (mesh, items, z = 0) => {
  const count = Math.min(items.length, mesh.instanceMatrix.count);
  for (let i = 0; i < count; i++) {
    dummy.position.set(items[i].x, items[i].y, z);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.count = count;
  mesh.instanceMatrix.needsUpdate = true;
};

// What the game is told each frame (one object, reused).
const input = { x: 0, y: 0, target: null, fire: false };

// The playfield, drawn from the game state every frame. While `playing`, it also steps the game
// with the keys (`keys`: { x, y, fire }) or the pointer, firing on its own if `autoFire`; plays
// the step's sounds (sound.play) and reports score / lives / powers / level / time / end (onChange)
// only when they change (times by the whole second, as the HUD shows them). `level` sets the sky.
export function Scene({ game, playing, level, keys, autoFire, sound, onChange }) {
  const plane = useRef(null);
  const status = useRef({ throttle: 0, shield: false }); // for the plane's jets and shield bubble
  const fleet = useRef(null);
  const blasts = useRef(null);
  const pickups = useRef(null);
  const shots = useRef(null);
  const enemyShots = useRef(null);
  const pointer = usePointerTarget(playing);
  const calm = usePrefersReducedMotion();
  const last = useRef(null);

  const shotGeometry = useMemo(() => new SphereGeometry(RULES.shotRadius, 8, 8), []);

  useFrame((_, delta) => {
    const g = game.current;
    // The last input used wins: a key drops the pointer's target (the mouse takes over again
    // when it moves), so letting go of the key doesn't send the plane back to the mouse.
    if (keys.current.x || keys.current.y) pointer.forget();
    if (playing) {
      input.x = keys.current.x;
      input.y = keys.current.y;
      input.target = pointer.target.current;
      input.fire = autoFire || keys.current.fire || pointer.pressed.current;
      stepGame(g, input, delta);
      for (const event of g.events) sound.play(event);
    }
    // Shaken for a moment after a hit (not with reduced motion: the blinking already says it).
    const since = RULES.invulnerableFor - g.invulnerable;
    const shake = !calm && g.invulnerable > 0 && since < SHAKE.for ? 1 - since / SHAKE.for : 0;
    plane.current.position.set(
      g.player.x + shake * SHAKE.amount * Math.sin(since * 70),
      g.player.y + shake * SHAKE.amount * Math.sin(since * 53 + 1),
      0,
    );
    // Rolls into the turn: right wing down when flying right (the velocity is already eased).
    plane.current.rotation.y = (g.player.vx / RULES.playerSpeed) * MAX_BANK + shake * SHAKE.roll * Math.sin(since * 61);
    status.current.throttle = g.player.vy / RULES.playerSpeed;
    status.current.shield = g.power.shield;
    // Gone once it's down; blinks while it can't be hit.
    plane.current.visible = g.wreck === 0 && (g.invulnerable === 0 || Math.floor(g.invulnerable * 10) % 2 === 0);
    fleet.current.draw(g.enemies);
    blasts.current.draw(g.blasts, calm);
    pickups.current.draw(g.pickups, calm);
    place(shots.current, g.shots);
    place(enemyShots.current, g.enemyShots);
    const triple = Math.ceil(g.power.triple);
    const rapid = Math.ceil(g.power.rapid);
    const { shield } = g.power;
    const seconds = Math.floor(g.time);
    const seen = last.current;
    if (!seen || g.score !== seen.score || g.lives !== seen.lives || g.over !== seen.over
      || seconds !== seen.seconds || g.level !== seen.level
      || triple !== seen.powers.triple || rapid !== seen.powers.rapid || shield !== seen.powers.shield) {
      last.current = { score: g.score, lives: g.lives, over: g.over, seconds, level: g.level, powers: { triple, rapid, shield } };
      onChange(last.current);
    }
  });

  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, -4, 8]} intensity={1.6} />
      <Backdrop playing={playing} calm={calm} level={level} />
      <PlayerShip ref={plane} calm={calm} status={status} />
      <EnemyFleet ref={fleet} />
      <Pickups ref={pickups} />
      <Explosions ref={blasts} />
      <Swarm ref={shots} geometry={shotGeometry} color="#fde047" emissive="#facc15" max={MAX_SHOTS} />
      <Swarm ref={enemyShots} geometry={shotGeometry} color="#f472b6" emissive="#db2777" max={MAX_SHOTS} />
    </>
  );
}
