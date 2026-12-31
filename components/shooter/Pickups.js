'use client';

import { useImperativeHandle, useMemo, useRef } from 'react';
import { AdditiveBlending, Color, Object3D, PlaneGeometry, TorusGeometry } from 'three';

import { useGlowTexture } from './hooks/useGlowTexture';

const MAX_PER_KIND = 8;
const MODEL_SIZE = 1.25; // drawn a little bigger than built: small shapes get lost in the halo
const HALO_SIZE = 0.75;
// The halo stays faint: a bright soft blob of colour reads as an explosion. The crisp ring around
// the shape is what says "something to catch".
const HALO_BRIGHTNESS = 0.35;

const dummy = new Object3D();
const tint = new Color();

// What falls down the field to be caught: each kind its own model (one instanced mesh per kind),
// rocking from side to side inside a crisp ring of its colour and a faint halo (one instanced mesh
// each for all), so they read as something to catch: neither an enemy nor an explosion. Like Fleet,
// it doesn't read the game: the scene calls draw(pickups, calm) from its frame loop. With reduced
// motion they neither rock nor pulse.
//   makeModels() — { kind → geometry }; colors — { kind → its colour }. The game's own, and constant.
export function Pickups({ ref, makeModels, colors }) {
  const models = useMemo(() => makeModels(), [makeModels]);
  const kinds = useMemo(() => Object.keys(colors), [colors]);
  const tints = useMemo(() => Object.fromEntries(kinds.map((kind) => [kind, new Color(colors[kind])])), [kinds, colors]);
  const maxHalos = MAX_PER_KIND * kinds.length;
  const halo = useMemo(() => new PlaneGeometry(2, 2), []);
  const ring = useMemo(() => new TorusGeometry(0.42, 0.03, 6, 36), []);
  const haloColors = useMemo(() => new Float32Array(maxHalos * 3), [maxHalos]);
  const ringColors = useMemo(() => new Float32Array(maxHalos * 3), [maxHalos]);
  const glow = useGlowTexture();
  const meshes = useRef({});
  const halos = useRef(null);
  const rings = useRef(null);
  const counts = useRef({});

  useImperativeHandle(ref, () => ({
    draw(pickups, calm) {
      const count = counts.current;
      for (const kind of kinds) count[kind] = 0;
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
        rings.current.setMatrixAt(h, dummy.matrix); // rocks with the shape: a tilting ring looks solid
        rings.current.setColorAt(h, tints[pickup.kind]);

        dummy.rotation.set(0, 0, 0);
        dummy.position.z = 0.2;
        dummy.scale.setScalar(HALO_SIZE * (calm ? 1 : 1 + 0.12 * Math.sin(t * 5)));
        dummy.updateMatrix();
        halos.current.setMatrixAt(h, dummy.matrix);
        halos.current.setColorAt(h, tint.copy(tints[pickup.kind]).multiplyScalar(HALO_BRIGHTNESS));
        h += 1;
      }
      for (const kind of kinds) {
        const mesh = meshes.current[kind];
        mesh.count = count[kind];
        mesh.instanceMatrix.needsUpdate = true;
      }
      for (const mesh of [halos.current, rings.current]) {
        mesh.count = h;
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
      }
    },
  }), [kinds, tints]);

  const keep = (kind) => (mesh) => {
    meshes.current[kind] = mesh;
  };

  return (
    <>
      <instancedMesh ref={halos} args={[halo, undefined, maxHalos]} count={0} frustumCulled={false}>
        {/* Per-instance colour from the start, so the shader is built with it once (see Fleet). */}
        <instancedBufferAttribute attach="instanceColor" args={[haloColors, 3]} />
        <meshBasicMaterial map={glow} transparent blending={AdditiveBlending} depthWrite={false} />
      </instancedMesh>
      <instancedMesh ref={rings} args={[ring, undefined, maxHalos]} count={0} frustumCulled={false}>
        <instancedBufferAttribute attach="instanceColor" args={[ringColors, 3]} />
        <meshBasicMaterial />
      </instancedMesh>
      {kinds.map((kind) => (
        <instancedMesh key={kind} ref={keep(kind)} args={[models[kind], undefined, MAX_PER_KIND]} count={0} frustumCulled={false}>
          <meshStandardMaterial vertexColors metalness={0.2} roughness={0.35} emissive="#ffffff" emissiveIntensity={0.08} />
        </instancedMesh>
      ))}
    </>
  );
}
