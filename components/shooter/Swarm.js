'use client';

import { Object3D } from 'three';

import { showInstances } from './instances';

// Every shot is one instance of a single mesh: one draw, whatever their number, and
// no React work per frame — their positions are written straight into the instance matrices.
export function Swarm({ ref, geometry, color, emissive, max }) {
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, max]} frustumCulled={false}>
      <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={0.6} />
    </instancedMesh>
  );
}

const dummy = new Object3D();
// The shots of one `kind`, the plane's or the enemies', each pointing where it flies (a missile, or
// a homing shot, reads as one).
export const placeShots = (mesh, shots, kind) => {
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
