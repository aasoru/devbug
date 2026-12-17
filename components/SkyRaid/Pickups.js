'use client';

import { useImperativeHandle, useMemo, useRef } from 'react';
import { AdditiveBlending, Color, Object3D, PlaneGeometry } from 'three';

import { POWER_UPS } from './powerUps';
import { useGlowTexture } from './hooks/useGlowTexture';
import { makePowerUpModels, POWER_UP_COLORS } from './models/powerUpModels';

const KINDS = Object.keys(POWER_UPS);
const MAX_PER_KIND = 8;
const MAX_HALOS = MAX_PER_KIND * KINDS.length;
const MODEL_SIZE = 1.25; // drawn a little bigger than built: small shapes get lost in the halo
const HALO_SIZE = 0.75;

const dummy = new Object3D();
const tint = new Color();
const HALO_COLORS = Object.fromEntries(KINDS.map((kind) => [kind, new Color(POWER_UP_COLORS[kind])]));

// The power-ups falling down the field: each kind its own model (one instanced mesh per kind),
// rocking from side to side inside a soft halo of its colour (one instanced mesh for all), so they
// read as something to catch, not to dodge. Like EnemyFleet, it doesn't read the game: the scene
// calls draw(pickups, calm) from its frame loop. With reduced motion they neither rock nor pulse.
export function Pickups({ ref }) {
  const models = useMemo(() => makePowerUpModels(), []);
  const halo = useMemo(() => new PlaneGeometry(2, 2), []);
  const haloColors = useMemo(() => new Float32Array(MAX_HALOS * 3), []);
  const glow = useGlowTexture();
  const meshes = useRef({});
  const halos = useRef(null);
  const counts = useRef(Object.fromEntries(KINDS.map((kind) => [kind, 0])));

  useImperativeHandle(ref, () => ({
    draw(pickups, calm) {
      const count = counts.current;
      for (const kind of KINDS) count[kind] = 0;
      let h = 0;
      for (const pickup of pickups) {
        const i = count[pickup.kind];
        if (i >= MAX_PER_KIND) continue;
        count[pickup.kind] = i + 1;
        const t = pickup.age;
        dummy.position.set(pickup.x, pickup.y, 0.3);
        dummy.rotation.set(0, calm ? 0 : Math.sin(t * 3) * 0.6, 0);
        dummy.scale.setScalar(MODEL_SIZE);
        dummy.updateMatrix();
        meshes.current[pickup.kind].setMatrixAt(i, dummy.matrix);

        dummy.rotation.set(0, 0, 0);
        dummy.position.z = 0.2;
        dummy.scale.setScalar(HALO_SIZE * (calm ? 1 : 1 + 0.12 * Math.sin(t * 5)));
        dummy.updateMatrix();
        halos.current.setMatrixAt(h, dummy.matrix);
        halos.current.setColorAt(h, tint.copy(HALO_COLORS[pickup.kind]).multiplyScalar(0.9));
        h += 1;
      }
      for (const kind of KINDS) {
        const mesh = meshes.current[kind];
        mesh.count = count[kind];
        mesh.instanceMatrix.needsUpdate = true;
      }
      halos.current.count = h;
      halos.current.instanceMatrix.needsUpdate = true;
      halos.current.instanceColor.needsUpdate = true;
    },
  }), []);

  const keep = (kind) => (mesh) => {
    meshes.current[kind] = mesh;
  };

  return (
    <>
      <instancedMesh ref={halos} args={[halo, undefined, MAX_HALOS]} count={0} frustumCulled={false}>
        {/* Per-instance colour from the start, so the shader is built with it once (see EnemyFleet). */}
        <instancedBufferAttribute attach="instanceColor" args={[haloColors, 3]} />
        <meshBasicMaterial map={glow} transparent blending={AdditiveBlending} depthWrite={false} />
      </instancedMesh>
      {KINDS.map((kind) => (
        <instancedMesh key={kind} ref={keep(kind)} args={[models[kind], undefined, MAX_PER_KIND]} count={0} frustumCulled={false}>
          <meshStandardMaterial vertexColors metalness={0.2} roughness={0.35} emissive="#ffffff" emissiveIntensity={0.08} />
        </instancedMesh>
      ))}
    </>
  );
}
