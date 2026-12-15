'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ConeGeometry, Object3D, SphereGeometry } from 'three';

import { FIELD, RULES, stepGame } from './engine';

const MAX_ENEMIES = 64;
const MAX_SHOTS = 128;
const FINGER_LEAD = 1.4; // a finger flies the plane a little above it, so it isn't hidden

// The player's plane: a cone for the body, a flat box for the wings, nose up the field.
function Plane({ ref }) {
  return (
    <group ref={ref}>
      <mesh rotation={[0, 0, 0]}>
        <coneGeometry args={[0.28, 1, 12]} />
        <meshStandardMaterial color="#38bdf8" />
      </mesh>
      <mesh position={[0, -0.1, 0]}>
        <boxGeometry args={[1, 0.22, 0.08]} />
        <meshStandardMaterial color="#0ea5e9" />
      </mesh>
    </group>
  );
}

// Every enemy (or shot) is one instance of a single mesh: one draw, whatever their number, and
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

// The playfield, drawn from the game state every frame. While `playing`, it also steps the game
// with the keyboard axes or the pointer's target, and reports score / lives / end (onChange)
// only when they change.
export function Scene({ game, playing, axes, onChange }) {
  const plane = useRef(null);
  const enemies = useRef(null);
  const shots = useRef(null);
  const enemyShots = useRef(null);
  const target = useRef(null);
  const last = useRef({ score: -1, lives: -1, over: false });

  const geometries = useMemo(() => ({
    enemy: new ConeGeometry(0.42, 0.9, 10).rotateZ(Math.PI), // nose down the field
    shot: new SphereGeometry(RULES.shotRadius, 8, 8),
  }), []);

  useFrame((_, delta) => {
    const g = game.current;
    if (playing) stepGame(g, target.current ? { target: target.current } : axes.current, delta);
    plane.current.position.set(g.player.x, g.player.y, 0);
    // Blinks while it can't be hit.
    plane.current.visible = g.invulnerable === 0 || Math.floor(g.invulnerable * 10) % 2 === 0;
    place(enemies.current, g.enemies);
    place(shots.current, g.shots);
    place(enemyShots.current, g.enemyShots);
    const seen = last.current;
    if (g.score !== seen.score || g.lives !== seen.lives || g.over !== seen.over) {
      last.current = { score: g.score, lives: g.lives, over: g.over };
      onChange(last.current);
    }
  });

  const aim = (e) => {
    const lead = e.pointerType === 'touch' ? FINGER_LEAD : 0;
    target.current = { x: e.point.x, y: e.point.y + lead };
  };

  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, -4, 8]} intensity={1.6} />
      {/* The field: its ground, and an invisible surface that turns the pointer into a target. */}
      <mesh position={[0, 0, -0.6]}>
        <planeGeometry args={[FIELD.width, FIELD.height]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh
        visible={false}
        onPointerMove={(e) => { if (e.pointerType === 'mouse' || e.buttons) aim(e); }}
        onPointerDown={aim}
        onPointerUp={(e) => { if (e.pointerType !== 'mouse') target.current = null; }}
        onPointerLeave={() => { target.current = null; }}
      >
        <planeGeometry args={[FIELD.width * 1.6, FIELD.height * 1.6]} />
      </mesh>
      <Plane ref={plane} />
      <Swarm ref={enemies} geometry={geometries.enemy} color="#f97316" emissive="#7c2d12" max={MAX_ENEMIES} />
      <Swarm ref={shots} geometry={geometries.shot} color="#fde047" emissive="#facc15" max={MAX_SHOTS} />
      <Swarm ref={enemyShots} geometry={geometries.shot} color="#f472b6" emissive="#db2777" max={MAX_SHOTS} />
    </>
  );
}
