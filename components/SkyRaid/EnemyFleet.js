'use client';

import { useImperativeHandle, useMemo, useRef } from 'react';
import { Color, Object3D } from 'three';

import { sink } from '@/components/shooter/perspective';
import { ENEMY_TYPES, onTheGround } from './enemies';
import { makeEnemyModels } from './models/enemyModels';

const MAX_PER_TYPE = 32;
const TYPES = Object.keys(ENEMY_TYPES);
const FLASH = 4; // how much a hit brightens a hull (it multiplies the hull's own colours)

const TARGET_Z = -3.2; // where the ground's targets are drawn: just over the tallest tree (Ground.js), under every ship

const dummy = new Object3D();
const sunk = { x: 0, y: 0, scale: 1 };
const tint = new Color();

// How each type sits as it flies, from its state: a weaver spins and banks into its swing; any
// other ship coming in along a path (paths.js) points along it; then a diver points along its
// dive, a heavy sways a little and a dart flies level. What's on the ground is drawn down there, yet
// right where the game has it on screen (perspective.js); a turret points at the plane.
const heading = (enemy) => Math.atan2(enemy.vx, -enemy.vy); // 0 is straight down the field, as the models face

function pose(enemy, camera) {
  dummy.position.set(enemy.x, enemy.y, 0);
  dummy.rotation.set(0, 0, 0);
  dummy.scale.setScalar(1);
  if (onTheGround(enemy)) {
    const { x, y, scale } = sink(enemy.x, enemy.y, TARGET_Z, camera.position, sunk);
    dummy.position.set(x, y, TARGET_Z);
    dummy.scale.setScalar(scale);
    if (enemy.type === 'turret') dummy.rotation.z = enemy.aim + Math.PI / 2; // its barrel is -y
  } else if (enemy.type === 'weaver') dummy.rotation.set(0, -enemy.vx * 0.12, enemy.age * 2.4);
  else if (enemy.path) dummy.rotation.z = heading(enemy);
  else if (enemy.type === 'diver' && enemy.diving) dummy.rotation.z = heading(enemy);
  else if (enemy.type === 'heavy') dummy.rotation.y = Math.sin(enemy.age * 1.3) * 0.08;
  dummy.updateMatrix();
}

// Every enemy on screen, each type with its own model as two instanced meshes (hull + glow). It
// doesn't read the game itself: the scene calls draw(enemies, camera) from its frame loop right after
// stepping, so enemies are never a frame behind the shots that hit them.
export function EnemyFleet({ ref }) {
  const models = useMemo(() => makeEnemyModels(), []);
  // Per-instance hull colours from the start (white: the hull's own colours), so the shader is
  // built with them once rather than rebuilt mid-game at the first hit flash.
  const hullColors = useMemo(() => Object.fromEntries(TYPES.map((type) => [type, new Float32Array(MAX_PER_TYPE * 3).fill(1)])), []);
  const meshes = useRef({}); // `${type}.hull` / `${type}.glow` → instanced mesh
  const counts = useRef(Object.fromEntries(TYPES.map((type) => [type, 0])));

  useImperativeHandle(ref, () => ({
    draw(enemies, camera) {
      const count = counts.current;
      for (const type of TYPES) count[type] = 0;
      for (const enemy of enemies) {
        const i = count[enemy.type];
        if (i >= MAX_PER_TYPE) continue;
        count[enemy.type] = i + 1;
        pose(enemy, camera);
        const hull = meshes.current[`${enemy.type}.hull`];
        hull.setMatrixAt(i, dummy.matrix);
        hull.setColorAt(i, tint.setScalar(enemy.flash > 0 ? FLASH : 1));
        meshes.current[`${enemy.type}.glow`].setMatrixAt(i, dummy.matrix);
      }
      for (const type of TYPES) {
        for (const part of ['hull', 'glow']) {
          const mesh = meshes.current[`${type}.${part}`];
          mesh.count = count[type];
          mesh.instanceMatrix.needsUpdate = true;
          if (part === 'hull') mesh.instanceColor.needsUpdate = true;
        }
      }
    },
  }), []);

  const keep = (key) => (mesh) => {
    meshes.current[key] = mesh;
  };

  return TYPES.map((type) => (
    <group key={type}>
      <instancedMesh ref={keep(`${type}.hull`)} args={[models[type].hull, undefined, MAX_PER_TYPE]} count={0} frustumCulled={false}>
        <instancedBufferAttribute attach="instanceColor" args={[hullColors[type], 3]} />
        <meshStandardMaterial vertexColors metalness={0.35} roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={keep(`${type}.glow`)} args={[models[type].glow, undefined, MAX_PER_TYPE]} count={0} frustumCulled={false}>
        <meshBasicMaterial vertexColors />
      </instancedMesh>
    </group>
  ));
}
