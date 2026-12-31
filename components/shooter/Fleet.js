'use client';

import { useImperativeHandle, useMemo, useRef } from 'react';
import { Color, Object3D } from 'three';

const MAX_PER_TYPE = 32;
const FLASH = 4; // how much a hit brightens a hull (it multiplies the hull's own colours)

const dummy = new Object3D();
const tint = new Color();
const flashing = (enemy) => (enemy.flash > 0 ? FLASH : 1);

// Every enemy on screen, each type with its own model as two instanced meshes (hull + glow). It
// doesn't read the game itself: the scene calls draw(enemies, camera, calm) from its frame loop right
// after stepping, so enemies are never a frame behind the shots that hit them.
//   makeModels() — { type → { hull, glow } } (geometries); an enemy of any other type isn't drawn here
//   pose(enemy, camera, object) — puts `object` (position, rotation, scale) where the enemy goes
//   shine(enemy, calm) — how bright its hull is (1: its own colours); by default, a hit flashes it
// All three are the game's own, and constant.
export function Fleet({ ref, makeModels, pose, shine = flashing }) {
  const models = useMemo(() => makeModels(), [makeModels]);
  const types = useMemo(() => Object.keys(models), [models]);
  // Per-instance hull colours from the start (white: the hull's own colours), so the shader is
  // built with them once rather than rebuilt mid-game at the first hit flash.
  const hullColors = useMemo(() => Object.fromEntries(types.map((type) => [type, new Float32Array(MAX_PER_TYPE * 3).fill(1)])), [types]);
  const meshes = useRef({}); // `${type}.hull` / `${type}.glow` → instanced mesh
  const counts = useRef({});

  useImperativeHandle(ref, () => ({
    draw(enemies, camera, calm) {
      const count = counts.current;
      for (const type of types) count[type] = 0;
      for (const enemy of enemies) {
        if (!(enemy.type in models)) continue;
        const i = count[enemy.type];
        if (i >= MAX_PER_TYPE) continue;
        count[enemy.type] = i + 1;
        dummy.position.set(enemy.x, enemy.y, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        pose(enemy, camera, dummy);
        dummy.updateMatrix();
        const hull = meshes.current[`${enemy.type}.hull`];
        hull.setMatrixAt(i, dummy.matrix);
        hull.setColorAt(i, tint.setScalar(shine(enemy, calm)));
        meshes.current[`${enemy.type}.glow`].setMatrixAt(i, dummy.matrix);
      }
      for (const type of types) {
        for (const part of ['hull', 'glow']) {
          const mesh = meshes.current[`${type}.${part}`];
          mesh.count = count[type];
          mesh.instanceMatrix.needsUpdate = true;
          if (part === 'hull') mesh.instanceColor.needsUpdate = true;
        }
      }
    },
  }), [models, types, pose, shine]);

  const keep = (key) => (mesh) => {
    meshes.current[key] = mesh;
  };

  return types.map((type) => (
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
