'use client';

import { useImperativeHandle, useMemo, useRef } from 'react';
import { AdditiveBlending, BoxGeometry, Color, Object3D, PlaneGeometry } from 'three';

import { blastLife } from './engine';
import { useGlowTexture } from './hooks/useGlowTexture';
import { WEAPONS } from './weapons';

// Every explosion on screen: a fireball (a soft halo in the enemy's colour around a white-hot
// core that dies first) that swells and fades, and sparks flying out of it. Two instanced meshes
// for all of them. Additive blending, so fading is just darkening each
// instance's colour: black adds nothing. It doesn't read the game: the scene calls
// draw(blasts, calm) from its frame loop, so they freeze with the game when it pauses.
//
// Small on purpose, and never a flash that fills the view (WCAG 2.3.1). With reduced motion they
// are smaller still, fewer sparks fly, and the fireball never peaks bright.

// heat (1 if not given): how bright its fireball starts.
const LOOK = {
  dart: { color: '#fb923c', size: 0.8, sparks: 8 },
  weaver: { color: '#34d399', size: 0.9, sparks: 8 },
  diver: { color: '#c084fc', size: 0.8, sparks: 8 },
  heavy: { color: '#fbbf24', size: 1.4, sparks: 14 },
  turret: { color: '#fb923c', size: 0.9, sparks: 8 },
  depot: { color: '#f97316', size: 1.5, sparks: 14 }, // fuel
  player: { color: '#7dd3fc', size: 1.8, sparks: 16 },
  boss: { color: '#f87171', size: 2.2, sparks: 16 }, // big, but one blast that fades: never a flash
  // The plane's missiles: as wide as the blast reaches, so it shows who's caught in it. Dimmer than
  // the rest, as it's the one that comes every volley.
  burst: { color: '#bef264', size: WEAPONS.missiles.blast.radius, sparks: 10, heat: 0.5 },
};
const MAX_BLASTS = 32;
const MAX_GLOWS = MAX_BLASTS * 2; // halo + core
const MAX_SPARKS = MAX_BLASTS * 16;

const dummy = new Object3D();
const tint = new Color();
const WHITE = new Color('#ffffff');
const COLORS = Object.fromEntries(Object.entries(LOOK).map(([kind, { color }]) => [kind, new Color(color)]));
const easeOut = (t) => 1 - (1 - t) ** 3;
// A fixed pseudo-random number in 0..1 from a blast's place: each blast looks a little different,
// without taking numbers from the game's seeded generator (visuals must not change the game).
const hash = (x, y, i) => {
  const n = Math.sin(x * 12.9898 + y * 78.233 + i * 37.719) * 43758.5453;
  return n - Math.floor(n);
};

export function Explosions({ ref }) {
  const fireballs = useRef(null);
  const sparks = useRef(null);
  const glow = useGlowTexture();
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
        const look = LOOK[blast.kind];
        const t = Math.min(1, blast.age / blastLife(blast.kind));
        const fade = (1 - t) ** 2;
        const peak = brightest * (look.heat ?? 1);

        const swell = look.size * scale * (0.35 + 0.65 * easeOut(t));
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(blast.x, blast.y, 0.2);
        dummy.scale.setScalar(swell);
        dummy.updateMatrix();
        fireballs.current.setMatrixAt(f, dummy.matrix);
        fireballs.current.setColorAt(f, tint.copy(COLORS[blast.kind]).multiplyScalar(peak * fade));
        dummy.position.z = 0.25;
        dummy.scale.setScalar(swell * 0.45);
        dummy.updateMatrix();
        fireballs.current.setMatrixAt(f + 1, dummy.matrix);
        fireballs.current.setColorAt(f + 1, tint.copy(COLORS[blast.kind]).lerp(WHITE, 0.7).multiplyScalar(peak * Math.max(0, 1 - 2 * t)));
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
          sparks.current.setColorAt(s, tint.copy(COLORS[blast.kind]).lerp(WHITE, 0.4).multiplyScalar(1 - t));
        }
      }
      for (const [mesh, count] of [[fireballs.current, f], [sparks.current, s]]) {
        mesh.count = count;
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
      }
    },
  }), []);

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
