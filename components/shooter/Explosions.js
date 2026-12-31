'use client';

import { useImperativeHandle, useMemo, useRef } from 'react';
import { AdditiveBlending, BoxGeometry, Color, Object3D, PlaneGeometry } from 'three';

import { useGlowTexture } from './hooks/useGlowTexture';

// Every explosion on screen: a fireball (a soft halo in the enemy's colour around a white-hot
// core that dies first) that swells and fades, and sparks flying out of it. Two instanced meshes
// for all of them. Additive blending, so fading is just darkening each
// instance's colour: black adds nothing. It doesn't read the game: the scene calls
// draw(blasts, calm) from its frame loop, so they freeze with the game when it pauses.
//
// Small on purpose, and never a flash that fills the view (WCAG 2.3.1). With reduced motion they
// are smaller still, fewer sparks fly, and the fireball never peaks bright.

const MAX_BLASTS = 32;
const MAX_GLOWS = MAX_BLASTS * 2; // halo + core
const MAX_SPARKS = MAX_BLASTS * 16;

const dummy = new Object3D();
const tint = new Color();
const WHITE = new Color('#ffffff');
const easeOut = (t) => 1 - (1 - t) ** 3;
// A fixed pseudo-random number in 0..1 from a blast's place: each blast looks a little different,
// without taking numbers from the game's seeded generator (visuals must not change the game).
const hash = (x, y, i) => {
  const n = Math.sin(x * 12.9898 + y * 78.233 + i * 37.719) * 43758.5453;
  return n - Math.floor(n);
};

// looks: how each kind of blast looks, by name: { color, size (world units), sparks (how many), heat
// (1 if not given: how bright its fireball starts) }. life(kind): how long it lasts, in s. Both the
// game's own, and constant.
export function Explosions({ ref, looks, life }) {
  const fireballs = useRef(null);
  const sparks = useRef(null);
  const glow = useGlowTexture();
  const tints = useMemo(() => Object.fromEntries(Object.entries(looks).map(([kind, { color }]) => [kind, new Color(color)])), [looks]);
  const geometries = useMemo(() => ({ fireball: new PlaneGeometry(2, 2), spark: new BoxGeometry(0.12, 0.12, 0.12) }), []);
  // Per-instance colour from the start, so the shader is built with it once (see EnemyFleet).
  const colors = useMemo(() => ({ fireball: new Float32Array(MAX_GLOWS * 3), spark: new Float32Array(MAX_SPARKS * 3) }), []);

  useImperativeHandle(ref, () => ({
    draw(blasts, calm) {
      const scale = calm ? 0.6 : 1;
      const brightest = calm ? 0.7 : 1.3; // brightness at the start: above 1 reads as hot, not as a flash
      let f = 0;
      let s = 0;
      for (const blast of blasts) {
        if (f >= MAX_GLOWS) break;
        const look = looks[blast.kind];
        const t = Math.min(1, blast.age / life(blast.kind));
        const fade = (1 - t) ** 2;
        const peak = brightest * (look.heat ?? 1);

        const swell = look.size * scale * (0.35 + 0.65 * easeOut(t));
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(blast.x, blast.y, 0.2);
        dummy.scale.setScalar(swell);
        dummy.updateMatrix();
        fireballs.current.setMatrixAt(f, dummy.matrix);
        fireballs.current.setColorAt(f, tint.copy(tints[blast.kind]).multiplyScalar(peak * fade));
        dummy.position.z = 0.25;
        dummy.scale.setScalar(swell * 0.45);
        dummy.updateMatrix();
        fireballs.current.setMatrixAt(f + 1, dummy.matrix);
        fireballs.current.setColorAt(f + 1, tint.copy(tints[blast.kind]).lerp(WHITE, 0.7).multiplyScalar(peak * Math.max(0, 1 - 2 * t)));
        f += 2;

        const count = calm ? look.sparks / 2 : look.sparks;
        for (let i = 0; i < count && s < MAX_SPARKS; i++, s++) {
          const angle = ((i + hash(blast.x, blast.y, i)) / count) * Math.PI * 2;
          const reach = look.size * scale * 2.2 * (0.6 + 0.4 * hash(blast.y, blast.x, i)) * easeOut(t);
          dummy.position.set(blast.x + Math.cos(angle) * reach, blast.y + Math.sin(angle) * reach, 0.3);
          dummy.rotation.set(angle, t * 6, angle);
          dummy.scale.setScalar(1 - t);
          dummy.updateMatrix();
          sparks.current.setMatrixAt(s, dummy.matrix);
          sparks.current.setColorAt(s, tint.copy(tints[blast.kind]).lerp(WHITE, 0.4).multiplyScalar(1 - t));
        }
      }
      for (const [mesh, count] of [[fireballs.current, f], [sparks.current, s]]) {
        mesh.count = count;
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
      }
    },
  }), [looks, life, tints]);

  return (
    <>
      <instancedMesh ref={fireballs} args={[geometries.fireball, undefined, MAX_GLOWS]} count={0} frustumCulled={false}>
        <instancedBufferAttribute attach="instanceColor" args={[colors.fireball, 3]} />
        <meshBasicMaterial map={glow} transparent blending={AdditiveBlending} depthWrite={false} />
      </instancedMesh>
      <instancedMesh ref={sparks} args={[geometries.spark, undefined, MAX_SPARKS]} count={0} frustumCulled={false}>
        <instancedBufferAttribute attach="instanceColor" args={[colors.spark, 3]} />
        <meshBasicMaterial transparent blending={AdditiveBlending} depthWrite={false} />
      </instancedMesh>
    </>
  );
}
